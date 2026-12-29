const $=id=>document.getElementById(id),root=$('root'),modal=$('modal')
let s,m,page=/^#[0-7]$/.test(location.hash)||ME.role==='Manager'?'Zones':'My tasks',z=/^#[0-7]$/.test(location.hash)?+location.hash.slice(1):null,date='',timer
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(t,a,c='')=>`<button type=button class="${c}" data-a="${a}">${t}</button>`
const clock=t=>new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})
const tag=(t,c='')=>`<span class="tag ${c}">${t}</span>`
function error(t){let x=modal.open&&$('warn')?$('warn'):$('msg');x.textContent=t;clearTimeout(timer);timer=setTimeout(()=>x.textContent='',5500)}
async function refresh(){
 const r=await api('/state?day='+date);if(!r)return
 s=r;date=s.day;m=s.user.role==='Manager'
 s.zones.push('Daily hygiene · EN / DE');s.tasks.push(s.checks.map(x=>x.join(' / ')))
 $('who').innerHTML='<button type=button id=net data-a=netinfo></button>'+(m?'<select id=site aria-label=Branch>'+Object.entries(SITES).map(([k,v])=>`<option value=${k} ${k===currentSite()?'selected':''}>${v[0]}</option>`).join('')+'</select>':'')+'<details id=me><summary><span translate=no>'+esc(s.user.name)+'</span></summary><div><small><span>'+s.user.role+'</span> · <span>'+SITES[currentSite()][0]+'</span></small>'+langPicker()+btn('Change password','mypass')+btn('Sign out','logout','pink')+'</div></details>';onNetChange()
 const tabs=['My tasks','Zones','Daily checks','Forms','Issues','Training','Records',...(m?['QR codes','Setup','Team & tasks']:[])]
 root.innerHTML='<nav>'+tabs.map(t=>btn(t+(t==='Issues'?' · '+s.issues.length:''),'tab:'+t,page===t?'on':'')).join('')+'</nav><div class="row bar"><small>'+esc(siteName().toUpperCase())+'</small><span class=push></span>'+( ['Zones','Records','Daily checks','Forms'].includes(page)?`<input aria-label="Work date" type=date id=date max="${s.today}" value="${date}">`+btn('Today','today'):'')+'</div><section id=body></section>'
 requestAnimationFrame(()=>{const strip=root.querySelector('nav'),on=strip?.querySelector('.on');if(on)strip.scrollLeft=on.offsetLeft-(strip.clientWidth-on.offsetWidth)/2})
 const body=$('body')
 if(page==='Zones'&&z===null)dashboard(body)
 else if(page==='Zones'||page==='Daily checks')zone(body)
 else if(page==='Forms')await formsPage(body)
 else if(page==='My tasks')await myTasks(body)
 else if(page==='Team & tasks'&&m)await teamPage(body)
 else if(page==='Setup'&&m)setupPage(body)
 else if(page==='Training')training(body)
 else if(page==='Issues')body.innerHTML='<h1>Open issues</h1><p>Across all dates · notify the shift lead directly.</p>'+(s.issues.map(e=>line(e,m&&!e.pending?btn('Record recheck','resolve:'+e.id):'')).join('')||'No unresolved issues.')
 else if(page==='Records')body.innerHTML='<h1>Shift records</h1>'+btn('Print / PDF','print')+(s.events.slice().reverse().map(e=>line(e,e.hasPhoto?btn('Evidence','photo:'+e.id):'')).join('')||'<p>No entries for this day.</p>')
 else qrPage(body)
}
function label(k){let [a,b]=k.split('.');return s.zones[a]+' · '+s.tasks[a][b].replace(/^\*/,'')}
function line(e,extra){let t=['Done','Issue'].includes(e.action)?label(e.k):e.action==='Verified'?s.zones[e.k]:e.action==='Plan'?s.lessons.find(l=>l[0]==e.k)[2]:e.action==='Resolved'?'Issue #'+e.k:e.k
return `<div class="row line"><div><small>${e.pending?tag('Not sent yet','warnTag'):'#'+e.id} · ${clock(e.stamp)} · ${esc(e.actor)}</small><br><b><span>${e.action}</span> · <span>${esc(t)}</span></b><pre>${esc(e.note)}</pre></div>${extra}</div>`}
const done=k=>s.events.find(e=>e.action==='Done'&&e.k===k),signed=i=>s.events.find(e=>e.action==='Verified'&&e.k==i),issue=k=>s.issues.find(e=>e.k===k&&(date===s.today||date===e.day))
function dashboard(el){
 let total=0,ccp=0,v=0
 const cards=s.tasks.slice(0,8).map((tasks,i)=>{
 let count=0,blocked=false
 tasks.forEach((t,j)=>{const k=i+'.'+j;if(issue(k))blocked=true;else if(done(k)){count++;total++;if(t.startsWith('*'))ccp++}})
 if(signed(i))v++
 return btn(`<div class=row><small>${i<5?'KITCHEN · BY 16:00':'DISHWASHERS · NEXT MORNING'}</small></div><h3>${s.zones[i]}</h3><progress max=${tasks.length} value=${count}></progress><div class=row>${count} / ${tasks.length} tasks <span class=push></span>${signed(i)?tag('Verified','good'):blocked?tag('Issue','bad'):tag(count===tasks.length?'Ready to verify':'Open')}</div>`,'zone:'+i,'card')
 }).join('')
 el.innerHTML=`<h1>Cleaning & disinfection</h1><p>Choose your area. Record only the work you completed yourself.</p><div class="row promote"><b>Cleaning shorts · about ${duration()} each</b>${btn('Browse 180 shorts','browse','push')}</div><div class=hero><div class=row>${[[total+'/81','Tasks complete'],[ccp+'/10','CCP-linked'],[v+'/8','Zones verified']].map(([n,t])=>'<div><b>'+n+'</b><br>'+t+'</div>').join('')}</div></div><div class=grid>${cards}</div>`
}
function zone(el){
 const tasks=s.tasks[z],ready=tasks.every((_,j)=>done(z+'.'+j)&&!issue(z+'.'+j)),seal=signed(z)
 el.innerHTML=(z===8?'':btn('All zones','tab:Zones'))+'<h1>'+s.zones[z]+'</h1><p>'+(z===8?'Opening & kitchen, dispatch & closing. Log temperatures separately.':z<5?'Manager walk-through by 16:00.':'Manager walk-through the following morning.')+' Follow the approved site plan.</p>'+(seal?tag('Verified · '+esc(seal.actor)+' · '+clock(seal.stamp),'good'):m&&ready?btn('Verify after walk-through','verify','primary'):'')+tasks.map((t,j)=>{
 const k=z+'.'+j,e=done(k),f=issue(k)
 return `<div class="line row"><div>${t.startsWith('*')?tag('CCP','bad'):''} <b>${esc(t.replace(/^\*/,''))}</b><br>${e?tag(esc(e.actor)+' · '+clock(e.stamp),'good'):''}${f?tag(f.pending?'Issue, not sent yet':'Issue #'+f.id,'bad'):''}</div>${btn('▶ '+duration(),'watch:'+s.links[z][j],'watch')}${!seal&&!f&&date===s.today?btn('Issue','issue:'+k)+(!e?btn('Done','done:'+k,'primary'):''):''}</div>`
 }).join('')
}
let rate=1.25
function duration(shift=false){return Math.round((shift?12:18)/rate)+'s'}
function speedUI(){
 return [1,1.25,1.5].map(x=>btn(x+'×','rate:'+x,x===rate?'on':'')).join('')
}
let query='',area='',walk=false,seen=new Set(),queue=[],current=null
function training(el){
 el.innerHTML=`<div class="row heading"><h1>Training shorts</h1><a class=push href="field-guide.pdf" target=_blank rel=noopener>Field guide PDF</a></div>
 <p>One item per clip. Each video stops for your check. Simulated examples • follow your approved site plan.</p>
 <div class=row>${btn('180 items · '+duration(),'items',walk?'':'on')}${btn('Shift walkthrough · '+duration(true),'walk',walk?'on':'')}</div>
 <div class="row filters"><input type=search aria-label="Find a clip" id=search placeholder="Search in English or German" value="${esc(query)}"><select id=area aria-label="Filter by area"><option value="">All areas</option>${[...new Set((walk?s.shift:s.lessons).map(l=>l[1]))].map(t=>'<option value="'+esc(t)+'" '+(area===t?'selected':'')+'>'+esc(t)+'</option>').join('')}</select>${btn('Clear filters','clear')}</div>
 <div id=total aria-live=polite></div><div class=shorts id=list></div>`
 $('search').oninput=$('area').onchange=()=>{query=$('search').value;area=$('area').value;filterClips()}
 filterClips()
}
function filterClips(){
 const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-/]/g,' ')
 const items=(walk?s.shift:s.lessons).filter(([id,a,t])=>(!area||a===area)&&norm(query.trim()).split(/\s+/).every(w=>norm([id,a,t].join(' ')).includes(w)))
 queue=items.map(x=>walk?'w'+x[0]:String(x[0]))
 $('total').textContent=items.length+(items.length===1?' clip · ':' clips · ')+queue.filter(id=>seen.has(id)).length+' played to the end this session'
 $('list').innerHTML=items.map(([id,a,t],i)=>{
 const title=walk?a:t
 return btn(`<div class=shot>${walk?'<span>SHIFT · '+t+'</span>':'<img loading=lazy alt="" src="thumb/'+id+'.jpg">'}<span class=duration>▶ ${duration(walk)}</span></div><div class=info><small>${walk?'Part '+t:esc(a)}${seen.has(queue[i])?' · ✓ Played':''}</small><b>${esc(title.split(' / ')[0])}</b><span>${esc(title.split(' / ')[1]||'')}</span></div>`,'short:'+queue[i],'clip')
 }).join('')||'<p>No matching clips. Try clearing filters.</p>'
}
function playClip(key,fromTask=false,hold=false){
 const shift=key.startsWith('w'),id=+(shift?key.slice(1):key),item=shift?s.shift.find(x=>x[0]===id):s.lessons[id-1]
 const [,a,t,check]=item,clip=shift?id:id+70,title=shift?a+' · Part '+t:t
 const plan=s.plans.findLast(e=>e.k==key)
 current=key
 if(fromTask)queue=[key]
 const i=queue.indexOf(key)
 modal.className='viewer'
 modal.innerHTML=`<div class=row><small>${shift?'Shift walkthrough':esc(a)} · <span id=length>${duration(shift)} at ${rate}×</span></small>${btn('Close','close','push')}</div><h2>${esc(title)}</h2>
 <video id=film controls playsinline preload=auto data-clip="${clip}"></video>
 <div class="row playerbar"><span id=speeds aria-label="Playback speed">${speedUI()}</span>${btn('Replay','replay')}${i>0?btn('Previous','short:'+queue[i-1]):''}${i<queue.length-1?btn('Next clip','short:'+queue[i+1],'primary'):''}<span id=played aria-live=polite></span></div>
 ${shift?'':'<div class=check><small>CHECK AFTER CLEANING</small><p>'+esc(check)+'</p></div>'}
 <div id=warn role=alert></div>
 ${plan?'<pre>Site instructions · '+esc(plan.note)+'</pre>':''}
 <div class=row>${fromTask?btn('Back to checklist','close','primary'):''}${!shift&&m?btn('Edit site procedure','plan:'+key):''}</div>
 <p class=muted>Training example only. Follow the site plan. Watching never marks a task complete.</p>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 const v=$('film')
 v.defaultPlaybackRate=rate;v.playbackRate=rate;v.preservesPitch=true
 v.onratechange=()=>{if(v!==$('film')||!v.playbackRate)return;rate=v.playbackRate;$('speeds').innerHTML=speedUI();$('length').textContent=duration(shift)+' at '+rate+'×'}
 v.onended=()=>{seen.add(key);$('played').textContent='Clip finished';if(page==='Training')filterClips()}
 v.onerror=()=>{if(v===$('film'))error('Video unavailable. Try replaying the clip.')}
 $('played').textContent='Loading video…'
 videoURL(clip).then(src=>{
  if($('film')!==v||!modal.open)return
  v.src=src;v.defaultPlaybackRate=rate;v.playbackRate=rate;$('played').textContent=''
  if(!hold)v.play().catch(()=>{if($('film')===v)$('played').textContent='Press play to start'})
 }).catch(()=>{if($('film')===v){$('played').textContent='';error('Video could not load. Check the connection and open the clip again.')}})
}
modal.addEventListener('close',()=>{if(modal.open)return;if(modal.querySelector('video')){if(page==='Training'){let scroll=window.scrollY;training($('body'));window.scrollTo(0,scroll)}else document.querySelectorAll('.watch').forEach(b=>b.textContent='▶ '+duration())}modal.querySelector('video')?.pause();modal.className='';modal.replaceChildren();if(stale)onRemoteChange()})
let stale=false
// Another device saved something: redraw unless someone is typing, filming or watching
window.onRemoteChange=()=>{
 if(modal.open){stale=true;return}
 stale=false
 if(page!=='Training')refresh().catch(e=>error(e.message))
}
function form(title,action,k,fields){
 modal.innerHTML=`<form id=entry><h2>${esc(title)}</h2><input type=hidden name=action value="${action}"><input type=hidden name=k value="${k}">${fields}<p id=warn style="color:#96364c"></p><div class=row>${btn('Cancel','close')}<button class=primary>Save</button></div></form>`;modal.showModal()
}
async function run(a){
 const [act,k]=a.split(':')
 if(act==='logout')return logout()
 if(act==='netinfo')return netDialog()
 if(act==='netretry'){await net.retry();return netDialog()}
 if(act==='pad')return pad(k)
 if(SETUP_ACTS.includes(act))return setupAct(act,a.slice(act.length+1))
 if(TEAM_ACTS.includes(act))return teamAct(act,k)
 if(['form','fnew','fedit','fdev','fsign','fperiod','fpick','fnow','fround','fpdf','fpdfone'].includes(act))return formAct(act,act==='fpick'?a.slice(6):k)
 if(act==='browse'){query=area='';walk=false;return run('tab:Training')}
 if(act==='tab'){window.scrollTo(0,0);page=k;if(['My tasks','Team & tasks'].includes(k))date='';formId=null;z=k==='Daily checks'?8:null;history.replaceState(null,'',location.pathname)}
 if(act==='zone'){window.scrollTo(0,0);z=+k;history.replaceState(null,'',location.pathname+'#'+k)}
 if(act==='today')date='';if(act==='print'){await Promise.all(Array.from(document.images).map(im=>im.decode().catch(()=>{})));return window.print()}
 if(act==='close')return modal.close()
 if(act==='short'||act==='watch')return playClip(k,act==='watch')
 if(act==='rate'){rate=+k;$('film').playbackRate=rate;$('film').onratechange();return}
 if(act==='replay'){const v=$('film');if(v.error)v.load();v.currentTime=0;$('played').textContent='';return v.play().catch(()=>{})}
 if(['items','walk','clear'].includes(act)){if(act!=='clear')walk=act==='walk';query=area='';return training($('body'))}
 if(act==='photo'){let p=await api('/photo?id='+k);modal.innerHTML=['beforePic','afterPic'].map((key,j)=>p[key]?'<b>'+(j?'After':'Before')+'</b><img src="'+p[key]+'">':'').join('')||'<p>No photos attached.</p>';modal.innerHTML+=btn('Close','close');return modal.showModal()}
 if(act==='verify')return form('Verify '+s.zones[z]+'?','Verified',z,'I inspected this zone in person for '+date+'.')
 if(act==='plan'){$('film').pause();modal.className='';return form('Approved site instructions','Plan',k,'<label>Product, dilution, contact time, PPE, cloth or paper, method and document reference<textarea name=note required rows=8>'+esc(s.plans.findLast(e=>e.k===k)?.note||'')+'</textarea></label>')}
 if(act==='resolve')return form('Issue #'+k+' · recheck','Resolved',k,'<label>Owner, corrective action and verified result<textarea name=note required></textarea></label>')
 if(['issue','done'].includes(act))return form(label(k),act==='done'?'Done':'Issue',k,`<label>${act==='done'?'I completed this task · optional note':'Notify the lead and describe the problem'}<textarea name=note ${act==='issue'?'required':''}></textarea></label><label>Before photo<input type=file accept="image/*" name=beforePic></label><label>After photo<input type=file accept="image/*" name=afterPic></label>`)
 await refresh()
}
async function photo(f){
 if(!f?.size)return ''
 const im=await createImageBitmap(f),ratio=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas')
 c.width=im.width*ratio;c.height=im.height*ratio;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();return c.toDataURL('image/jpeg',.78)
}
document.onclick=e=>{let b=e.target.closest('[data-a]');if(b)run(b.dataset.a).catch(e=>error(e.message))}
document.onchange=e=>{if(e.target.id==='site')return setSite(e.target.value);if(e.target.classList.contains('lang'))return setLang(e.target.value);if(e.target.id==='date'){date=e.target.value;refresh().catch(e=>error(e.message))}}
document.onsubmit=async e=>{
 e.preventDefault();const f=e.target,b=Object.fromEntries(new FormData(f)),submit=e.submitter
 if(submit)submit.disabled=true
 try{
 if(TEAM_FORMS.includes(f.id))return await teamSubmit(f.id,b)
 if(f.id==='setupadd')return await setupSubmit(f,b)
 if(f.id==='rform')return await saveRound()
 if(f.id==='hform')return await saveForm(submit?.value==='more')
 {
 if(b.note!==undefined)b.note=b.note.trim();if(['Plan','Issue','Resolved'].includes(b.action)&&!b.note)throw Error('Please enter details.')
 if('beforePic' in b){b.beforePic=await photo(b.beforePic);b.afterPic=await photo(b.afterPic)}
 await api('/event?day='+date,{...b,day:date});if(b.action!=='Plan')modal.close()
 }
 const focusKey=b.action==='Plan'?current:null
 await refresh()
 if(focusKey){playClip(focusKey,page!=='Training',true)}
 }catch(e){error(e.message)}finally{if(submit)submit.disabled=false}
}
refresh().then(scan).catch(e=>error(e.message))
window.addEventListener('hashchange',()=>scan().catch(e=>error(e.message)))

// The account menu closes when you tap anywhere else
document.addEventListener('click',e=>{const x=$('me');if(x?.open&&(!x.contains(e.target)||e.target.closest('button')))x.open=false})
