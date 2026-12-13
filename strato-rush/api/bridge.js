// Keep the shared pilot database on the original game host.
const backend = 'https://strato-rush.blossomingquince512.chatgpt.site'
const routes = new Set(['pilot', 'online', 'google/challenge', 'google/signin', 'google/signout'])
const allowedCookie = /^__Host-rush-(google|nonce)=/
module.exports = async function bridge(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const route = req.query.route
  if (!routes.has(route)) return res.status(404).json({})
  const post = req.method === 'POST'
  if (!post && !(req.method === 'GET' && route === 'pilot')) return res.status(405).json({})
  if (post && (req.headers.origin !== 'https://' + req.headers.host ||
      req.headers['content-type'] !== 'application/json')) return res.status(403).json({})
  const headers = {Origin: backend, 'Content-Type': 'application/json'}
  const cookies = (req.headers.cookie || '').split(/;\s*/).filter(c => allowedCookie.test(c))
  if (cookies.length) headers.Cookie = cookies.join('; ')
  const body = post ? JSON.stringify(req.body ?? {}) : undefined
  if (body && Buffer.byteLength(body) > 49152) return res.status(413).json({})
  try {
    const upstream = await fetch(backend + '/api/' + route, {
      method: req.method, headers, body, redirect: 'error', signal: AbortSignal.timeout(4800)
    })
    const data = await upstream.json()
    const sessions = upstream.headers.getSetCookie().filter(c => allowedCookie.test(c))
    if (sessions.length) res.setHeader('Set-Cookie', sessions)
    return res.status(upstream.status).json(data)
  } catch {
    return res.status(502).json({error:'Pilot service unavailable'})
  }
}
