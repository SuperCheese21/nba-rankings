import {teams} from './teams.js'

const $ = id => document.getElementById(id)
const themeButton = $('theme')
function renderTheme(){
  const dark = savedTheme ? savedTheme === 'dark' : systemDark.matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  themeButton.setAttribute('aria-pressed', String(dark))
  themeButton.title = dark ? 'Switch to light mode' : 'Switch to dark mode'
}
themeButton.onclick = () => {
  savedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('courtindex-theme', savedTheme) } catch {}
  renderTheme()
}
systemDark.addEventListener('change', renderTheme)
window.addEventListener('storage', event => {
  if (event.key === 'courtindex-theme') {
    savedTheme = event.newValue
    renderTheme()
  }
})
renderTheme()

const icons = {
  down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', left:'m15 6-6 6 6 6',
  arrow:'M12 4v16m-6-6 6 6 6-6', close:'M6 6l12 12M18 6 6 18',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',
  filter:'M3 5h18M6 12h12M9 19h6',
  calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM7 3v4m10-4v4M3 10h18'
}
const icon = k => `<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(i => i.innerHTML = icon(i.dataset.icon))
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const normalize = x => x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'')
const formatYear = y => `${y-1}–${String(y).slice(-2)}`
const fmt = (v, digits=1) => Number.isFinite(v) ? v.toFixed(digits) : '—'
const percent = (a,b) => b ? fmt(a/b*100)+'%' : '—'
const pct = v => Number.isFinite(v) ? fmt(v)+'%' : '—'
const logo = code => `<img referrerpolicy="no-referrer" class="logo" alt="" src="media/${teams[code].id}.svg">`
const largePhotos = new Set([2544, 201142, 201566, 201935, 201939, 202695, 203076, 203507, 203954, 203999, 1628983, 1629029, 1641705])
const photo = (p,large=false) => {
  const id = Number(p.id)
  const file = large && largePhotos.has(id) ? id+'-large' : id
  return `<img alt="" class="${large?'portrait':'face'}" src="media/${file}.png" data-id="${id}" ${large?'':'loading="lazy"'}>`
}
document.addEventListener('error', e => {
  const img = e.target
  if (!(img instanceof HTMLImageElement)) return
  if (img.dataset.id) {
    img.src = `https://cdn.nba.com/headshots/nba/latest/260x190/${Number(img.dataset.id)}.png`
    delete img.dataset.id
  } else img.style.visibility='hidden'
},true)

const skills = ['scoring','rebounding','playmaking','defense']
const labels = {name:'Player',team:'Team',gp:'GP',overall:'Overall',scoring:'Scoring',rebounding:'Rebounding',
  playmaking:'Playmaking',defense:'Defense',min:'MIN',pts:'PTS',reb:'REB',ast:'AST',stl:'STL',blk:'BLK',
  fgPct:'FG%',threePct:'3P%',ftPct:'FT%'}
const snapshot = 'https://raw.githubusercontent.com/SuperCheese21/nba-rankings/snapshots/current.json'
let dataset, players = [], sort='overall', direction=-1, view='ratings', page=0, generation=0
const pageSize = 25
const getJSON = async url => {
  const response = await fetch(url,{signal:AbortSignal.timeout(12000)})
  if (!response.ok) throw Error('Could not load season')
  const data = await response.json()
  if (!data.players?.length || data.players.some(p => !Object.hasOwn(teams,p.team) || !Number.isFinite(p.overall))) throw Error('Invalid season')
  return data
}

function activate(data) {
  dataset = data
  players = [...data.players].sort((a,b) => b.overall-a.overall)
  players.forEach((p,i) => {
    p.rank = i+1
    p.fgPct = p.fga ? 100*p.fg/p.fga : null
    p.threePct = p.tpa ? 100*p.three/p.tpa : null
    p.ftPct = p.fta ? 100*p.ft/p.fta : null
    p.ranks = {}
  })
  for (const key of skills) {
    [...players].sort((a,b) => b[key]-a[key]).forEach((p,i) => p.ranks[key]=i+1)
  }
  const selected = $('season').value
  if (selected === 'current') {
    const date = new Date(data.updated)
    const fresh = Date.now()-date < 3*3600000
    const formatted = date.toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})
    $('status').innerHTML = `<span class="${fresh?'fresh':'old'}"></span>Updated ${formatted}`
    $('season').options[0].text = formatYear(data.year)
  } else {
    $('status').textContent = selected==='2026-snapshot' ? 'Workbook snapshot · Dec 31, 2025' : 'Season archive'
  }
  $('source').textContent = `${players.length} ranked players · ${data.archive?'Original season workbook':'500-minute pace over 82 games'}`
  renderLeaders()
  renderTable()
}

async function checkLatest(request = generation) {
  if ($('season').value !== 'current') return
  try {
    const data = await getJSON(snapshot + '?v=' + Math.floor(Date.now()/300000))
    if (data.pace!==500 || request!==generation) return
    if (!dataset || Date.parse(data.updated)>Date.parse(dataset.updated)) activate(data)
    else if (Date.now()-Date.parse(dataset.updated)>3*3600000) $('status').querySelector('span')?.classList.replace('fresh','old')
  } catch {
    if (!dataset && request===generation) $('status').innerHTML='Season unavailable. <button id="retry">Try again</button>'
  }
}
async function load() {
  const request = ++generation
  const selected = $('season').value
  $('status').textContent='Loading rankings…'
  dataset=null
  players=[]
  for (const id of ['leaders','rows','columns','count','pages','source']) $(id).replaceChildren()
  $('empty').hidden=true
  page=0
  try {
    const data = await getJSON(`data/${selected}.json`)
    if (request!==generation) return
    activate(data)
  } catch {
    if (request===generation) $('status').innerHTML='Season unavailable. <button id="retry">Try again</button>'
  }
  if (request===generation) checkLatest(request)
}
function renderLeaders() {
  const group = players.filter(p => !$('team').value || p.team===$('team').value)
  $('leaders').innerHTML=group.slice(0,3).map(p=>{
    const [first,...rest]=p.name.split(' ')
    const last=rest.join(' ')
    return `<button class="card" style="--color:${teams[p.team].color}" data-rank="${p.rank}">
      <span class="court"></span>${photo(p,true)}
      <span class="tag"><strong>#${p.rank}</strong>${logo(p.team)}${escape(p.team)}</span>
      <span class="first">${escape(first)}</span>
      <b class="last" style="--chars:${Math.max(last.length,9)}">${escape(last)}</b>
      <span class="score">${fmt(p.overall,2)} <small>Overall</small></span>
    </button>`
  }).join('')
}
function value(p,key) {
  if (view==='perGame' && ['min','pts','reb','ast','stl','blk'].includes(key)) return p[key]/p.gp
  return p[key]
}
function cell(p,key) {
  if (key==='name') return `<button class="name">${photo(p)}<span>${escape(p.name)}</span></button>`
  if (key==='team') return `<span class="club" title="${teams[p.team].name}">${logo(p.team)}${escape(p.team)}</span>`
  if (key==='gp') return Number(p.gp)
  if (key==='overall') return `<strong>${fmt(p.overall,2)}</strong>`
  if (skills.includes(key)) return `<span class="metric">${fmt(p[key],2)}<i><b style="width:${100*(players.length-p.ranks[key])/(players.length-1)}%"></b></i></span>`
  if (key.endsWith('Pct')) return pct(p[key])
  return fmt(value(p,key),view==='totals' && key!=='min'?0:1)
}
function renderTable() {
  if (!dataset) return
  const query=normalize($('search').value)
  const list=players.filter(p => (!$('team').value || p.team===$('team').value) && normalize(p.name).includes(query))
  list.sort((a,b)=>{
    const x=value(a,sort), y=value(b,sort)
    if(x==null || y==null) return (x==null)-(y==null)
    return direction*(typeof x==='string'? x.localeCompare(y) : x-y) || a.rank-b.rank
  })
  const keys=['name','team','gp',...(view==='ratings'? ['overall',...skills] :
    ['min','pts','reb','ast','stl','blk','fgPct','threePct','ftPct'])]
  const start=page*pageSize
  $('columns').innerHTML=`<tr><th class="rank" title="League rank by overall rating">#</th>`+keys.map(k =>
    `<th class="${k}" aria-sort="${sort===k?(direction===1?'ascending':'descending'):'none'}"><button data-sort="${k}">${labels[k]}${sort===k?icon('arrow'):''}</button></th>`).join('')+'<th></th></tr>'
  $('rows').innerHTML=list.slice(start,start+pageSize).map(p=>
    `<tr data-rank="${p.rank}"><td class="rank">${p.rank}</td>${keys.map(k=>`<td class="${k}">${cell(p,k)}</td>`).join('')}<td>${icon('right')}</td></tr>`
  ).join('')
  $('empty').hidden=list.length!==0
  $('count').textContent=list.length? `${start+1}–${Math.min(start+pageSize,list.length)} of ${list.length} players` : '0 players'
  $('pages').innerHTML=`<button aria-label="Previous page" data-page="-1" ${page===0?'disabled':''}>${icon('left')}</button>
    <button aria-label="Next page" data-page="1" ${start+pageSize>=list.length?'disabled':''}>${icon('right')}</button>`
}
function resetSort() {
  sort=view==='ratings'?'overall':'pts'
  direction=-1
  page=0
}
function filter(){
  page=0
  renderLeaders()
  renderTable()
}
$('team').innerHTML='<option value="">All teams</option>'+Object.keys(teams).sort((a,b)=>teams[a].name.localeCompare(teams[b].name))
  .map(k=>`<option value="${k}">${teams[k].name}</option>`).join('')
$('season').innerHTML='<option value="current">2026–27</option>'+Array.from({length:13},(_,i)=>2026-i)
  .map(y=>`<option value="${y}">${formatYear(y)}</option>`+(y===2026?'<option value="2026-snapshot">2025–26 · Dec</option>':'')).join('')
$('season').onchange=load
$('team').onchange=filter
$('search').oninput=()=>{page=0;renderTable()}
$('clear').onclick=()=>{$('team').value='';$('search').value='';filter()}
document.addEventListener('click',e=>{
  const target=e.target.closest('button, tr[data-rank]')
  if (!target) return
  const d=target.dataset
  if(target.id==='retry') load()
  if(d.view) {
    view=d.view
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b===target))
    resetSort()
    renderTable()
  }
  if(d.sort){
    direction=sort===d.sort?-direction:['name','team'].includes(d.sort)?1:-1
    sort=d.sort
    page=0
    renderTable()
    document.querySelector(`[data-sort="${sort}"]`).focus({preventScroll:true})
  }
  if(d.page){
    page+=Number(d.page)
    renderTable()
    document.querySelector('.board').scrollIntoView({block:'start'})
  }
  const row=target.closest('[data-rank]')
  if(row) detail(players[Number(row.dataset.rank)-1])
})
load()
setInterval(()=>{if(!document.hidden)checkLatest()}, 5*60*1000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkLatest()})


const drawer=$('drawer')
function openPanel(html){
  $('panel').innerHTML=html
  drawer.showModal()
  drawer.scrollTop=0
}
$('close').onclick=()=>drawer.close()
drawer.onclick=e=>{if(e.clientX<drawer.getBoundingClientRect().left)drawer.close()}

function detail(p) {
  const section=(label,rows)=>`<h3>${label}</h3><dl>${Object.entries(rows).filter(([,v])=>v!=null).map(([k,v])=>
    `<div><dt>${k}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>`
  const pace=p.teamGames ? fmt(p.min*82/p.teamGames,0)+' min projected over 82 team games' : 'Season workbook'
  openPanel(`<div class="bio" style="--color:${teams[p.team].color}">
    ${photo(p,true)}<div>${logo(p.team)} ${teams[p.team].name}</div>
    <h2 id="title">${escape(p.name)}</h2>
    <div>${formatYear(dataset.year)} &nbsp; • &nbsp; Age ${Number(p.age)}</div>
    </div>
    <div class="inside">
    <div class="summary"><span>League rank <b>#${p.rank}</b></span><span>Overall <b>${fmt(p.overall,3)}</b></span><span>Games <b>${p.gp}</b></span><span>Min / game <b>${fmt(p.min/p.gp)}</b></span></div>
    <p class="pace">${fmt(p.min)} minutes played · ${pace}</p>
    ${skills.map(k=>`<div class="skill ${k}"><span>${labels[k]}</span><i><b style="width:${100*(players.length-p.ranks[k])/(players.length-1)}%"></b></i><strong>${fmt(p[k],2)}</strong><small>#${p.ranks[k]}</small></div>`).join('')}
    ${section('Scoring',{
      'Points':p.pts,'Points / game':fmt(p.pts/p.gp),'FG made / att.':p.fg+' / '+p.fga,
      'Field goal %':pct(p.fgPct),'3P made / att.':p.three+' / '+p.tpa,'Three-point %':pct(p.threePct),
      'FT made / att.':p.ft+' / '+p.fta,'Free throw %':pct(p.ftPct),'Free throw rate':fmt(p.fta/p.fga,3),
      'Effective FG %':percent(p.fg+.5*p.three,p.fga),'True shooting %':percent(p.pts,2*(p.fga+.44*p.fta)),
      'Points / 100 poss.':p.pts100,'FGM / 100 poss.':p.fg100,'FGA / 100 poss.':p.fga100})}
    ${section('Rebounding',{'Rebounds':p.reb,'Rebounds / game':fmt(p.reb/p.gp),'Offensive':p.orb,'Defensive':p.drb,
      'Offensive %':pct(p.orbPct),'Defensive %':pct(p.drbPct),'Rebound %':pct(p.rebPct)})}
    ${section('Playmaking',{'Assists':p.ast,'Assists / game':fmt(p.ast/p.gp),'Tracking games':p.pg,'Tracking minutes':p.pm,
      'Tracked assists':p.passingAst,'Secondary assists':p.secondary,'Adjusted assists':p.adj,
      'Adjusted / game':fmt(p.adj/p.pg),'Adjusted / 48 min':fmt(p.adj*48/p.pm),'Turnovers':p.tov})}
    ${section('Defense',{'Steals':p.stl,'Blocks':p.blk,'Steals / game':fmt(p.stl/p.dg),'Blocks / game':fmt(p.blk/p.dg),
      'Steal share':pct(p.stlPct),'Block share':pct(p.blkPct),'Deflections':p.deflections,'Contested shots':p.contests,
      'Defended FGM':p.dfg,'Defended FGA':p.dfga,'Defended FG %':pct(p.dfgPct),'Expected FG %':pct(p.normal),
      'FG % difference':fmt(p.diff)+' pp','Defense minutes':p.dm})}
    </div>`)
}
$('method').onclick=()=>openPanel(`<div class="inside method">
  <div class="kicker">CourtIndex</div><h2 id="title">Methodology</h2>
  <p>Regular-season rankings use four ratings. Each rating is divided by its league sample standard deviation, then multiplied by its weight. The four results add up to the overall score.</p>
  ${skills.map((k,i)=>`<div class="skill ${k}"><span>${labels[k]}</span><i><b style="width:${[47.5,9.6,19.2,23.7][i]}%"></b></i><strong>${[47.5,9.6,19.2,23.7][i]}%</strong></div>`).join('')}
  <h3>Who qualifies?</h3><p>A player needs to be on pace for at least 500 minutes over 82 games. We multiply minutes played by 82 and divide by the games played by the player’s current team. The comparison uses unrounded minutes. Team filters preserve league ranks.</p>
  <h3>How to read the ratings</h3>
  <p>The bars show each player’s league percentile in that skill. Higher is better. Ratings are relative to the qualifying players in that season.</p>
  <p><b>Scoring</b> combines effective field goal and true shooting percentages with points per game and per 100 possessions, adjusting for free throws.</p>
  <p><b>Rebounding</b> blends offensive and defensive rebounds per game with rebound percentages. <b>Playmaking</b> blends adjusted assists per game and per 48 minutes. Both metrics and scoring are scaled to match the mean and spread of their respective per-game stats.</p>
  <p><b>Defense</b> weights steals and blocks at 30%, deflections and contests at 30%, and opponent field goal percentage difference at 40%. A lower opponent shooting difference is better. Before 2016–17, the workbooks used 40% steals and blocks and 60% shooting difference.</p>
  <h3>Data & timing</h3><p>The current season uses NBA Stats. Refreshes are scheduled every 15 minutes during games and every two hours otherwise. Tracking data can arrive later than box scores. The timestamp shows the last successful pull.</p>
  <p>Seasons through 2024–25 and the December 2025 snapshot preserve the original workbook populations and results. The full 2025–26 season uses the NBA feeds.</p>
  <a href="https://github.com/SuperCheese21/nba-rankings/blob/main/scripts/ratings.py">View the formulas on GitHub ↗</a>
  </div>`)
