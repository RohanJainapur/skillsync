import { createApp } from './api.js'

const port = Number(process.env.PORT || 3001)
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
const { app, close } = await createApp({ uri: process.env.MONGODB_URI })
const server = app.listen(port, host, () => console.log('SkillSync listening on %s:%d', host, port))
for (const signal of ['SIGINT','SIGTERM']) {
  process.once(signal, () => server.close(async () => { await close(); process.exit(0) }))
}
