import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rianovax.neonarcade',
  appName: 'RianovaX Neon Arcade',
  webDir: 'www',
  bundledWebRuntime: false,
  android: {
    buildOptions: {
      keystorePath: undefined
    }
  }
};

export default config;
