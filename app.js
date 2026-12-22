let english=localStorage.rustscopeLanguage==='en' ||
  (!localStorage.rustscopeLanguage && typeof navigator!=='undefined' && !navigator.language.startsWith('ru'))
let locale
const tr=(ru,en)=>english?en:ru
const translations={
  "Поиск серверов": "Rust server browser",
  "Серверы": "Servers",
  "Вайпы": "Wipes",
  "Избранное": "Favorites",
  "Источники": "Sources",
  "Загрузка данных": "Loading servers",
  "Фильтры": "Filters",
  "Сбросить": "Reset",
  "Онлайн": "Players",
  "От": "Min",
  "До": "Max",
  "Источник": "Source",
  "Есть свободные места": "Free slots only",
  "Скрыть пустые": "Hide empty servers",
  "Поиск по названию или": "Search by name or",
  "Поиск": "Search",
  "Сортировка": "Sort",
  "Больше игроков": "Most players",
  "Меньше игроков": "Fewest players",
  "Ближайший вайп": "Next wipe",
  "Свободные места": "Free slots",
  "По названию": "Name",
  "Вайп сегодня": "Wipes today",
  "Есть места": "Free slots",
  "С игроками": "With players",
  "Выбранные фильтры": "Selected filters",
  "СЕРВЕР": "SERVER",
  "Сортировать по онлайну": "Sort by player count",
  "ОНЛАЙН": "PLAYERS",
  "СЛЕД. ВАЙП": "NEXT WIPE",
  "Показать ещё": "Show more",
  "Закрыть": "Close"
}
const staticLabels=[]
function remember(node,field){
  const ru=node[field]
  const key=ru.trim().replace(/ ↓$| ↑$| IP$/,'')
  if(translations[key])staticLabels.push([node,field,ru,ru.replace(key,translations[key])])
}
for(const el of document.querySelectorAll('body *,title')){
  for(const node of el.childNodes)if(node.nodeType===3)remember(node,'nodeValue')
  for(const attr of el.attributes)if(['placeholder','aria-label'].includes(attr.name))remember(attr,'value')
}
function translatePage(){
  locale=tr('ru-RU','en-US')
  document.documentElement.lang=tr('ru','en')
  document.title=tr('RustScope — Поиск серверов Rust','RustScope — Rust server browser')
  for(const [node,field,ru,en] of staticLabels)node[field]=tr(ru,en)
  $('#language').textContent=tr('EN','RU')
  $('#language').setAttribute('aria-label',tr('English','Русский'))
  $('h1').innerHTML=tr('Серверы <em>Rust</em>','<em>Rust</em> servers')
}
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const paths={server:'M3 4H21V10H3ZM3 14H21V20H3ZM7 7h1M7 17h1',star:'M12 2l3 6.5 7 .9-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-.9Z',cal:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15h1m4 0h1',layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',search:'M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10M16 16l6 6',filter:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8ZM13 15h4v4h-4Z',copy:'M9 9h12v12H9ZM15 5V3H3v12h2',play:'M6 4l13 8-13 8Z',users:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-5 8-5t8 5v2M18 4q6 4 0 8M20 15q3 1 3 6',ext:'M6 18 19 5M7 5h12v12'}
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="'+(k=='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
all('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',icon(x.dataset.icon)))
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let days,week,defs
function labels(){
 days=[tr('Вс','Sun'),tr('Пн','Mon'),tr('Вт','Tue'),tr('Ср','Wed'),tr('Чт','Thu'),tr('Пт','Fri'),tr('Сб','Sat')],week=[tr('Пн','Mon'),tr('Вт','Tue'),tr('Ср','Wed'),tr('Чт','Thu'),tr('Пт','Fri'),tr('Сб','Sat'),tr('Вс','Sun')]
defs={type:[tr('Тип сервера','Server type'),tr('Все','All'),tr('Классика','Vanilla'),tr('Модифицированные','Modded'),'PvE'],day:[tr('День вайпа','Wipe day'),...week],rate:[tr('Рейты','Gather rate')],team:[tr('Размер команды','Team size'),tr('Все','All'),'Solo','Duo','Trio','Quad']}
}
labels()
const rateOptions=['','x0.5','x1','x1.5','x2','x2.5','x3','x3.5','x4','x4.5','x5','x6','x7','x8','x9','x10+']
let todayOnly=false
let filters={},data=[],sources={},page=0,limit=30,favs=new Set(JSON.parse(localStorage.favs||'[]')),timer
const id=r=>r.addr||r.url,host=i=>new URL(sources[i].link).hostname.replace(/^www\./,''),fmt=n=>n.toLocaleString(locale),dateText=d=>d.toLocaleDateString(locale,{day:'numeric',month:'short'}),mid=()=>new Date(new Date().setHours(0,0,0,0))
function wipe(r){
 let d=r.date?new Date(r.date+'T00:00:00'):null
 if(!d&&r.day){d=mid();d.setDate(d.getDate()+(Number(r.day)-d.getDay()+7)%7)}
 return d&&d>=mid()?d:null
}
function controls(){
 $('#filters').innerHTML=Object.entries(defs).map(([k,[label,...values]])=>{
   if(k==='rate'){
     const current=filters.rate||tr('Все','All')
     return '<div class="rate-picker"><div class="rate-heading"><label for="rate-slider">'+tr('Рейты','Gather rate')+'</label><output id="rate-value" for="rate-slider">'+current+'</output></div>'
       +'<input type="range" id="rate-slider" min="0" max="'+(rateOptions.length-1)+'" step="1" value="'+rateOptions.indexOf(filters.rate||'')+'" aria-valuetext="'+current+'">'
       +'<div class="rate-scale" aria-hidden="true"><span>'+tr('Все','All')+'</span><span>x10+</span></div></div>'
   }
   return '<label>'+label+'</label><div class="chips '+k+'">'+values.map(v=>'<button data-k="'+k+'" class="'+((filters[k]||tr('Все','All'))==v?'active':'')+'">'+v+'</button>').join('')+'</div>'
 }).join('')
 $('#calendar').innerHTML=page==1?'<p>'+tr('Ближайшие вайпы по данным каталогов и недельному расписанию. Даты могут измениться','Wipes are estimated from directories and weekly schedules. Dates may change')+'.</p>':''
}
$('#filters').onclick=e=>{let k=e.target.dataset.k;if(k){let v=e.target.textContent;filters[k]=filters[k]==v||v==tr('Все','All')?'':v;controls();change()}}
$('#filters').addEventListener('input',event=>{
 const slider=event.target
 if(slider.id!=='rate-slider')return
 filters.rate=rateOptions[slider.valueAsNumber]
 const label=filters.rate||tr('Все','All')
 $('#rate-value').textContent=label
 slider.setAttribute('aria-valuetext',label)
 change()
})
$('#filters').addEventListener('wheel',event=>{
 const slider=event.target
 if(slider.id!=='rate-slider'||document.activeElement!==slider||!event.deltaY||event.ctrlKey)return
 event.preventDefault()
 const next=slider.valueAsNumber-Math.sign(event.deltaY)
 if(next<0||next>=rateOptions.length)return
 slider.valueAsNumber=next
 slider.dispatchEvent(new Event('input',{bubbles:true}))
},{passive:false})
function reset(){todayOnly=false;$('#query').value='';filters={};all('input').forEach(x=>{x.value='';x.checked=false});$('#origin').value='';controls();change()}
$('#reset').onclick=reset
all('nav button').forEach((el,i)=>el.onclick=()=>{page=i;all('nav button').forEach(b=>b.classList.toggle('on',b==el));$('#sort').value=i==1?'wipe':'popular';reset()})
function change(){limit=30;render()}
all('input,select').forEach(x=>x.oninput=change)
$('#sort-online').onclick = () => {
 const sort = $('#sort')
 sort.value = sort.value === 'popular' ? 'low' : 'popular'
 change()
}
document.onkeydown=e=>{if(e.key=='/'&&!$('dialog').open&&document.activeElement.tagName!='INPUT'){e.preventDefault();$('#query').focus()}}
function render(){
 let q=$('#query').value.toLowerCase().trim(),f=filters
 let rows=data.filter(r=>(!todayOnly||+r.w==+mid())&&(page!=1||r.w)&&(page!=2||favs.has(id(r)))&&(!q||(r.name+' '+r.addr).toLowerCase().includes(q))&&(!f.type||(f.type=='PvE'?r.pve:r.type==(f.type==tr('Классика','Vanilla')?'van':'mod')))&&(!f.day||r.w&&days[r.w.getDay()]==f.day)&&(!f.rate||(f.rate=='x10+'?+r.rate>=10:'x'+r.rate==f.rate))&&(!f.team||r.team==f.team.toLowerCase())&&r.p>=+$('#min').value&&(!$('#max').value||r.p<=+$('#max').value)&&(!$('#pop').checked||r.p)&&(!$('#free').checked||r.cap>r.p)&&(!$('#origin').value||r.src.includes(+$('#origin').value)))
 $('#today').setAttribute('aria-pressed',String(todayOnly))
 $('#available').setAttribute('aria-pressed',String(!!$('#free').checked))
 $('#active').setAttribute('aria-pressed',String(!!$('#pop').checked))
 $('#clear').hidden=!(todayOnly||q||$('#free').checked||$('#pop').checked||$('#min').value||$('#max').value||$('#origin').value||Object.values(filters).some(Boolean))
 const selected = Object.entries(f).filter(([, value]) => value)
 if ($('#min').value) selected.push(['min', tr('От','Min')+' '+$('#min').value+' '+tr('игроков','players')])
 if ($('#max').value) selected.push(['max', tr('До','Max')+' '+$('#max').value+' '+tr('игроков','players')])
 $('#selection').innerHTML = selected.map(([key,value]) =>
   '<button data-clear="'+key+'" title="'+tr('Убрать фильтр','Remove filter')+'">'+esc(value)+' ×</button>').join('')
 let by=$('#sort').value
 const nextOnlineOrder = by === 'popular' ? tr('Сначала меньше игроков','Fewest players first') : tr('Сначала больше игроков','Most players first')
 $('#sort-online').title = nextOnlineOrder
 $('#sort-online').setAttribute('aria-label', nextOnlineOrder)
 $('#sort-direction').textContent = {popular: '↓', low: '↑'}[by] || '↕'
 const order = {
   popular: (a,b) => b.p-a.p,
   low: (a,b) => a.p-b.p,
   slots: (a,b) => (b.cap-b.p)-(a.cap-a.p),
   name: (a,b) => a.name.localeCompare(b.name, locale),
   wipe: (a,b) => (a.w||9e14)-(b.w||9e14)
 }
 rows.sort((a,b) => order[by](a,b) || b.p-a.p)
 compareFavorites(rows)
 $('#count').textContent=tr('Серверы','Servers')+' · '+rows.length
 $('#list').innerHTML=rows.slice(0,limit).map(r=>{
 let n=esc(r.name),d=r.w,when=d?(+d==+mid()?tr('Сегодня','Today'):days[d.getDay()]+', '+dateText(d)):tr('Нет данных','Unknown')
 let tags=[r.rate&&!(r.type=='van'&&+r.rate>1)?'x'+r.rate:'',r.type=='van'?(+r.rate>1?'Vanilla '+r.rate+'x':tr('Классика','Vanilla')):r.type?tr('Моды','Modded'):'',r.team.toUpperCase(),r.pve?'PvE':''].filter(Boolean)
 let logo=/magic rust/i.test(n)?'M':/rustoria/i.test(n)?'R':n.replace(/^(EU|US|RU) [|] /,'').replace(/[^a-zа-я0-9]/gi,'')[0]?.toUpperCase()||'R'
 return '<section class="grid row" data-i="'+r.i+'"><div class="info"><div class="logo l'+logo.charCodeAt(0)%6+'">'+logo+'</div><div class="text"><button class="name" title="'+n+'">'+n+'</button><div class="tags">'+(sources[r.src[0]].error?'<strong>'+tr('Кэш','Cached')+'</strong>':'')+tags.map(t=>'<span>'+t+'</span>').join('')+'<small>'+host(r.src[0])+'</small></div></div></div><div class="players"><b>'+fmt(r.p)+'</b> / '+fmt(r.cap)+'<progress value="'+Math.min(r.p,r.cap)+'" max="'+(r.cap||1)+'"></progress></div><div class="date '+(d?'known':'')+'">'+when+(d?'<small>'+(r.day?tr('По расписанию','Scheduled'):tr('Прогноз','Estimated'))+'</small>':'')+'</div><div class="actions"><button title="'+tr('Избранное','Favorites')+'" class="fav '+(favs.has(id(r))?'saved':'')+'">'+icon('star')+'</button>'+(r.demo?'<small>'+tr('Демо','Demo')+'</small>':r.addr?'<button class="copy" title="'+tr('Копировать команду','Copy command for')+' F1">'+icon('copy')+'</button><a title="'+tr('Играть через','Play via')+' Steam" href="steam://run/252490//+connect%20'+r.addr+'">'+icon('play')+'</a>':'<a title="'+tr('Открыть источник','Open source listing')+'" target="_blank" rel="noopener" href="'+esc(r.url)+'">'+icon('ext')+'</a>')+'</div></section>'
 }).join('')||'<p class="empty">'+(page==2&&!favs.size?tr('Нажмите звезду рядом с сервером, чтобы добавить его в избранное','Select the star next to a server to save it here')+'.':tr('Нет серверов по этим условиям. Попробуйте сбросить фильтры','No matching servers. Try clearing the filters')+'.')+'</p>'
 $('#more').hidden=rows.length<=limit
}
$('#selection').onclick = event => {
 const key = event.target.dataset.clear
 if (!key) return
 if (key === 'min' || key === 'max') $('#'+key).value = ''
 else delete filters[key]
 controls()
 change()
}
$('#more').onclick=()=>{limit+=100;render()}
function modal(t){$('#content').innerHTML=t;$('dialog').showModal()}
$('#close').onclick=()=>$('dialog').close()
function source(i){if(+i===0)return '<p>'+tr('Демонстрационные данные · без подключения к каталогам','Demo data · offline')+'</p>';let s=sources[i];return '<p class="source"><a href="'+s.link+'" target="_blank" rel="noopener">'+host(i)+'</a> '+s.count+' · '+(s.error?tr('Ошибка','Error')+' · ':'')+(s.time?new Date(s.time*1000).toLocaleString(locale):tr('Нет данных','Unknown'))+'</p>'}
$('#sources').onclick=()=>modal('<h2>'+tr('Источники','Sources')+'</h2><p>'+tr('Первые страницы обновляются каждые','First pages refresh every')+' 5 '+tr('минут. Остальные подгружаются постепенно. Здесь указано число записей до объединения','minutes. Additional pages load gradually. Counts include duplicates across directories')+'.</p>'+Object.keys(sources).map(source).join(''))
$('#list').onclick=async e=>{
 let b=e.target.closest('button');if(!b)return
 let r=data[+b.closest('.row').dataset.i],k=id(r)
 if(b.matches('.fav')){if(favs.has(k))favs.delete(k);else favs.add(k);localStorage.favs=JSON.stringify([...favs]);render()}
 if(b.matches('.copy')){try{await navigator.clipboard.writeText('connect '+r.addr);$('#toast').textContent=tr('Команда скопирована · Вставьте в','Command copied · Paste into')+' F1';$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,2600)}catch{prompt(tr('Команда','Command for')+' F1','connect '+r.addr)}}
 if(b.matches('.name'))modal('<h2>'+esc(r.name)+'</h2><p>'+esc(r.addr)+' · '+r.p+' / '+r.cap+' '+tr('игроков','players')+'</p><p>'+(r.w?tr('Ожидаемый вайп','Expected wipe')+' · '+r.w.toLocaleDateString(locale):tr('Дата вайпа неизвестна','Wipe date unknown'))+'</p><p>'+tr('Онлайн взят из первого источника. Рейты и размер команды определяются по названию и меткам','Player counts come from the first source. Rates and team sizes are inferred from names and tags')+'.</p>'+historyChart(r)+'<p>'+new Date(r.seen*1000).toLocaleString(locale)+'</p>'+r.src.map(source).join(''))
}
async function load(){
 try{
 let res=await fetch('/api')
 if(!res.ok)throw Error()
 const x=await res.json();showData(x)
 }catch{$('#live').textContent=tr('Нет связи с сервером','Server unavailable')}
}
let lastSnapshot
function showData(x){
 lastSnapshot=x;sources=x.sources;data=x.rows.map((r,i)=>({...r,w:wipe(r),i}))
 let old=$('#origin').value;$('#origin').innerHTML='<option value="">'+tr('Все источники','All sources')+'</option>'+Object.keys(sources).map(i=>'<option value="'+i+'">'+host(i)+'</option>').join('');$('#origin').value=old
 let fresh=Object.values(sources).filter(s=>s.time&&!s.error)
 $('#live').textContent=x.demo?tr('Демо · вымышленные серверы','Demo · fictional servers'):fresh.length?tr('Обновлено в','Updated at')+' '+new Date(Math.max(...fresh.map(s=>s.time))*1000).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'}):tr('Ожидаем данные','Waiting for data')
 const metric=(symbol,n,forms)=>{
   const category=new Intl.PluralRules(locale).select(n)
   const label=english?forms.en[category==='one'?0:1]:forms.ru[category==='one'?0:category==='few'?1:2]
   return icon(symbol)+'<b>'+fmt(n)+'</b> '+label
 }
 $('#stats').innerHTML=[
   metric('server',data.length,{en:['server','servers'],ru:['сервер','сервера','серверов']}),
   metric('users',data.reduce((a,r)=>a+r.p,0),{en:['player','players'],ru:['игрок','игрока','игроков']}),
   metric('cal',data.filter(r=>+r.w==+mid()).length,{en:['wipe today','wipes today'],ru:['вайп сегодня','вайпа сегодня','вайпов сегодня']})
 ].join(' ')
 render()

}

function toggleFilters(){
 const expanded=$('aside').classList.toggle('expanded')
 $('#filterToggle').setAttribute('aria-expanded',String(expanded))
}
$('.bar').onclick=e=>{if(!e.target.closest('#reset'))toggleFilters()}
$('#filterToggle').onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleFilters()}
}

$('#today').onclick=()=>{todayOnly=!todayOnly;change()}
for(const [button,input] of [['available','free'],['active','pop']]){
  $('#'+button).onclick=()=>{const el=$('#'+input);el.checked=!el.checked;change()}
}
$('#clear').onclick=reset
$('#language').onclick=()=>{
  const old=defs
  english=!english
  localStorage.rustscopeLanguage=english?'en':'ru'
  labels()
  for(const key of ['day','type','team']){
    if(filters[key]) filters[key]=defs[key][old[key].indexOf(filters[key])]
  }
  translatePage()
  controls()
  if(lastSnapshot)showData(lastSnapshot)
}
translatePage()
controls()
load()
setInterval(load, 30000)

function historyChart(row) {
  const samples = row.history || []
  if (!samples.length) return ''
  const peak = Math.max(...samples.map(pair => pair[1]))
  const bars = samples.map(([ts, count], i) => {
    const time = new Date(ts*1000).toLocaleTimeString(locale)
    const h = Math.max(1, count * 58 / Math.max(1, peak))
    return '<rect fill="#ff603c" x="'+(i*25+2)+'" y="'+(62-h)+'" rx="2" width="21" height="'+h+'"><title>'+time+' · '+count+'</title></rect>'
  })
  return '<p>'+tr('Онлайн за час · замеров','Last hour · samples')+' '+samples.length+' · '+tr('пик','peak')+' '+peak+'</p><svg role="img" aria-label="'+tr('Последние замеры онлайна','Recent player counts')+'" width="100%" viewBox="0 0 300 66">'+bars.join('')+'</svg>'
}

function compareFavorites(rows) {
  const box = $('#compare')
  box.hidden = page !== 2 || rows.length < 2
  if (box.hidden) return
  const list = rows.slice(0, 6)
  $('#compare summary').textContent = tr('Сравнить серверы','Compare servers')+' · '+list.length+' '+tr('из','of')+' '+rows.length
  const metrics = [
    [tr('Онлайн','Players'), r => r.p+' / '+r.cap],
    [tr('Свободно','Free slots'), r => r.cap ? Math.max(0, r.cap-r.p) : '—'],
    [tr('Рейты','Gather rate'), r => r.rate ? '×'+r.rate : '—'],
    [tr('Команда','Team size'), r => r.team || '—'],
    [tr('Ближайший вайп','Next wipe'), r => r.w ? dateText(r.w) : '—'],
    [tr('Замер','Last seen'), r => new Date(r.seen*1000).toLocaleString(locale)]
  ]
  $('#compare div').innerHTML = '<table><thead><tr><th>'+tr('Сервер','Server')+'</th>'+
    list.map(r=>'<th scope="col">'+esc(r.name)+'</th>').join('')+'</tr></thead><tbody>'+
    metrics.map(([label, read])=>'<tr><th scope="row">'+label+'</th>'+
      list.map(r=>'<td>'+esc(read(r))+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
