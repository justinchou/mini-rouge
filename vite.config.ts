import { defineConfig } from 'vite'
export default defineConfig({
  server: { allowedHosts: ['web'],
    proxy: { '/api': { target: 'http://api:3190' } },
    watch: { ignored: ['**/local-docs/**'] },
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/server/**', '**/tests/**', '**/local-docs/**', '**/art/**', '**/*.{crt,pem,key}'] }
  },
  build: { target: 'es2022' }
})
