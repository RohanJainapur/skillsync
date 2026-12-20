import { cpSync, readFileSync, writeFileSync } from 'node:fs'

// GitHub Pages serves the repository root under /skillsync/.
cpSync('dist/assets', '../pages-assets', { recursive: true })
const html = readFileSync('dist/index.html', 'utf8')
  .replaceAll('./assets/', './pages-assets/')
  .replace('./mark.svg', './frontend/public/mark.svg')
writeFileSync('../index.html', html)
