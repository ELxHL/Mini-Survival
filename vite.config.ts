import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {buildSync as esbuildSync} from 'esbuild';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {transformCssForLegacyTv} from './src/utils/legacyCss';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'terrablock-tv-classic-html',
        apply: 'build',
        transformIndexHtml: {
          order: 'post',
          handler(html: string): string {
            const legacyLoader =
              '<script>(function(){try{var s=window.CSS&&CSS.supports;var ok=s&&s("color","oklab(0.5 0 0)")&&s("inset","0px")&&s("height","100dvh");if(!ok){var l=document.createElement("link");l.rel="stylesheet";l.href="./assets/index-legacy.css";document.head.appendChild(l);}}catch(e){var f=document.createElement("link");f.rel="stylesheet";f.href="./assets/index-legacy.css";document.head.appendChild(f);}})();</script>';
            return html
              .replace(
                /<script\s+nomodule>[\s\S]*?<\/script>/i,
                '<script nomodule defer src="./assets/index-classic.js"></script>',
              )
              .replace('</head>', `${legacyLoader}</head>`);
          },
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds, emits index-legacy.css, and builds index-classic.js
      // for Smart TV browsers without ES module support.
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
          const builtAssets = path.resolve(distDir, 'assets');
          if (fs.existsSync(builtAssets)) {
            const cssFile = fs
              .readdirSync(builtAssets)
              .find((f) => /^index-[^/]+\.css$/.test(f) && f !== 'index-legacy.css');
            if (cssFile) {
              const rawCss = fs.readFileSync(path.join(builtAssets, cssFile), 'utf8');
              fs.writeFileSync(
                path.join(builtAssets, 'index-legacy.css'),
                transformCssForLegacyTv(rawCss),
                'utf8',
              );
            }
            esbuildSync({
              entryPoints: [path.resolve(__dirname, 'src/main.tsx')],
              bundle: true,
              format: 'iife',
              platform: 'browser',
              target: ['es2015', 'chrome56', 'safari11'],
              minify: true,
              jsx: 'automatic',
              define: {'process.env.NODE_ENV': '"production"'},
              loader: {
                '.css': 'empty',
                '.jpg': 'file',
                '.jpeg': 'file',
                '.png': 'file',
                '.webp': 'file',
              },
              assetNames: 'classic-[name]-[hash]',
              outfile: path.join(builtAssets, 'index-classic.js'),
            });
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'three'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      assetsInlineLimit: 0,
      target: ['es2017', 'chrome60', 'safari11'],
      cssTarget: ['chrome61', 'safari12'],
      rollupOptions: {
        output: {
          manualChunks(id: string): string | undefined {
            if (id.includes('node_modules/three')) return 'three-vendor';
            if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react-vendor';
            return undefined;
          },
        },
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
