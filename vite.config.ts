import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const pkgPath = path.resolve(__dirname, 'package.json');
  let pkgVersion = '1.0.0';
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {version?: string};
    if (pkg.version && pkg.version.trim()) {
      pkgVersion = pkg.version.trim();
    }
  } catch {
    // Fallback to default SemVer
  }

  const appVersion = (process.env.VITE_APP_VERSION || pkgVersion).replace(/^v/i, '');
  const appBuild = process.env.VITE_APP_BUILD || process.env.GITHUB_RUN_NUMBER || 'dev';
  const appBuildDate = process.env.VITE_APP_BUILD_DATE || new Date().toISOString();
  const appIsReleaseTag =
    process.env.VITE_APP_IS_TAG === 'true' ||
    Boolean(process.env.GITHUB_REF && process.env.GITHUB_REF.startsWith('refs/tags/v'));

  return {
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BUILD__: JSON.stringify(appBuild),
      __APP_BUILD_DATE__: JSON.stringify(appBuildDate),
      __APP_IS_RELEASE_TAG__: JSON.stringify(appIsReleaseTag),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
