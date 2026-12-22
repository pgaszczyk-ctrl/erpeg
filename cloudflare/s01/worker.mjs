// No HTTP endpoint. This worker never receives database or bucket credentials.
const base = 'https://api.github.com/repos/pgaszczyk-ctrl/erpeg/actions/workflows/kopia-bazy.yml'
const branch = 'claude/bold-gauss-peehzd'
const local = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Warsaw', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
})
export async function inspect(time, now, token, request = fetch, controllerTime) {
  const [day, clock] = local.format(new Date(time)).split(' ')
  if (clock < '05:30' || clock > '06:20' || Number(clock.slice(-2))%5 ||
      now < time || now-time >= 300000 || local.format(new Date(now)).slice(-5) > '06:20') return 'outside'
  if (!token) throw Error('S01: missing credential')
  async function github(path, body) {
    const response = await request(base + path, {
      method: body ? 'POST' : 'GET', redirect:'error', signal:AbortSignal.timeout(10000),
      headers:{Accept:'application/vnd.github+json','User-Agent':'exp-lore-s01',
        Authorization:'Bearer '+token, 'Content-Type':'application/json','Cache-Control':'no-cache'},
      body:body ? JSON.stringify(body) : undefined
    })
    if (!response.ok) throw Error('S01: GitHub HTTP '+response.status)
    return response
  }
  // Include the entire Warsaw day, even on clock changes. The workflow also checks R2.
  const since = new Date(time - 8*3600000).toISOString().slice(0,19)+'Z'
  const query = new URLSearchParams({branch, created:'>='+since, per_page:'30'})
  const result = await (await github('/runs?'+query)).json()
  const runs = result.workflow_runs
  if (!Array.isArray(runs) || runs.length !== result.total_count ||
      runs.some(r=>r.head_branch!==branch || r.workflow_id!==461191920 ||
        !Number.isFinite(Date.parse(r.created_at)) || !r.status)) throw Error('S01: incomplete list')
  if (runs.some(r=>r.status !== 'completed')) return 'busy'
  const today = runs.filter(r=>local.format(new Date(r.created_at)).startsWith(day+' '))
  if (today.some(r=>r.conclusion==='success' && ['schedule','workflow_dispatch'].includes(r.event))) return 'done'
  const dispatches=today.filter(r=>r.event==='workflow_dispatch')
  if (dispatches.length>=11 || dispatches.some(r=>Date.parse(r.created_at)>=time)) return 'limit'
  if (typeof controllerTime === 'function' && controllerTime() >= time+300000) return 'outside'
  await github('/dispatches',{ref:branch,inputs:{day}})
  return 'requested'
}
export default {
  async scheduled(controller,env) {
    controller.noRetry()
    const result = await inspect(controller.scheduledTime,Date.now(),env.GH_ACTIONS_TOKEN,fetch,Date.now)
    if (result !== 'outside') console.log('S01 '+result)
  }
}
