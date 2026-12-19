const build = new URL('./dist/index.html', document.currentScript.src)
// Live Server serves HTML directly and cannot compile React JSX.
const preview = new Image()
const target = 'http://localhost:5173/'
let finished = false
async function fallback() {
  if (finished) return
  finished = true
  try {
    const response = await fetch(build.href)
    if (response.ok && (await response.text()).includes('SkillSync')) {
      location.replace(build.href)
      return
    }
  } catch { /* No local build available. */ }
  document.getElementById('status').textContent = 'Start the development server to continue.'
}
preview.onload = () => {
  if (!finished) {
    finished = true
    location.replace(target)
  }
}
preview.onerror = fallback
preview.src = target + 'mark.svg?check=' + Date.now()
setTimeout(fallback, 3000)
