/* Setup lists (managers), QR codes, scanning, fridge round, number pad, connection status */
const KINDS={
 units:['Fridges, freezers and dry store','One per line, for example F1'],
 probes:['Thermometers (probes)','One per line, for example P01'],
 equipment:['Ovens and blast chillers','One per line'],
 suppliers:['Suppliers','One per line'],
 dishes:['Dishes','One per line. Tap the star to show this week\'s dishes first.']}
const SETUP_ACTS=['sdel','stop'],TOUCH=matchMedia('(pointer:coarse)').matches
function setupPage(el){
 el.innerHTML=`<h1>Setup</h1><p>These lists become buttons in the forms, so nobody has to type. They belong to this branch only.</p>`+Object.entries(KINDS).map(([k,[t,h]])=>{
  const all=setupList(k)
  return `<h2><span>${t}</span> · ${all.length}</h2>${all.map(x=>`<div class="row line slim"><div><b>${esc(x.n)}</b>${k==='units'?' <span class=muted>'+esc(x.t)+'</span>':''}</div><span>${k==='dishes'?btn(x.top?'★':'☆','stop:'+x.id,x.top?'on':''):''} ${btn('Remove','sdel:'+k+'/'+x.id)}</span></div>`).join('')}
  <form id=setupadd data-kind=${k} class=row><input type=hidden name=kind value=${k}>${k==='units'?`<select name=type aria-label="Unit type" style="flex:1">${Object.entries(UNIT).map(([u,l])=>`<option value="${u}">${u}</option>`).join('')}</select>`:''}<textarea name=lines rows=2 required aria-label="Names" placeholder="${esc(h)}" style="flex:2;margin:0"></textarea><button class=primary>Add</button></form>`
 }).join('')+`<p>Fridges and thermometers get their own code on the QR codes page.</p>`+pdfSetup()
}
async function setupSubmit(f,b){
 const have=new Set(setupList(b.kind).map(x=>x.n.toLowerCase())),items=[]
 for(const n of b.lines.split('\n').map(x=>x.trim().slice(0,80)).filter(Boolean))if(!have.has(n.toLowerCase())){have.add(n.toLowerCase());items.push(b.kind==='units'?{n,t:b.type}:{n})}
 if(!items.length)throw Error('These names are already in the list.')
 await setup.add(b.kind,items);return refresh()
}
async function setupAct(act,k){
 if(act==='stop'){const x=s.setup.dishes[k];await setup.set('dishes',k,{n:x.n,top:!x.top||null});return refresh()}
 const [kind,id]=k.split('/')
 return ask('Remove from the list?',s.setup[kind][id].n,()=>setup.set(kind,id,null),'Remove')
}
function qrPage(el){
 const card=(t,sub,code)=>`<div class="card qr"><b>BELLABONA · <span>${esc(t)}</span></b><small>${esc(sub)}</small><img alt="QR" src="${qrURL(code)}"></div>`,b=currentSite()
 const units=setupList('units'),probes=setupList('probes')
 el.innerHTML=`<h1>QR codes</h1><p class=hide>Print, cut out and stick them on. Staff scan with the phone camera and the right form opens, already filled in.</p>${btn('Print','print')}
 <h2>Fridges, freezers and dry store</h2>${units.length?'<div class=grid>'+units.map(x=>card(x.n,x.t+' · '+'≤ '+UNIT[x.t]+' °C','u/'+b+'/'+x.id)).join('')+'</div>':'<p>Add them on the Setup page first.</p>'}
 <h2>Thermometers (probes)</h2>${probes.length?'<div class=grid>'+probes.map(x=>card(x.n,'F-08','p/'+b+'/'+x.id)).join('')+'</div>':'<p>Add them on the Setup page first.</p>'}
 <h2>Cleaning areas</h2><div class=grid>${s.zones.slice(0,8).map((t,i)=>card(t,'',i)).join('')}</div>`
}
// A scanned code opens the page with #u/branch/id (unit) or #p/branch/id (probe)
async function scan(){
 const x=location.hash.match(/^#([up])\/(\w+)\/([\w-]+)$/)
 if(!x){if(/^#[0-7]$/.test(location.hash)&&(page!=='Zones'||z!==+location.hash.slice(1))){page='Zones';z=+location.hash.slice(1);return refresh()}return}
 if(x[2]!==currentSite()){if(m&&SITES[x[2]])return setSite(x[2]);history.replaceState(null,'',location.pathname);throw Error('This code belongs to another branch.')}
 history.replaceState(null,'',location.pathname);if(modal.open)modal.close()
 const item=s.setup[x[1]==='u'?'units':'probes']?.[x[3]];if(!item)throw Error('This code is no longer in the list. Ask a manager.')
 date='';page='Forms';formId=x[1]==='u'?'F-02':'F-08A';period='Day';await refresh()
 if(x[1]==='u'){entryForm({form:'F-02',values:{...starting(formOf('F-02')),unit:item.n,type:item.t,empty:'No',...(item.t==='Freezer'?{temp:'-'}:{})}});return $('x-temp').focus()}
 remember({probe:item.n});entryForm({form:'F-08A',values:{...recall(formOf('F-08A')),probe:item.n}});$('x-ice').focus()
}
/* ---- Fridge round: every unit on one screen ---- */
let roundDone=[]
const blank=x=>['','-','−'].includes(x.trim())
async function round(shift){
 const f=formOf('F-02'),start=starting(f),units=setupList('units');shift||=start.shift
 if(!units.length){error(m?'Add your fridges on the Setup page first.':'Ask a manager to add the fridges on the Setup page.');return}
 const all=(await hforms.day(s.today)).filter(e=>e.form==='F-02');roundDone=all.filter(e=>e.values.shift===shift)
 const rows=units.map(u=>{
  const e=roundDone.findLast(e=>e.values.unit===u.n),last=all.findLast(e=>e.values.unit===u.n&&e.values.temp)
  if(e)return `<div class="ru saved"><div><b>${esc(u.n)}</b><br><small>${u.t}</small></div><div>${tag('✓ '+(e.values.empty==='Yes'?'–':esc(e.values.temp)+' °C'),problems(e).length?'bad':'good')}</div></div>`
  return `<div class=ru data-u="${u.id}"><div><b>${esc(u.n)}</b><br><small>${u.t}</small> <small>≤ ${UNIT[u.t]} °C</small>${last?` <small>(${esc(last.values.temp)} °C)</small>`:''}<label class=e><input type=checkbox name="e_${u.id}"><span>Unit is empty</span></label></div><span class=numrow><input class=t name="t_${u.id}" inputmode=decimal autocomplete=off aria-label="${esc(u.n)} °C" value="${u.t==='Freezer'?'-':''}"></span><div class=more hidden><div class="alert bad"><b>Above the limit.</b> <span>Re-check after 30 min, probe and move the product. F-06 needed.</span></div><label>Action taken<input name="a_${u.id}"></label></div></div>`
 }).join('')
 modal.className='hform'
 modal.innerHTML=`<form id=rform novalidate><div class=row><h2>Fridge round</h2>${btn('Close','close','push')}</div>
 <fieldset data-k=shift><legend>Reading</legend>${['Early','Late'].map(x=>`<label><input type=radio name=shift value=${x} ${x===shift?'checked':''}><span>${x}</span></label>`).join('')}</fieldset>
 <div data-k=probe><label for=r-probe>Probe ID</label><input id=r-probe name=probe list=r-probes autocomplete=off value="${esc(start.probe||'')}"><datalist id=r-probes>${setupList('probes').map(x=>`<option value="${esc(x.n)}">`).join('')}</datalist></div>${rows}
 <fieldset data-k=dates style="margin-top:14px"><legend>Dates checked in these units</legend>${YN.map(o=>`<label><input type=radio name=dates value=${o}><span>${o}</span></label>`).join('')}</fieldset>
 <div data-k=name><label for=r-name>Your name</label><input id=r-name name=name value="${esc(ME.name)}"></div><p id=warn role=alert></p><div class="row sticky"><button class=primary>Save</button></div></form>`
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
document.addEventListener('change',e=>{if(e.target.form?.id!=='rform')return;if(e.target.name==='shift')round(e.target.value).catch(x=>error(x.message));else roundLive()})
function roundLive(){
 const f=$('rform');document.querySelectorAll('.ru[data-u]').forEach(r=>{const id=r.dataset.u,u=s.setup.units[id],t=f['t_'+id].value,empty=f['e_'+id].checked;r.querySelector('.more').hidden=empty||blank(t)||!Number.isFinite(num(t))||num(t)<=UNIT[u.t]})
}
async function saveRound(){
 if(formBusy)return
 const f=$('rform'),def=formOf('F-02'),rows=[],probe=f.probe.value.trim(),name=f.name.value.trim()
 for(const r of document.querySelectorAll('.ru[data-u]')){
  const id=r.dataset.u,u=s.setup.units[id],t=f['t_'+id].value.trim(),empty=f['e_'+id].checked
  if(!empty&&blank(t))continue
  if(!empty&&!Number.isFinite(num(t)))throw Error(u.n+': please enter a number.')
  const values={shift:f.shift.value,unit:u.n,type:u.t,empty:empty?'Yes':'No',temp:empty?'':t,recheck:'',product:'',probe:empty?'':probe,dates:empty?'':f.dates.value,action:f['a_'+id].value.trim(),name}
  if(!empty&&!probe)throw Error('Please enter the probe ID.')
  if(!empty&&!f.dates.value)throw Error('Please answer: dates checked in these units.')
  if(!name)throw Error('Please enter your name.')
  rows.push({values,open:openNow(def,values),bad:def.check(values).some(x=>x[0]==='bad')})
 }
 if(!rows.length)throw Error('Please enter at least one temperature.')
 formBusy=true
 try{
  const saved=await hforms.saveAll('F-02',rows),bad=saved.filter(e=>problems(e).length&&!e.f06),left=setupList('units').length-roundDone.length-rows.length;remember({probe});noteUsed({probe})
  modal.className='';modal.innerHTML=`<h2>${rows.length} saved</h2>${left>0?`<p>${left} still open for this reading.</p>`:'<p>All units are done.</p>'}${bad.map(e=>`<div class="row line"><div><b>${esc(e.values.unit)} · ${esc(e.values.temp)} °C</b><br>${tag('F-06 needed','bad')}</div>${btn('Open F-06','fdev:'+ref3(e),'primary')}</div>`).join('')}<div class=row>${btn('Close','close',bad.length?'':'primary')}</div>`
  await refresh()
 }finally{formBusy=false}
}
/* ---- Big number pad on touch screens ---- */
let padFor=null
document.addEventListener('focusin',e=>{
 const i=e.target;if(!TOUCH||!i.matches?.('input[inputmode=decimal],input[inputmode=none]'))return
 i.inputMode='none';padFor=i
 if(!$('pad')){const d=document.createElement('div');d.id='pad';d.innerHTML=['7','8','9','⌫','4','5','6','±','1','2','3',',','0'].map(x=>btn(x,'pad:'+x)).join('')+btn('Next','pad:next','primary go');d.querySelector('.go').style.gridColumn='span 3';d.addEventListener('pointerdown',x=>x.preventDefault());modal.append(d)}
 setTimeout(()=>i.scrollIntoView({block:'center'}),50)
})
document.addEventListener('focusin',e=>{const p=document.getElementById('pad');if(p&&!e.target.closest('#pad')&&e.target!==padFor&&!e.target.matches('input[inputmode=none]'))p.remove()})
function pad(k){
 const i=padFor;if(!i?.isConnected)return $('pad')?.remove()
 if(k==='next'){const all=[...modal.querySelectorAll('input[inputmode=decimal],input[inputmode=none]')].filter(x=>x.offsetParent),n=all[all.indexOf(i)+1];if(n)return n.focus();i.blur();return $('pad').remove()}
 if(k==='⌫')i.value=i.value.slice(0,-1);else if(k==='±')i.value=/^[-−]/.test(i.value)?i.value.slice(1):'-'+i.value;else if(k!==','||!/[.,]/.test(i.value))i.value+=k
 i.dispatchEvent(new Event('input',{bubbles:true}))
}
/* ---- Connection status ---- */
window.onNetChange=()=>{
 const b=document.getElementById('net');if(!b)return
 const {online,mine}=net.state(),bad=mine.filter(q=>q.error).length
 b.className=bad?'bad':online&&!mine.length?'':'off'
 b.innerHTML=bad?`<span>Not sent</span>: ${bad}`:online?(mine.length?`<span>Sending</span>: ${mine.length}`:'<span>All sent</span> ✓'):`<span>Offline</span>${mine.length?` · <span>waiting</span>: ${mine.length}`:''}`
}
function netDialog(){
 const {online,mine,others}=net.state(),what=q=>q.type==='form'?q.form+' · '+formOf(q.form).label(q.values):q.type==='edit'?q.path.split('/')[1]+' #'+q.path.split('/')[2]:q.type==='tick'?q.text:q.action+' · '+label(q.k)
 modal.className='';modal.innerHTML=`<h2>${online?'Connected':'No internet connection'}</h2><p>${mine.length?'These entries are saved on this device and are sent automatically.':'All your entries are in the database.'}</p>${mine.map(q=>`<div class=line><small>${clock(q.stamp)}</small><br><b>${esc(what(q))}</b>${q.error?'<div class="alert bad"><span>'+esc(q.error)+'</span></div>':''}</div>`).join('')}${others.length?`<div class=alert><span>Entries of other people wait on this device. They are sent when that person signs in here:</span> ${esc([...new Set(others.map(q=>q.by))].join(', '))}</div>`:''}<div class=row>${online&&mine.length?btn('Send now','netretry','primary'):''}${btn('Close','close')}</div>`
 if(!modal.open)modal.showModal()
}
