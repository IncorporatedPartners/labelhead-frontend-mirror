export interface AppVersionPayload {
  buildId: string;
  buildDate: string;
  displayVersion: string;
  commitSha?: string | null;
}

export const APP_BUILD_ID = __APP_BUILD_ID__;
export const APP_BUILD_DATE = __APP_BUILD_DATE__;
export const APP_BUILD_VERSION = __APP_BUILD_VERSION__;

export async function fetchLiveAppVersion(): Promise<AppVersionPayload> {
  const response = await fetch(`/version.json?ts=${Date.now()}`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch version metadata: HTTP ${response.status}`);
  }

  return response.json();
}
