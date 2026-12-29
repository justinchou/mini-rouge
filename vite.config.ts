import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }
export default defineConfig({
  define: { 'import.meta.env.MINI_ROUGE_VERSION': JSON.stringify('v' + pkg.version) },
  server: { allowedHosts: ['web'],
    proxy: { '/api': { target: 'http://api:3190' } },
    watch: { ignored: ['**/local-docs/**'] },
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/server/**', '**/tests/**', '**/local-docs/**', '**/art/**', '**/*.{crt,pem,key}'] }
  },
  build: {
    target: 'es2022',
    rollupOptions: { input: { index: 'index.html', admin: 'admin/index.html' } }
  }
})
