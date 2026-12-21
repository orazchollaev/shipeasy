import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported, logEvent } from 'firebase/analytics';

const env = import.meta.env;

/**
 * Firebase Analytics. No-op unless VITE_FIREBASE_MEASUREMENT_ID is set, so
 * local dev and forks never send data. The site is hash-routed, so page views
 * are logged manually on every route change.
 */
export function initAnalytics(): void {
  if (!env.VITE_FIREBASE_MEASUREMENT_ID || !env.VITE_FIREBASE_API_KEY) return;
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
  });
  void isSupported().then((ok) => {
    if (!ok) return;
    const analytics = getAnalytics(app);
    const track = (): void =>
      logEvent(analytics, 'page_view', {
        page_title: document.title,
        page_location: location.href,
        page_path: location.pathname + location.hash,
      });
    track();
    addEventListener('hashchange', track);
  });
}
