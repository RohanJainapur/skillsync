import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from './api.js'

test('account lifecycle, isolation and skill revisions', async t => {
  const {app,close} = await createApp({test:true})
  const server = app.listen(0,'127.0.0.1')
  await new Promise(resolve => server.once('listening',resolve))
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await close()
  })
  async function call(route, status, data, cookie='') {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + route,{
      method: route === 'skills' ? 'PUT' : data ? 'POST' : 'GET',
      headers: {'Content-Type':'application/json','X-SkillSync':'1',cookie},
      body: JSON.stringify(data)
    })
    const body = await res.text()
    assert.equal(res.status,status,route + ' ' + body)
    return {body:body && JSON.parse(body), cookie:res.headers.get('set-cookie')?.split(';')[0]}
  }
  const account = {email:'one@example.org',password:'test-only-passphrase'}
  await call('session',401)
  const a = await call('register',200,account)
  assert.equal(a.body.digest,undefined)
  await call('register',409,account)
  const data = {email:account.email,revision:0,skills:[{name:'JS',category:'Programming',progress:43,plan:{title:'Build app',due:'2027-02-01',done:false,tasks:[{text:'Learn JSX',done:true}]}}]}
  await call('skills',400,{...data,skills:[null]},a.cookie)
  data.journal = {name:'Learner',bio:'Practice',days:['2026-12-19'],
    events:[{day:'2026-12-19',time:1797678000000,label:'JS - Progress 43%',slider:true}]}
  await call('skills',400,{...data,journal:{...data.journal,days:['invalid']}},a.cookie)
  data.journal.career = {
    projects:[{title:'Dashboard',description:'Charts',status:'Completed',link:'',due:'',include:true}],
    certificates:[{title:'JS',issuer:'College',issued:'2026-05-01',expires:'',link:'',include:false}],
    resume:{name:'Learner',role:'Developer',contact:'',summary:'',education:'',experience:'',skills:['JS']}
  }
  const badLink = structuredClone(data)
  badLink.journal.career.projects[0].link = 'javascript:alert(1)'
  await call('skills',400,badLink,a.cookie)
  const invalid = structuredClone(data)
  invalid.skills[0].plan.due = '2027-02-30'
  await call('skills',400,invalid,a.cookie)
  invalid.skills[0].plan.due = ''
  invalid.skills[0].plan.tasks[0].done = 'yes'
  await call('skills',400,invalid,a.cookie)
  await call('skills',200,data,a.cookie)
  await call('skills',409,data,a.cookie)
  const b = await call('register',200,{...account,email:'two@example.org'})
  await call('skills',403,data,b.cookie)
  assert.deepEqual((await call('session',200,undefined,b.cookie)).body.skills,[])
  await call('logout',204,{},a.cookie)
  await call('session',401,undefined,a.cookie)
  await call('login',401,{...account,password:'wrong-passphrase'})
  const restored = (await call('login',200,account)).body
  assert.deepEqual(restored.skills,data.skills)
  assert.deepEqual(restored.journal,data.journal)
  assert.equal(b.body.journal.name,'')
})
