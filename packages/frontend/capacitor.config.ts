import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thelastcross.game',
  appName: 'The Last Cross',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#241B2E',
      showSpinner: false,
    },
    // Barras do sistema sempre na cor da tinta, com ícones claros, em qualquer tema (SPEC-037 S10).
    StatusBar: { style: 'DARK', backgroundColor: '#241B2E' },
    SystemBars: { style: 'DARK' },
  },
};

export default config;
