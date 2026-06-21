import { useEffect } from 'react';
import { APP_BUILD_ID, fetchLiveAppVersion } from '../lib/appVersion';

const VERSION_QUERY_PARAM = 'lh-build';
const VERSION_CHECK_INTERVAL_MS = 60_000;

function stripVersionQueryParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(VERSION_QUERY_PARAM)) return;

  url.searchParams.delete(VERSION_QUERY_PARAM);
  window.history.replaceState({}, '', url.toString());
}

function forceFreshNavigation(nextBuildId: string) {
  const url = new URL(window.location.href);
  const currentOverride = url.searchParams.get(VERSION_QUERY_PARAM);

  if (currentOverride !== nextBuildId) {
    url.searchParams.set(VERSION_QUERY_PARAM, nextBuildId);
    window.location.replace(url.toString());
    return;
  }

  window.location.reload();
}

export function BuildVersionGuard() {
  useEffect(() => {
    if (import.meta.env.DEV) return;

    stripVersionQueryParam();

    let cancelled = false;
    let isChecking = false;

    const checkVersion = async () => {
      if (cancelled || isChecking) return;
      isChecking = true;

      try {
        const liveVersion = await fetchLiveAppVersion();
        if (cancelled) return;

        if (liveVersion.buildId && liveVersion.buildId !== APP_BUILD_ID) {
          console.info(`[BuildVersionGuard] Stale bundle detected (${APP_BUILD_ID} -> ${liveVersion.buildId}). Refreshing.`);
          forceFreshNavigation(liveVersion.buildId);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('[BuildVersionGuard] version check failed:', error);
        }
      } finally {
        isChecking = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    };

    void checkVersion();
    window.addEventListener('focus', handleVisibility);
    document.addEventListener('visibilitychange', handleVisibility);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    }, VERSION_CHECK_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibility);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return null;
}
