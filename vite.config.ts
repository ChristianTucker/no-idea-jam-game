import { defineConfig } from 'vite'
import { compression, defineAlgorithm } from 'vite-plugin-compression2'
import { constants as zlibConstants } from 'node:zlib'

export default defineConfig({
  root: '.',

  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true,
      },
    },
  },

  plugins: [
    // Pre-compress all text assets in three formats.
    // CDN/server picks the best based on Accept-Encoding:
    //   zstd  → fastest decompression, Chrome 123+, Firefox 126+, Safari 18.2+
    //   br    → best ratio, all modern browsers
    //   gzip  → universal fallback
    compression({
      exclude: [/\.(br|gz|zst)$/, /\.(png|jpg|jpeg|gif|webp|avif|woff2?)$/],
      threshold: 256,
      algorithms: [
        'gzip',
        defineAlgorithm('brotliCompress', {
          params: {
            [zlibConstants.BROTLI_PARAM_QUALITY]: zlibConstants.BROTLI_MAX_QUALITY,
          },
        }),
        'zstd',
      ],
    }),
  ],

  build: {
    target: 'esnext',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: 'hidden',
    chunkSizeWarningLimit: 150,
    cssMinify: 'lightningcss',

    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'three'
          if (id.includes('node_modules/bitecs')) return 'ecs'
        },
      },
      treeshake: {
        moduleSideEffects: false,
      },
    },
  },
})
