import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';

const env = import.meta.env;

/**
 * Firebase Analytics. No-op unless the VITE_FIREBASE_* variables are set (see .env.example),
 * so local dev and forks never send data. Every page is a real HTML document, so the SDK's
 * automatic page_view event is enough.
 */
if (env['VITE_FIREBASE_MEASUREMENT_ID'] && env['VITE_FIREBASE_API_KEY']) {
  const app = initializeApp({
    apiKey: env['VITE_FIREBASE_API_KEY'],
    authDomain: env['VITE_FIREBASE_AUTH_DOMAIN'],
    projectId: env['VITE_FIREBASE_PROJECT_ID'],
    appId: env['VITE_FIREBASE_APP_ID'],
    measurementId: env['VITE_FIREBASE_MEASUREMENT_ID'],
  });
  void isSupported().then((ok) => {
    if (ok) getAnalytics(app);
  });
}
