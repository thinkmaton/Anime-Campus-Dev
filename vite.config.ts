import { defineConfig } from 'vite'
export default defineConfig({
  preview: { host: '127.0.0.1' },
  base: './',
  server: {
    host: '127.0.0.1',
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key}',
        '**/.git/**',
        '**/.local/**',
        '**/references/**',
        '**/blender/**',
      ],
    },
    watch: { ignored: ['**/.local/**', '**/references/**', '**/blender/**', '**/test-results/**'] },
  },
  build: {
    rollupOptions: {
      input: { index: 'index.html', teacher: 'teacher.html' },
      output: { manualChunks: { three: ['three'] } },
    },
    chunkSizeWarningLimit: 600,
  },
})
