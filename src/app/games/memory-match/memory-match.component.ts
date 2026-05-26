import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';

interface MemoryCard {
  id: number;
  icon: string;
  color: 'cyan' | 'lime' | 'yellow' | 'pink';
  flipped: boolean;
  matched: boolean;
}

@Component({
  selector: 'app-memory-match',
  templateUrl: './memory-match.component.html'
})
export class MemoryMatchComponent implements OnInit, OnDestroy {
  @Output() back = new EventEmitter<void>();
  @Output() coinsEarned = new EventEmitter<number>();

  memoryLevel = 1;
  memoryMoves = 0;
  memoryTime = 45;
  memoryCards: MemoryCard[] = [];
  memoryFlipped: number[] = [];
  memoryTimer?: ReturnType<typeof setInterval>;
  memoryMessage = 'Match all pairs before the timer drains.';

  readonly levels = [
    { level: 1, pairs: 6, time: 45 },
    { level: 2, pairs: 8, time: 60 },
    { level: 3, pairs: 10, time: 75 },
    { level: 4, pairs: 12, time: 90 }
  ];

  readonly memoryIcons = [
    'rocket',
    'bolt',
    'diamond',
    'star',
    'planet',
    'gamepad',
    'flame',
    'ghost',
    'crown',
    'chip',
    'laser',
    'coin'
  ];

  get matchedMemoryPairs(): number {
    return this.memoryCards.filter(card => card.matched).length / 2;
  }

  ngOnInit(): void {
    this.startMemoryLevel(1);
  }

  ngOnDestroy(): void {
    this.stopMemoryTimer();
  }

  startMemoryLevel(level: number): void {
    this.stopMemoryTimer();
    const levelConfig = this.levels.find(item => item.level === level) ?? this.levels[0];
    this.memoryLevel = levelConfig.level;
    this.memoryTime = levelConfig.time;
    this.memoryMoves = 0;
    this.memoryFlipped = [];
    this.memoryMessage = 'Find every pair before time runs out.';

    const chosen = this.memoryIcons.slice(0, levelConfig.pairs);
    this.memoryCards = [...chosen, ...chosen]
      .sort(() => Math.random() - 0.5)
      .map((icon, index) => ({
        id: index,
        icon,
        color: (['cyan', 'lime', 'yellow', 'pink'] as MemoryCard['color'][])[index % 4],
        flipped: false,
        matched: false
      }));

    this.memoryTimer = setInterval(() => {
      this.memoryTime -= 1;
      if (this.memoryTime <= 0) {
        this.memoryTime = 0;
        this.memoryMessage = 'Timer empty. Reset the deck and chase it back.';
        this.stopMemoryTimer();
        this.playSound(120);
      }
    }, 1000);
  }

  flipCard(card: MemoryCard): void {
    if (card.flipped || card.matched || this.memoryFlipped.length === 2 || this.memoryTime <= 0) {
      return;
    }

    card.flipped = true;
    this.memoryFlipped.push(card.id);
    this.playSound(660);

    if (this.memoryFlipped.length === 2) {
      this.memoryMoves += 1;
      window.setTimeout(() => this.resolveMemoryPair(), 620);
    }
  }

  resolveMemoryPair(): void {
    const [firstId, secondId] = this.memoryFlipped;
    const first = this.memoryCards.find(card => card.id === firstId);
    const second = this.memoryCards.find(card => card.id === secondId);

    if (!first || !second) {
      this.memoryFlipped = [];
      return;
    }

    if (first.icon === second.icon) {
      first.matched = true;
      second.matched = true;
      this.coinsEarned.emit(5);
      this.playSound(920);
      this.memoryMessage = 'Pair locked. Coins added.';
    } else {
      first.flipped = false;
      second.flipped = false;
      this.playSound(220);
      this.memoryMessage = 'No match. Keep scanning.';
    }

    this.memoryFlipped = [];

    if (this.memoryCards.every(card => card.matched)) {
      this.stopMemoryTimer();
      this.coinsEarned.emit(25 + this.memoryLevel * 5);
      this.memoryMessage = 'Level cleared. Reward banked.';
      this.playSound(1200);
    }
  }

  nextMemoryLevel(): void {
    const next = this.memoryLevel === this.levels.length ? 1 : this.memoryLevel + 1;
    this.startMemoryLevel(next);
  }

  stopMemoryTimer(): void {
    if (this.memoryTimer) {
      clearInterval(this.memoryTimer);
      this.memoryTimer = undefined;
    }
  }

  playSound(frequency: number): void {
    const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextCtor = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextCtor) {
      return;
    }

    const context = new AudioContextCtor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = 'square';
    gain.gain.setValueAtTime(0.04, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
  }
}
