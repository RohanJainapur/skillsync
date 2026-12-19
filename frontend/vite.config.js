import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3001' } },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    {
      name: 'skillsync-entry',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.replace(
            '<script src="./preview.js"></script>',
            '<script type="module" src="/src/main.jsx"></script>',
          )
        },
      },
    },
  ],
})
