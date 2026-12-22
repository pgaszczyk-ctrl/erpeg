import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspect} from './worker.mjs'
const branch='claude/bold-gauss-peehzd'
const t=Date.parse('2026-12-23T04:30:00Z')
const run=(status,conclusion,created_at='2026-12-23T03:23:00Z')=>({
  workflow_id:461191920,head_branch:branch,status,conclusion,event:'schedule',created_at
})
function fake(runs=[],status=200,extra=0) {
  const calls=[]
  const request=async (url,{method,headers,body,redirect})=>{
    assert.equal(redirect,'error')
    assert.equal(headers.Authorization,'Bearer test')
    assert.ok(url.startsWith('https://api.github.com/repos/pgaszczyk-ctrl/erpeg/actions/workflows/kopia-bazy.yml/'))
    if (method==='POST') {
      assert.ok(url.endsWith('/dispatches'))
      calls.push(JSON.parse(body))
      return new Response(null,{status:204})
    }
    assert.equal(new URL(url).searchParams.get('branch'),branch)
    return Response.json({total_count:runs.length+extra,workflow_runs:runs},{status})
  }
  return {calls,request}
}
test('winter, summer and both DST shifts: 11 slots over 50 minutes',async()=>{
  for (const date of ['2026-12-23T04:30','2027-03-28T03:30','2027-07-12T03:30','2027-10-31T04:30']){
    const start=Date.parse(date+':00Z'),f=fake([run('completed','failure')])
    for(let n=-60;n<=120;n+=5){
      const time=start+n*60000
      assert.equal(await inspect(time,time+5000,'test',f.request),n>=0&&n<=50?'requested':'outside')
    }
    assert.equal(f.calls.length,11)
    assert.deepEqual(f.calls[0],{ref:branch,inputs:{day:date.slice(0,10)}})
  }
})
test('queued, requested, waiting, running and successful runs block dispatch', async()=>{
  for (const status of ['queued','requested','waiting','in_progress','pending','completed']){
    const f=fake([run(status,'success')])
    assert.equal(await inspect(t,t,'test',f.request),status==='completed'?'done':'busy')
    assert.equal(f.calls.length,0)
  }
})
test('first success ends retries even when another attempt failed',async()=>{
  const f=fake([run('completed','failure'),{...run('completed','success'),event:'workflow_dispatch'}])
  assert.equal(await inspect(t,t,'test',f.request),'done')
  assert.equal(f.calls.length,0)
})
test('no prior run, then dispatch, then success',async()=>{
  const runs=[], f=fake(runs)
  for(let n=0;n<11;n++){
    const time=t+n*300000
    await inspect(time,time,'test',f.request)
    if(n===0)runs.push({...run('in_progress',null,new Date(time).toISOString()),event:'workflow_dispatch'})
    if(n===1)Object.assign(runs[0],{status:'completed',conclusion:'success'})
  }
  assert.equal(f.calls.length,1)
})
test('invalid API state or credentials fail closed',async()=>{
  for(const f of [fake([],403),fake([],429),fake([],500),fake([{}]),fake([],200,1)]){
    await assert.rejects(inspect(t,t,'test',f.request))
    assert.equal(f.calls.length,0)
  }
  await assert.rejects(inspect(t,t,'',fake().request))
})
test('expiry and limits',async()=>{
  const f=fake(Array.from({length:11},()=>({...run('completed','failure'),event:'workflow_dispatch'})))
  assert.equal(await inspect(t,t,'test',f.request),'limit')
  assert.equal(await inspect(t,t+300000,'test',f.request),'outside')
  assert.equal(await inspect(t,t,'test',fake().request,()=>t+300000),'outside')
  assert.equal(f.calls.length,0)
})
