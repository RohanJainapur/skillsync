import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyJournal, record, streak, validJournal } from '../frontend/src/journal.js'

test('local days, slider grouping, streak expiry and persisted journal', () => {
  const start = {name:'JS',progress:0}
  const first = {...start,progress:1}
  const second = {...start,progress:2}
  const now = new Date(2026,11,31,23,59)
  let data = record(emptyJournal(),[],[start],now)
  assert.equal(data.days.length,0)
  data = record(data,[start],[first],now)
  data = record(data,[first],[second],now)
  assert.equal(data.events.length,2)
  assert.deepEqual(data.days,['2026-12-31'])
  const task = {...second,plan:{tasks:[{done:false,text:'Read'}]}}
  const done = {...second,plan:{tasks:[{done:true,text:'Read'}]}}
  data = record(data,[task],[done],new Date(2027,0,1,0,1))
  assert.equal(streak(data.days,'2027-01-01'),2)
  assert.equal(streak(data.days,'2027-01-02'),2)
  assert.equal(streak(data.days,'2027-01-03'),0)
  assert.ok(validJournal(JSON.parse(JSON.stringify(data))))
})
