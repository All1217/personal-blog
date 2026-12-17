// Restore the original route encoded by GitHub Pages 404.html,
// keeping it under the configured base path (e.g. /personal-blog/).
const params = new URLSearchParams(window.location.search)
const redirectPath = params.get('p')
if (redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//')) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  history.replaceState(null, '', `${base}${redirectPath}`)
}
