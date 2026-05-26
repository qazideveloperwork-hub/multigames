import { Component, HostListener, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { NativeAudio } from '@capacitor-community/native-audio';

import { AdmobService } from './services/admob.service';

type View = 'hub' | 'tic' | 'memory' | 'snake';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AppComponent implements OnInit, OnDestroy {
  view: View = 'hub';
  coins = Number(localStorage.getItem('arcadeCoins') ?? 250);
  showLoading = true;
  loadingProgress = 0;
  loadingMessage = 'Booting neon cabinet';
  loadingSoundHint = 'Tap screen for sound';

  private loadingTimer?: ReturnType<typeof setInterval>;
  private loadingAudioContext?: AudioContext;
  private loadingMasterGain?: GainNode;
  private loadingMusicTimeouts: number[] = [];
  private loadingMessageIndex = 0;
  private nativeLoadingAudioReady = false;
  private nativeLoadingAudioPlaying = false;
  private readonly loadingAudioAssetId = 'loading-loop';
  private readonly loadingMessages = [
    'Booting neon cabinet',
    'Loading game boards',
    'Charging arcade audio',
    'Syncing rewards'
  ];

  readonly games = [
    {
      id: 'tic' as View,
      title: 'Tic Tac Toe',
      tag: 'Classic',
      accent: 'cyan',
      image: 'assets/screens/tic-tac-toe.png',
      description: 'Player vs player, CPU battles, score streaks, and three AI levels.'
    },
    {
      id: 'memory' as View,
      title: 'Memory Match',
      tag: 'Concentration',
      accent: 'yellow',
      image: 'assets/screens/memory-match.png',
      description: 'Flip pairs before the timer ends. Levels, coins, and crisp sound cues.'
    },
    {
      id: 'snake' as View,
      title: 'Snake',
      tag: 'Arcade',
      accent: 'lime',
      image: 'assets/screens/snake.png',
      description: 'Swipe controls, speed ramps, food bonuses, and saved high scores.'
    }
  ];

  constructor(private readonly admobService: AdmobService) {}

  ngOnInit(): void {
    this.startLoadingScreen();
    void this.admobService.initialize();
  }

  ngOnDestroy(): void {
    if (this.loadingTimer) {
      clearInterval(this.loadingTimer);
    }
    this.stopLoadingMusic();
    void this.unloadNativeLoadingMusic();
  }

  openView(view: View): void {
    this.view = view;
  }

  addCoins(amount: number): void {
    this.coins += amount;
    localStorage.setItem('arcadeCoins', String(this.coins));
  }

  resumeLoadingMusic(): void {
    if (!this.showLoading) {
      return;
    }

    if (Capacitor.isNativePlatform()) {
      void this.playNativeLoadingMusic(true);
      return;
    }

    if (!this.loadingAudioContext || this.loadingAudioContext.state === 'suspended') {
      this.stopLoadingMusic();
      this.playLoadingMusic();
      this.loadingSoundHint = 'Sound on';
      return;
    }

    void this.loadingAudioContext.resume();
    this.loadingSoundHint = 'Sound on';
  }

  @HostListener('document:visibilitychange')
  handleVisibilityChange(): void {
    if (document.hidden) {
      this.stopLoadingMusic();
      return;
    }

    if (!this.showLoading) {
      this.startLoadingScreen();
    }
  }

  private startLoadingScreen(): void {
    if (this.loadingTimer) {
      clearInterval(this.loadingTimer);
      this.loadingTimer = undefined;
    }

    this.stopLoadingMusic();
    this.showLoading = true;
    this.loadingProgress = 0;
    this.loadingMessageIndex = 0;
    this.loadingMessage = this.loadingMessages[0];
    this.playLoadingMusic();

    this.loadingTimer = setInterval(() => {
      this.loadingProgress = Math.min(100, this.loadingProgress + 2);
      this.loadingMessageIndex = Math.min(
        this.loadingMessages.length - 1,
        Math.floor(this.loadingProgress / 28)
      );
      this.loadingMessage = this.loadingMessages[this.loadingMessageIndex];

      if (this.loadingProgress >= 100) {
        if (this.loadingTimer) {
          clearInterval(this.loadingTimer);
          this.loadingTimer = undefined;
        }
        window.setTimeout(() => {
          this.showLoading = false;
          this.stopLoadingMusic();
        }, 260);
      }
    }, 120);
  }

  private playLoadingMusic(): void {
    if (Capacitor.isNativePlatform()) {
      void this.playNativeLoadingMusic();
      return;
    }

    this.playWebLoadingMusic();
  }

  private playWebLoadingMusic(): void {
    if (this.loadingAudioContext) {
      return;
    }

    const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextCtor = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextCtor) {
      return;
    }

    try {
      const context = new AudioContextCtor();
      const masterGain = context.createGain();

      this.loadingAudioContext = context;
      this.loadingMasterGain = masterGain;

      if (context.state === 'suspended') {
        void context.resume();
      }

      masterGain.gain.setValueAtTime(0.001, context.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.08);
      masterGain.connect(context.destination);

      this.scheduleLoadingPhrase();
    } catch (error) {
      console.warn('Loading music could not start:', error);
    }
  }

  private async playNativeLoadingMusic(force = false): Promise<boolean> {
    if (!this.showLoading) {
      return false;
    }

    if (this.nativeLoadingAudioPlaying && !force) {
      return true;
    }

    const ready = await this.ensureNativeLoadingAudio();
    if (!ready) {
      this.playWebLoadingMusic();
      return false;
    }

    if (!this.showLoading) {
      return false;
    }

    try {
      await NativeAudio.loop({ assetId: this.loadingAudioAssetId });
      this.nativeLoadingAudioPlaying = true;
      this.loadingSoundHint = 'Sound on';
      return true;
    } catch (error) {
      this.nativeLoadingAudioPlaying = false;
      console.warn('Native loading music could not start:', error);
      this.playWebLoadingMusic();
      return false;
    }
  }

  private async ensureNativeLoadingAudio(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      return false;
    }

    if (this.nativeLoadingAudioReady) {
      return true;
    }

    try {
      await NativeAudio.configure({ focus: false });
      await NativeAudio.preload({
        assetId: this.loadingAudioAssetId,
        assetPath: 'loading-loop.wav',
        audioChannelNum: 1,
        isUrl: false,
        volume: 0.42
      });
      this.nativeLoadingAudioReady = true;
      return true;
    } catch (error) {
      console.warn('Native loading music could not preload:', error);
      return false;
    }
  }

  private scheduleLoadingPhrase(): void {
    const leadNotes = [392, 523, 659, 587, 523, 784, 659, 523, 440, 587, 740, 659, 587, 880, 784, 659];
    const bassNotes = [98, 98, 131, 131, 110, 110, 147, 147];

    leadNotes.forEach((frequency, index) => {
      this.scheduleTone(frequency, index * 0.14, 0.12, index % 2 === 0 ? 'square' : 'triangle', 0.46);
    });

    bassNotes.forEach((frequency, index) => {
      this.scheduleTone(frequency, index * 0.28, 0.22, 'sawtooth', 0.2);
    });

    this.loadingMusicTimeouts.push(
      window.setTimeout(() => {
        if (this.showLoading && this.loadingAudioContext) {
          this.scheduleLoadingPhrase();
        }
      }, 2250)
    );
  }

  private scheduleTone(
    frequency: number,
    offset: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    const context = this.loadingAudioContext;
    const masterGain = this.loadingMasterGain;

    if (!context || !masterGain) {
      return;
    }

    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.01, start + duration);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  private stopLoadingMusic(): void {
    void this.stopNativeLoadingMusic();
    this.loadingMusicTimeouts.forEach(timeoutId => window.clearTimeout(timeoutId));
    this.loadingMusicTimeouts = [];

    if (this.loadingAudioContext && this.loadingMasterGain) {
      const context = this.loadingAudioContext;
      this.loadingMasterGain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.08);
      window.setTimeout(() => void context.close(), 120);
    }

    this.loadingAudioContext = undefined;
    this.loadingMasterGain = undefined;
  }

  private async stopNativeLoadingMusic(): Promise<void> {
    if (!this.nativeLoadingAudioReady || !this.nativeLoadingAudioPlaying) {
      return;
    }

    try {
      await NativeAudio.stop({ assetId: this.loadingAudioAssetId });
    } catch (error) {
      console.warn('Native loading music could not stop:', error);
    } finally {
      this.nativeLoadingAudioPlaying = false;
    }
  }

  private async unloadNativeLoadingMusic(): Promise<void> {
    if (!this.nativeLoadingAudioReady) {
      return;
    }

    try {
      await NativeAudio.unload({ assetId: this.loadingAudioAssetId });
    } catch (error) {
      console.warn('Native loading music could not unload:', error);
    } finally {
      this.nativeLoadingAudioReady = false;
      this.nativeLoadingAudioPlaying = false;
    }
  }
}
