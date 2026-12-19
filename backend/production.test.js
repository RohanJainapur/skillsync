import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { createApp } from './api.js'

test('built app, health, proxy login and session restoration', async t => {
  const db = await MongoMemoryServer.create({ binary: { downloadDir: resolve('backend/.mongo-bin') } })
  let closeApp
  t.after(async () => {
    try { await closeApp?.() } finally { await db.stop() }
  })
  process.env.NODE_ENV = 'production'
  process.env.SESSION_SECRET = randomBytes(48).toString('hex')
  process.env.TRUST_PROXY = '1'
  const { app, close } = await createApp({ uri: db.getUri('production_test') })
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  closeApp = async () => {
    await new Promise(resolve => server.close(resolve))
    await close()
  }
  const base = 'http://127.0.0.1:' + server.address().port
  const html = await (await fetch(base)).text()
  assert.match(html, /SkillSync/)
  assert.doesNotMatch(html, /preview\.js|localhost:5173/)
  assert.match(html, /assets\/[^"]+\.js/)
  for (const [,asset] of html.matchAll(/(?:src|href)="(\.?\/[^"]+)"/g)) {
    assert.equal((await fetch(new URL(asset,base))).status, 200)
  }
  assert.equal((await fetch(base + '/healthz')).status, 200)
  assert.equal((await fetch(base + '/server.js')).status, 404)
  const headers = {'X-Forwarded-Proto':'https','Content-Type':'application/json','X-SkillSync':'1'}
  const body = JSON.stringify({email:'test@example.org',password:'local-test-password'})
  for (const route of ['register','login']) {
    const response = await fetch(base + '/api/' + route, {method:'POST', headers, body})
    assert.equal(response.status,200)
    const cookie = response.headers.get('set-cookie')
    assert.match(cookie, /Secure/)
    const session = await fetch(base + '/api/session', {headers:{...headers,cookie:cookie.split(';')[0]}})
    const profile = await session.json()
    assert.equal(profile.email,'test@example.org')
    const skills = [{ name:'React', category:'Web development', progress:60 }]
    if (route === 'register') {
      const saved = await fetch(base + '/api/skills', {
        method: 'PUT', headers: {...headers, cookie:cookie.split(';')[0]},
        body: JSON.stringify({ email:profile.email, revision:profile.revision, skills })
      })
      assert.equal(saved.status, 200)
    } else {
      assert.deepEqual(profile.skills, skills)
    }
  }
})
