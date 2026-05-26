import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize
} from '@capacitor-community/admob';

import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdmobService {
  private initialized = false;

  async initialize(): Promise<void> {
    if (!Capacitor.isNativePlatform() || this.initialized) {
      return;
    }

    try {
      await AdMob.initialize({
        initializeForTesting: environment.adMob.initializeForTesting,
        testingDevices: environment.adMob.testingDevices
      });

      await this.requestConsentIfNeeded();
      await this.showBanner();
      this.initialized = true;
    } catch (error) {
      console.warn('AdMob initialization skipped:', error);
    }
  }

  async showBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    const options: BannerAdOptions = {
      adId: environment.adMob.android.bannerId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: environment.adMob.isTesting
    };

    await AdMob.showBanner(options);
  }

  async hideBanner(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await AdMob.hideBanner();
    }
  }

  private async requestConsentIfNeeded(): Promise<void> {
    try {
      let consentInfo = await AdMob.requestConsentInfo();

      if (!consentInfo.canRequestAds && consentInfo.isConsentFormAvailable) {
        consentInfo = await AdMob.showConsentForm();
      }

      if (!consentInfo.canRequestAds) {
        await AdMob.hideBanner();
      }
    } catch (error) {
      console.warn('AdMob consent flow skipped:', error);
    }
  }
}
