const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const paths={server:'M3 4H21V10H3ZM3 14H21V20H3ZM7 7h1M7 17h1',star:'M12 2l3 6.5 7 .9-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-.9Z',cal:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15h1m4 0h1',layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',search:'M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10M16 16l6 6',filter:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8ZM13 15h4v4h-4Z',copy:'M9 9h12v12H9ZM15 5V3H3v12h2',play:'M6 4l13 8-13 8Z',users:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-5 8-5t8 5v2M18 4q6 4 0 8M20 15q3 1 3 6',ext:'M6 18 19 5M7 5h12v12'}
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="'+(k=='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
all('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',icon(x.dataset.icon)))
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const days=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],week=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const defs={type:['Тип сервера','Все','Классика','Модифицированные','PvE'],day:['День вайпа',...week],rate:['Рейты'],team:['Размер команды','Все','Solo','Duo','Trio','Quad']}
const rateOptions=['','x0.5','x1','x1.5','x2','x2.5','x3','x3.5','x4','x4.5','x5','x6','x7','x8','x9','x10+']
let filters={},data=[],sources={},page=0,limit=30,favs=new Set(JSON.parse(localStorage.favs||'[]')),timer
const id=r=>r.addr||r.url,host=i=>new URL(sources[i].link).hostname.replace(/^www\./,''),fmt=n=>n.toLocaleString('ru-RU'),dateText=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}),mid=()=>new Date(new Date().setHours(0,0,0,0))
function wipe(r){
 let d=r.date?new Date(r.date+'T00:00:00'):null
 if(!d&&r.day){d=mid();d.setDate(d.getDate()+(Number(r.day)-d.getDay()+7)%7)}
 return d&&d>=mid()?d:null
}
function controls(){
 $('#filters').innerHTML=Object.entries(defs).map(([k,[label,...values]])=>{
   if(k==='rate'){
     const current=filters.rate||'Все'
     return '<div class="rate-picker"><div class="rate-heading"><label for="rate-slider">Рейты</label><output id="rate-value" for="rate-slider">'+current+'</output></div>'
       +'<input type="range" id="rate-slider" min="0" max="'+(rateOptions.length-1)+'" step="1" value="'+rateOptions.indexOf(filters.rate||'')+'" aria-valuetext="'+current+'">'
       +'<div class="rate-scale" aria-hidden="true"><span>Все</span><span>x10+</span></div></div>'
   }
   return '<label>'+label+'</label><div class="chips '+k+'">'+values.map(v=>'<button data-k="'+k+'" class="'+((filters[k]||'Все')==v?'active':'')+'">'+v+'</button>').join('')+'</div>'
 }).join('')
 $('#calendar').innerHTML=page==1?'<p>Ближайшие вайпы по данным каталогов и недельному расписанию. Даты могут измениться.</p>':''
}
$('#filters').onclick=e=>{let k=e.target.dataset.k;if(k){let v=e.target.textContent;filters[k]=filters[k]==v||v=='Все'?'':v;controls();change()}}
$('#filters').addEventListener('input',event=>{
 const slider=event.target
 if(slider.id!=='rate-slider')return
 filters.rate=rateOptions[slider.valueAsNumber]
 const label=filters.rate||'Все'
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
function reset(){filters={};all('input').forEach(x=>{x.value='';x.checked=false});$('#origin').value='';controls();change()}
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
 let rows=data.filter(r=>(page!=1||r.w)&&(page!=2||favs.has(id(r)))&&(!q||(r.name+' '+r.addr).toLowerCase().includes(q))&&(!f.type||(f.type=='PvE'?r.pve:r.type==(f.type=='Классика'?'van':'mod')))&&(!f.day||r.w&&days[r.w.getDay()]==f.day)&&(!f.rate||(f.rate=='x10+'?+r.rate>=10:'x'+r.rate==f.rate))&&(!f.team||r.team==f.team.toLowerCase())&&r.p>=+$('#min').value&&(!$('#max').value||r.p<=+$('#max').value)&&(!$('#pop').checked||r.p)&&(!$('#free').checked||r.cap>r.p)&&(!$('#origin').value||r.src.includes(+$('#origin').value)))
 const selected = Object.entries(f).filter(([, value]) => value)
 if ($('#min').value) selected.push(['min', 'От '+$('#min').value+' игроков'])
 if ($('#max').value) selected.push(['max', 'До '+$('#max').value+' игроков'])
 $('#selection').innerHTML = selected.map(([key,value]) =>
   '<button data-clear="'+key+'" title="Убрать фильтр">'+esc(value)+' ×</button>').join('')
 let by=$('#sort').value
 const nextOnlineOrder = by === 'popular' ? 'Сначала меньше игроков' : 'Сначала больше игроков'
 $('#sort-online').title = nextOnlineOrder
 $('#sort-online').setAttribute('aria-label', nextOnlineOrder)
 $('#sort-direction').textContent = {popular: '↓', low: '↑'}[by] || '↕'
 const order = {
   popular: (a,b) => b.p-a.p,
   low: (a,b) => a.p-b.p,
   slots: (a,b) => (b.cap-b.p)-(a.cap-a.p),
   name: (a,b) => a.name.localeCompare(b.name, 'ru'),
   wipe: (a,b) => (a.w||9e14)-(b.w||9e14)
 }
 rows.sort((a,b) => order[by](a,b) || b.p-a.p)
 compareFavorites(rows)
 $('#count').textContent='Серверы · '+rows.length
 $('#list').innerHTML=rows.slice(0,limit).map(r=>{
 let n=esc(r.name),d=r.w,when=d?(+d==+mid()?'Сегодня':days[d.getDay()]+', '+dateText(d)):'Нет данных'
 let tags=[r.rate&&!(r.type=='van'&&+r.rate>1)?'x'+r.rate:'',r.type=='van'?(+r.rate>1?'Vanilla '+r.rate+'x':'Классика'):r.type?'Моды':'',r.team.toUpperCase(),r.pve?'PvE':''].filter(Boolean)
 let logo=/magic rust/i.test(n)?'M':/rustoria/i.test(n)?'R':n.replace(/^(EU|US|RU) [|] /,'').replace(/[^a-zа-я0-9]/gi,'')[0]?.toUpperCase()||'R'
 return '<section class="grid row" data-i="'+r.i+'"><div class="info"><div class="logo l'+logo.charCodeAt(0)%6+'">'+logo+'</div><div class="text"><button class="name" title="'+n+'">'+n+'</button><div class="tags">'+(sources[r.src[0]].error?'<strong>Кэш</strong>':'')+tags.map(t=>'<span>'+t+'</span>').join('')+'<small>'+host(r.src[0])+'</small></div></div></div><div class="players"><b>'+fmt(r.p)+'</b> / '+fmt(r.cap)+'<progress value="'+Math.min(r.p,r.cap)+'" max="'+(r.cap||1)+'"></progress></div><div class="date '+(d?'known':'')+'">'+when+(d?'<small>'+(r.day?'По расписанию':'Прогноз')+'</small>':'')+'</div><div class="actions"><button title="Избранное" class="fav '+(favs.has(id(r))?'saved':'')+'">'+icon('star')+'</button>'+(r.demo?'<small>Демо</small>':r.addr?'<button class="copy" title="Копировать команду F1">'+icon('copy')+'</button><a title="Играть через Steam" href="steam://run/252490//+connect%20'+r.addr+'">'+icon('play')+'</a>':'<a title="Открыть источник" target="_blank" rel="noopener" href="'+esc(r.url)+'">'+icon('ext')+'</a>')+'</div></section>'
 }).join('')||'<p class="empty">'+(page==2&&!favs.size?'Нажмите звезду рядом с сервером, чтобы добавить его в избранное.':'Нет серверов по этим условиям. Попробуйте сбросить фильтры.')+'</p>'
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
function source(i){if(+i===0)return '<p>Демонстрационные данные · без подключения к каталогам</p>';let s=sources[i];return '<p class="source"><a href="'+s.link+'" target="_blank" rel="noopener">'+host(i)+'</a> '+s.count+' · '+(s.error?'Ошибка · ':'')+(s.time?new Date(s.time*1000).toLocaleString('ru-RU'):'Нет данных')+'</p>'}
$('#sources').onclick=()=>modal('<h2>Источники</h2><p>Первые страницы обновляются каждые 5 минут. Остальные подгружаются постепенно. Здесь указано число записей до объединения.</p>'+Object.keys(sources).map(source).join(''))
$('#list').onclick=async e=>{
 let b=e.target.closest('button');if(!b)return
 let r=data[+b.closest('.row').dataset.i],k=id(r)
 if(b.matches('.fav')){if(favs.has(k))favs.delete(k);else favs.add(k);localStorage.favs=JSON.stringify([...favs]);render()}
 if(b.matches('.copy')){try{await navigator.clipboard.writeText('connect '+r.addr);$('#toast').textContent='Команда скопирована · Вставьте в F1';$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,2600)}catch{prompt('Команда F1','connect '+r.addr)}}
 if(b.matches('.name'))modal('<h2>'+esc(r.name)+'</h2><p>'+esc(r.addr)+' · '+r.p+' / '+r.cap+' игроков</p><p>'+(r.w?'Ожидаемый вайп · '+r.w.toLocaleDateString('ru-RU'):'Дата вайпа неизвестна')+'</p><p>Онлайн взят из первого источника. Рейты и размер команды определяются по названию и меткам.</p>'+historyChart(r)+'<p>'+new Date(r.seen*1000).toLocaleString('ru-RU')+'</p>'+r.src.map(source).join(''))
}
async function load(){
 try{
 let res=await fetch('/api')
 if(!res.ok)throw Error()
 let x=await res.json();sources=x.sources;data=x.rows.map((r,i)=>({...r,w:wipe(r),i}))
 let old=$('#origin').value;$('#origin').innerHTML='<option value="">Все источники</option>'+Object.keys(sources).map(i=>'<option value="'+i+'">'+host(i)+'</option>').join('');$('#origin').value=old
 let fresh=Object.values(sources).filter(s=>s.time&&!s.error)
 $('#live').textContent=x.demo?'Демо · вымышленные серверы':fresh.length?'Обновлено в '+new Date(Math.max(...fresh.map(s=>s.time))*1000).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'Ожидаем данные'
 $('#stats').innerHTML=icon('server')+'<b>'+data.length+'</b> серверов '+icon('users')+'<b>'+fmt(data.reduce((a,r)=>a+r.p,0))+'</b> игроков '+icon('cal')+'<b>'+data.filter(r=>+r.w==+mid()).length+'</b> вайпов сегодня'
 render()
 }catch{$('#live').textContent='Нет связи с сервером'}
}

document.querySelector('.bar').onclick=e=>{if(!e.target.closest('button'))document.querySelector('aside').classList.toggle('expanded')}

controls()
load()
setInterval(load, 30000)

function historyChart(row) {
  const samples = row.history || []
  if (!samples.length) return ''
  const peak = Math.max(...samples.map(pair => pair[1]))
  const bars = samples.map(([ts, count], i) => {
    const time = new Date(ts*1000).toLocaleTimeString('ru-RU')
    const h = Math.max(1, count * 58 / Math.max(1, peak))
    return '<rect fill="#ff603c" x="'+(i*25+2)+'" y="'+(62-h)+'" rx="2" width="21" height="'+h+'"><title>'+time+' · '+count+'</title></rect>'
  })
  return '<p>Онлайн за час · замеров '+samples.length+' · пик '+peak+'</p><svg role="img" aria-label="Последние замеры онлайна" width="100%" viewBox="0 0 300 66">'+bars.join('')+'</svg>'
}

function compareFavorites(rows) {
  const box = $('#compare')
  box.hidden = page !== 2 || rows.length < 2
  if (box.hidden) return
  const list = rows.slice(0, 6)
  $('#compare summary').textContent = 'Сравнить серверы · '+list.length+' из '+rows.length
  const metrics = [
    ['Онлайн', r => r.p+' / '+r.cap],
    ['Свободно', r => r.cap ? Math.max(0, r.cap-r.p) : '—'],
    ['Рейты', r => r.rate ? '×'+r.rate : '—'],
    ['Команда', r => r.team || '—'],
    ['Ближайший вайп', r => r.w ? dateText(r.w) : '—'],
    ['Замер', r => new Date(r.seen*1000).toLocaleString('ru-RU')]
  ]
  $('#compare div').innerHTML = '<table><thead><tr><th>Сервер</th>'+
    list.map(r=>'<th scope="col">'+esc(r.name)+'</th>').join('')+'</tr></thead><tbody>'+
    metrics.map(([label, read])=>'<tr><th scope="row">'+label+'</th>'+
      list.map(r=>'<td>'+esc(read(r))+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
