import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'child_process';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

function getGitCommitSha() {
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return null;
  }
}

function buildMetadataPlugin(metadata: {
  buildId: string;
  buildDate: string;
  displayVersion: string;
  commitSha: string | null;
}) {
  return {
    name: 'labelhead-build-metadata',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(metadata, null, 2),
      });
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const buildDate = new Date().toISOString();
  const commitSha = env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || getGitCommitSha();
  const buildId = (commitSha?.slice(0, 12) || buildDate.replace(/[-:.TZ]/g, '').slice(0, 12));
  const displayVersion = `${buildDate.slice(0, 10).replace(/-/g, '.')}${commitSha ? `-${commitSha.slice(0, 7)}` : ''}`;

  return {
    plugins: [react(), tailwindcss(), buildMetadataPlugin({ buildId, buildDate, displayVersion, commitSha })],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_BUILD_DATE__: JSON.stringify(buildDate),
      __APP_BUILD_VERSION__: JSON.stringify(displayVersion),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
