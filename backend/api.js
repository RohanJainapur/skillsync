import { fileURLToPath } from 'node:url'
import { access } from 'node:fs/promises'
import { validJournal, emptyJournal } from '../frontend/src/journal.js'
import express from 'express'
import session from 'express-session'
import { MongoStore } from 'connect-mongo'
import { rateLimit } from 'express-rate-limit'
import { MongoClient, ObjectId } from 'mongodb'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { categories, validPlan } from '../frontend/src/skills.js'

const derive = promisify(scrypt)
const hash = (password, salt) => derive(password, salt, 64, { N: 32768, maxmem: 64 * 1024 ** 2 })
const regenerate = promisify(session.Session.prototype.regenerate)

export async function createApp({ uri, test = false } = {}) {
  let local
  const production = process.env.NODE_ENV === 'production'
  if (production && (!uri || !process.env.SESSION_SECRET)) throw Error('Set MONGODB_URI and SESSION_SECRET')
  const dist = fileURLToPath(new URL('../frontend/dist/', import.meta.url))
  if (production) {
    if (process.env.SESSION_SECRET.length < 32) throw Error('Use a SESSION_SECRET of at least 32 characters')
    await access(resolve(dist, 'index.html'))
  }
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core')
    const instance = { ip: '127.0.0.1', storageEngine: 'wiredTiger' }
    if (!test) {
      instance.dbPath = process.env.LOCALAPPDATA ? resolve(process.env.LOCALAPPDATA, 'SkillSync', 'mongodb') : resolve('.data')
      await mkdir(instance.dbPath, { recursive: true })
    }
    local = await MongoMemoryServer.create({ instance, binary: { downloadDir: resolve('.mongo-bin') } })
    uri = local.getUri('skillsync')
  }
  const client = await MongoClient.connect(uri)
  const users = client.db().collection('users')
  await users.createIndex({email: 1}, {unique: true})
  const app = express()
  app.disable('x-powered-by')
  if (production && process.env.TRUST_PROXY) {
    const proxy = process.env.TRUST_PROXY
    app.set('trust proxy', proxy === '1' ? 1 : proxy)
  }
  app.get('/healthz', async (req, res) => {
    try {
      await client.db().command({ ping: 1 }, { timeoutMS: 3000 })
      res.json({ status: 'ok' })
    } catch {
      res.status(503).json({ status: 'unavailable' })
    }
  })
  if (production) {
    app.use(express.static(dist, { dotfiles: 'deny' }))
    app.use((req, res, next) => req.path.startsWith('/api/') ? next() : res.sendStatus(404))
  }
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'GET' && req.get('X-SkillSync') !== '1') return res.status(403).json({error:'Account changed. Reload before saving.'})
    next()
  })
  app.use(express.json({limit: '512kb'}))
  app.use(session({
    name: 'skillsync.sid',
    secret: process.env.SESSION_SECRET || randomBytes(48).toString('hex'),
    store: MongoStore.create({client, dbName: client.db().databaseName}),
    resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 7 * 86400000 }
  }))
  const limit = rateLimit({windowMs: 60000, limit: 12, message: {error:'Too many attempts. Try again in a minute.'}})
  const profile = ({email, skills, revision, journal = emptyJournal()}) => ({email, skills, revision, journal})
  app.post(['/api/register','/api/login'], limit, async (req,res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = req.body?.password
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 12 || password.length > 256)
      return res.status(400).json({error:'Enter a valid email and a password of 12 to 256 characters.'})
    let user
    if (req.path === '/api/register') {
      const salt = randomBytes(16).toString('hex')
      user = {email, salt, digest: (await hash(password,salt)).toString('hex'), skills: [], revision: 0}
      try { await users.insertOne(user) }
      catch (err) {
        if (err.code === 11000) return res.status(409).json({error:'Email already registered. Sign in instead.'})
        throw err
      }
    } else {
      user = await users.findOne({email})
      const digest = await hash(password, user?.salt ?? 'missing')
      if (!user || !timingSafeEqual(digest, Buffer.from(user.digest,'hex')))
        return res.status(401).json({error:'Incorrect email or password.'})
    }
    await regenerate.call(req.session)
    req.session.userId = user._id.toString()
    res.json(profile(user))
  })
  app.post('/api/logout', async (req,res) => {
    await promisify(req.session.destroy.bind(req.session))()
    res.clearCookie('skillsync.sid').sendStatus(204)
  })
  app.use(async (req,res,next) => {
    const id = req.session.userId
    if (id) req.user = await users.findOne({_id:new ObjectId(id)}, {projection:{salt:0,digest:0}})
    if (!req.user) return res.status(401).json({error:'Sign in again.'})
    next()
  })
  app.get('/api/session', (req,res) => res.json(profile(req.user)))
  app.put('/api/skills', async (req,res) => {
    const {skills,revision,email,journal = req.user.journal ?? emptyJournal()} = req.body ?? {}
    const names = new Set()
    if (!validJournal(journal) || !Array.isArray(skills) || !Number.isSafeInteger(revision) || skills.some(item => {
      if (typeof item?.name !== 'string' || !item.name.trim() || item.name !== item.name.trim() ||
          (item.plan !== undefined && !validPlan(item.plan)) ||
          !categories.includes(item.category) || !Number.isInteger(item.progress) ||
          item.progress < 0 || item.progress > 100 || names.has(item.name.toLowerCase())) return true
      names.add(item.name.toLowerCase())
      return false
    })) return res.status(400).json({error:'Invalid skill list.'})
    if (email !== req.user.email) return res.status(403).json({error:'Account changed. Reload before saving.'})
    const result = await users.updateOne({_id:req.user._id,revision}, {
      $set:{journal: {
        ...(journal.career && { career: journal.career }),
        name: journal.name, bio: journal.bio, days: journal.days,
        events: journal.events.map(({day,time,label,slider}) => ({day,time,label,slider}))
      }, skills:skills.map(({name,category,progress,plan}) => ({
        name, category, progress,
        ...(plan && { plan: {
          title: plan.title, due: plan.due, done: plan.done,
          tasks: plan.tasks.map(({text,done}) => ({text,done}))
        } })
      }))}, $inc:{revision:1}
    })
    if (!result.matchedCount) return res.status(409).json({error:'Skills changed elsewhere. Reload to see the latest version.'})
    res.json({revision:revision+1})
  })
  app.use((err,req,res,next) => {
    res.status(err.status || 500).json({error:err.status === 413 ? 'Skill list too large.' : 'Could not process request.'})
  })
  return {app, close: async () => {
    await client.close()
    if (local) await local.stop({doCleanup:test})
  }}
}
