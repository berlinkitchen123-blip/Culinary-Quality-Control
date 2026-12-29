/* My tasks (everyone) and Team & tasks (managers only) */
const TEAM_ACTS=['mypass','tnew','trole','tactive','treset','tcopy','tshare','anew','adel','ago','atick'],TEAM_FORMS=['tform','aform','pform','cform']
const REPEAT={daily:'Every day',weekdays:'Monday to Friday',once:'One day'}
let people=[],given=[],doneToday={},entriesToday=[],credentials='',confirmYes=null
const isDue=a=>a.repeat==='daily'||(a.repeat==='weekdays'?![0,6].includes(new Date(s.today+'T12:00:00Z').getUTCDay()):a.date===s.today)
async function loadTasks(){[given,doneToday,entriesToday]=await Promise.all([tasks.list(),tasks.done(s.today),hforms.day(s.today)])}
function progress(a){
 if(a.kind==='zone'){const all=s.tasks[a.key],n=all.filter((_,j)=>done(a.key+'.'+j)).length;return [n===all.length,n+' / '+all.length+' tasks']}
 if(a.kind==='form'){const f=formOf(a.key),es=entriesToday.filter(e=>e.form===a.key&&e.uid===a.uid);if(f?.need){const got=f.need.filter(x=>es.some(e=>e.values.shift===x));return [got.length===f.need.length,f.need.map(x=>x+(got.includes(x)?' ✓':' –')).join(' · ')]}return [es.length>0,es.length+(es.length===1?' entry':' entries')]}
 return [!!doneToday[a.id],doneToday[a.id]?'Done '+clock(doneToday[a.id].stamp):'Open']
}
async function myTasks(el){
 await loadTasks();if(page!=='My tasks')return
 const mine=given.filter(a=>a.uid===ME.uid),due=mine.filter(isDue)
 el.innerHTML=`<h1>My tasks today</h1><p>${due.filter(a=>progress(a)[0]).length} of ${due.length} finished</p>`+(due.map(a=>{
  const [ok,text]=progress(a)
  return `<div class="row line"><div><b>${esc(a.text)}</b><br>${tag(esc(text),ok?'good':'')}${a.note?'<pre>'+esc(a.note)+'</pre>':''}</div>${a.kind==='text'?ok?'':btn('Done','atick:'+a.id,'primary'):btn(ok?'Show':'Start','ago:'+a.id,ok?'':'primary')}</div>`
 }).join('')||'<p>No tasks assigned to you today.</p>')
 const next=mine.filter(a=>a.repeat==='once'&&a.date>s.today).sort((a,b)=>a.date.localeCompare(b.date))
 if(next.length)el.innerHTML+='<h2>Coming up</h2>'+next.map(a=>`<div class=line><b>${esc(a.text)}</b><br>${esc(a.date)}</div>`).join('')
}
async function teamPage(el){
 [people]=await Promise.all([team.list(),loadTasks()]);if(page!=='Team & tasks')return
 const here=people.filter(u=>u.active&&given.some(a=>a.uid===u.uid)),gone=given.filter(a=>!people.some(u=>u.uid===a.uid&&u.active))
 const row=a=>{const [ok,text]=progress(a),due=isDue(a);return `<div class="row line"><div><b>${esc(a.text)}</b><br><small>${a.repeat==='once'?esc(a.date):REPEAT[a.repeat]}</small> ${due?tag(esc(text),ok?'good':''):tag('Not today')}${a.note?'<pre>'+esc(a.note)+'</pre>':''}</div>${btn('Remove','adel:'+a.id)}</div>`}
 el.innerHTML=`<h1>Team & tasks</h1><div class=row>${btn('+ Assign task','anew','primary')}${btn('+ Add person','tnew')}</div>
 <h2>Tasks · ${esc(siteName())}</h2>${here.map(u=>`<h3>${esc(u.name)}</h3>`+given.filter(a=>a.uid===u.uid).map(row).join('')).join('')||'<p>No tasks assigned yet.</p>'}${gone.length?'<h3>Person disabled: assign again</h3>'+gone.map(row).join(''):''}
 <h2>People · all branches</h2>${people.map(u=>`<div class="row line"><div><b>${esc(u.name)}</b>${u.uid===ME.uid?' (you)':''}<br>${esc(u.email)}<br>${tag(u.role)} ${tag(esc(SITES[u.branch]?.[0]||'No branch'))} ${u.active?'':tag('Disabled','bad')}</div>${u.uid===ME.uid?'':(u.active?btn('Assign task','anew:'+u.uid)+btn(u.role==='Manager'?'Make operator':'Make manager','trole:'+u.uid)+btn('Reset password','treset:'+u.uid):'')+btn(u.active?'Disable':'Enable','tactive:'+u.uid)}</div>`).join('')}`
}
function dialog(id,title,html,save='Save'){
 modal.className='';modal.innerHTML=`<form id=${id}><h2>${esc(title)}</h2>${html}<p id=warn role=alert></p><div class=row>${btn('Cancel','close')}<button class=primary>${save}</button></div></form>`
 if(!modal.open)modal.showModal()
}
const options=(o,x)=>o.map(([k,l])=>`<option value="${esc(k)}" ${k===x?'selected':''}>${esc(l)}</option>`).join('')
function ask(title,text,yes,save){confirmYes=yes;dialog('cform',title,'<p>'+esc(text)+'</p>',save)}
function assignForm(uid=''){
 dialog('aform','Assign task · '+siteName(),`<label>Person<select name=uid required><option value="">Choose…</option>${options(people.filter(u=>u.active&&(u.role==='Manager'||u.branch===currentSite())).map(u=>[u.uid,u.name+' · '+u.role]),uid)}</select></label>
 <label>Task<select name=what id=what required><option value="">Choose…</option><optgroup label="Cleaning area">${options(s.zones.map((x,i)=>['zone/'+i,x]))}</optgroup><optgroup label="HACCP form">${options(FORMS.filter(f=>f.id!=='F-06').map(f=>['form/'+f.id,(f.id.startsWith('CHK')?'':f.id+' · ')+f.t]))}</optgroup><optgroup label="Other"><option value="text/">Write my own task</option></optgroup></select></label>
 <div id=own hidden><label>Task description<input name=text maxlength=140></label></div>
 <label>When<select name=repeat id=repeat>${options(Object.entries(REPEAT))}</select></label><div id=onday hidden><label>Date<input type=date name=date min="${s.today}" value="${s.today}"></label></div><label>Note (optional)<textarea name=note rows=2 maxlength=500></textarea></label>`,'Assign')
}
document.addEventListener('change',e=>{if(e.target.id==='what')$('own').hidden=e.target.value!=='text/';if(e.target.id==='repeat')$('onday').hidden=e.target.value!=='once'})
async function teamAct(act,k){
 const u=people.find(x=>x.uid===k),a=given.find(x=>x.id===k)
 if(act==='mypass')return dialog('pform','Change my password','<label>Current password<input type=password name=old autocomplete=current-password required></label><label>New password (at least 10 characters)<input type=password name=next autocomplete=new-password minlength=10 required></label>')
 if(act==='ago'){window.scrollTo(0,0);if(a.kind==='form'){page='Forms';formId=a.key;period='Day';if(a.key==='F-02'&&setupList('units').length){await refresh();return round()}}else{z=+a.key;page=z===8?'Daily checks':'Zones'}return refresh()}
 if(act==='atick'){await tasks.tick(a);return refresh()}
 if(!m)throw Error('Manager only')
 if(act==='tnew')return dialog('tform','Add person',`<label>Name<input name=name required maxlength=60></label><label>Email<input type=email name=email required></label><label>Role<select name=role><option value=Operator>Operator</option><option value=Manager>Manager</option></select></label><label>Branch<select name=branch>${options(Object.entries(SITES).map(([x,v])=>[x,v[0]]),currentSite())}</select></label><p class=muted>Operators see only their own branch. Managers see and manage everything, including other managers.</p>`,'Create login')
 if(act==='anew')return assignForm(k)
 if(act==='adel')return ask('Remove this task?',a.text,()=>tasks.remove(k),'Remove')
 if(act==='trole'){const role=u.role==='Manager'?'Operator':'Manager';return ask('Make '+u.name+' '+(role==='Manager'?'a manager':'an operator')+'?',role==='Manager'?'Managers can manage all branches, people, tasks and records.':'They will only see their own branch.',()=>team.set(k,{role}),'Confirm')}
 if(act==='tactive')return ask((u.active?'Disable ':'Enable ')+u.name+'?',u.active?'They lose access at once. Their records stay.':'They can sign in again with their password.',()=>team.set(k,{active:!u.active}),'Confirm')
 if(act==='treset')return ask('Send a password reset?','Firebase sends an email with a reset link to '+u.email+'. This only works if the person can read that mailbox.',()=>team.reset(u.email),'Send email')
 if(act==='tcopy'){await navigator.clipboard.writeText(credentials);$('copied').textContent='Copied.';return}
 if(act==='tshare')return navigator.share({title:'HACCP Hub login',text:credentials}).catch(()=>{})
}
async function teamSubmit(id,b){
 if(id==='pform'){await changePassword(b.old,b.next);modal.innerHTML='<h2>Password changed</h2>'+btn('Close','close','primary');return}
 if(!m)throw Error('Manager only')
 if(id==='cform'){await confirmYes();modal.close();return refresh()}
 if(id==='tform'){
  const x=await team.add({name:b.name.trim(),email:b.email.trim(),role:b.role,branch:b.branch})
  credentials=`BELLABONA HACCP Hub\n${location.origin+location.pathname}\nEmail: ${x.email}\nPassword: ${x.password}`
  modal.innerHTML=`<h2>Login for ${esc(x.name)}</h2><div class=login-card>${esc(credentials)}</div><p><b>Share it now.</b> The password is not saved and cannot be shown again. Ask them to change it under "Password" after the first sign-in.</p><div class=row>${btn('Copy','tcopy','primary')}${navigator.share?btn('Share','tshare'):''}${btn('Close','close')}<span id=copied aria-live=polite></span></div>`
  return refresh()
 }
 const [kind,key]=b.what.split('/'),text=kind==='zone'?s.zones[key]:kind==='form'?(key.startsWith('CHK')?'':key+' · ')+formOf(key).t:b.text.trim()
 if(!text)throw Error('Please describe the task.')
 if(b.repeat==='once'&&!b.date)throw Error('Please choose a date.')
 const who=people.find(u=>u.uid===b.uid);if(kind==='form'&&formOf(key).mgr&&who.role!=='Manager')throw Error('Only a manager can fill in this form.')
 await tasks.add({uid:b.uid,kind,key,text,repeat:b.repeat,date:b.repeat==='once'?b.date:null,note:b.note.trim()})
 modal.close();return refresh()
}
document.addEventListener('close',e=>{if(e.target.id==='modal')credentials=''},true)
