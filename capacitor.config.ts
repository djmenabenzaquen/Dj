const config = {
  appId: 'com.menahem.prodj.programs',
  appName: 'Menahem Pro Dj Programs',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#050505',
    },
  },
};

export default config;
