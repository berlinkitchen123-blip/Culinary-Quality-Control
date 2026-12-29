/* Official PDF: writes the entries onto the original V16 pages (stored behind the login, uploaded on the Setup page).
   pdfmap.json holds the position of every cell, tick box and line of exactly these files, per language.
   x = byte ranges of the site name in the page stream and y = what replaces it for the other kitchens, n = free areas for notes,
   p = panels, t = tables[row][column], k = tick boxes, s = square boxes, l = fill-in lines, u = ____ blanks, g = writing lines */
const PDF_PAGE={'F-01':1,'F-02':2,'F-03':3,'F-04':4,'F-05':5,'F-06':6,'F-07':7,'F-08A':8,'F-08B':8,'F-09':9,'F-10':10,'F-11A':11,'F-11B':11,'F-13':13,'F-15A':15,'F-15B':15,'F-16':16,'F-17':17}
const SPAN={'F-02':'month','F-07':'week','F-08A':'week','F-08B':'month','F-09':'week','F-11A':'week','F-11B':'week','F-16':'week'}
const de=()=>LANG==='de',L2=(d,e)=>de()?d:e
const dmy=d=>d?d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4):'',dm=d=>dmy(d).slice(0,6)
const hm=t=>new Date(t).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})
const wd=d=>(new Date(d+'T12:00:00Z').getUTCDay()+6)%7,monday=d=>dayAdd(d,-wd(d))
function isoWeek(d){const t=new Date(dayAdd(monday(d),3)+'T12:00:00Z'),y=new Date(Date.UTC(t.getUTCFullYear(),0,4,12));return 1+Math.round((t-y)/864e5/7-(3-(y.getUTCDay()+6)%7)/7)}
const deg=x=>has(x)&&Number.isFinite(num(x))?String(x).trim().replace(/^-/,'–').replace(/[.,]/,L2(',','.')):String(x??'')
const init=n=>{const w=String(n||'').trim().split(/\s+/);return (w.length>1?w.map(x=>x[0]).slice(0,3).join(''):w[0].slice(0,2)).toUpperCase()}
const uniq=a=>[...new Set(a.filter(Boolean))],chunk=(a,n)=>{const o=[];for(let i=0;i<Math.max(a.length,1);i+=n)o.push(a.slice(i,i+n));return o}
const by=(a,f)=>{const m=new Map();for(const x of a){const k=f(x);m.has(k)?m.get(k).push(x):m.set(k,[x])}return [...m.values()]}
const both=(...a)=>a.filter(x=>x!==''&&x!=null).join(' / ')
// Kitchens: code, town and address as they appear on the sheets. The originals are printed for RSD.
const KITCHEN={remscheid:{S:'RSD',N:'Remscheid'},
 berlin:{S:'POT',N:'Potsdam',A:'Friedrich-Engels-Straße 24, 14473 Potsdam',de:'Dieses Blatt ist in Potsdam die offizielle Aufzeichnung.',en:'official record in Potsdam.'},
 munich:{S:'MUC',N:'Feldkirchen',A:'Kapellenstraße 12, 85622 Feldkirchen',de:'Dieses Blatt ist in Feldkirchen der Ersatz, bis Notion den Aufzeichnungstest besteht.',en:'fallback record in Feldkirchen until Notion passes the record test.'}}
// Outlines of the code letters: [advance, path], 1000 units
const LETTERS={"badge":{"P":[448,"M0 0V-658H191Q297 -658 347 -600Q397 -543 397 -420Q397 -300 352 -242Q306 -185 208 -185H148V0ZM148 -291H198Q230 -291 244 -320Q259 -348 259 -409Q259 -471 243 -500Q227 -530 192 -530H148Z"],"O":[491,"M223 8Q108 8 54 -74Q0 -157 0 -332Q0 -504 54 -585Q108 -666 223 -666Q337 -666 391 -585Q445 -504 445 -332Q445 -157 391 -74Q337 8 223 8ZM223 -120Q260 -120 277 -172Q294 -223 294 -332Q294 -438 277 -488Q260 -538 223 -538Q186 -538 169 -488Q152 -438 152 -332Q152 -223 169 -172Q186 -120 223 -120Z"],"T":[394,"M113 0V-530H0V-658H373V-530H261V0Z"],"M":[614,"M0 0V-658H209L273 -263H275L340 -658H550V0H402L411 -492H408L317 0H212L121 -492H119L128 0Z"],"U":[467,"M204 8Q104 8 52 -49Q0 -106 0 -216V-658H148V-216Q148 -171 165 -148Q182 -124 215 -124Q247 -124 263 -148Q279 -171 279 -216V-658H407V-216Q407 -106 356 -49Q304 8 204 8Z"],"C":[456,"M211 8Q105 8 52 -76Q0 -159 0 -329Q0 -502 52 -584Q103 -666 212 -666Q313 -666 361 -608Q409 -549 409 -425Q409 -411 408 -392Q408 -372 407 -358H281Q282 -376 282 -392Q282 -407 282 -418Q282 -483 268 -510Q253 -538 223 -538Q198 -538 182 -518Q166 -498 158 -452Q151 -407 151 -329Q151 -253 158 -207Q166 -161 183 -140Q200 -120 226 -120Q254 -120 268 -146Q283 -172 283 -236Q283 -247 282 -260Q282 -273 281 -283H408Q409 -274 410 -260Q410 -247 410 -233Q410 -116 362 -54Q313 8 211 8Z"]},"bold":{"P":[667,"M633 -470Q633 -404 603 -352Q572 -299 516 -271Q459 -242 382 -242H211V0H67V-688H376Q500 -688 566 -631Q633 -574 633 -470ZM488 -468Q488 -576 360 -576H211V-353H364Q423 -353 456 -383Q488 -412 488 -468Z"],"O":[778,"M736 -347Q736 -240 693 -158Q651 -77 572 -33Q493 10 387 10Q225 10 133 -86Q41 -181 41 -347Q41 -513 133 -605Q225 -698 388 -698Q552 -698 644 -604Q736 -511 736 -347ZM589 -347Q589 -458 536 -522Q483 -585 388 -585Q292 -585 239 -522Q186 -459 186 -347Q186 -234 240 -169Q294 -104 387 -104Q484 -104 536 -167Q589 -230 589 -347Z"],"T":[611,"M377 -577V0H233V-577H11V-688H600V-577Z"],"M":[833,"M638 0V-417Q638 -431 638 -445Q639 -459 643 -567Q608 -436 592 -384L468 0H365L241 -384L189 -567Q195 -454 195 -417V0H67V-688H260L383 -303L394 -266L417 -174L448 -284L574 -688H766V0Z"],"U":[722,"M353 10Q211 10 135 -60Q60 -129 60 -258V-688H204V-269Q204 -188 243 -145Q282 -103 357 -103Q434 -103 476 -147Q517 -191 517 -274V-688H661V-265Q661 -134 580 -62Q500 10 353 10Z"],"C":[722,"M388 -104Q519 -104 569 -234L695 -187Q654 -87 576 -39Q498 10 388 10Q222 10 132 -84Q41 -178 41 -347Q41 -517 128 -607Q216 -698 382 -698Q503 -698 579 -650Q655 -601 686 -507L559 -472Q543 -524 496 -554Q449 -585 385 -585Q287 -585 237 -524Q186 -464 186 -347Q186 -229 238 -166Q290 -104 388 -104Z"]}}
const hex=c=>PDFLib.rgb(...[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255))
// Takes the Remscheid site texts out of an original page
function clearSite(src,pno,cuts){
 const {PDFName,PDFArray,decodePDFRawStream}=PDFLib,node=src.getPage(pno).node,c=node.lookup(PDFName.of('Contents')),raw=c instanceof PDFArray?c.lookup(0):c,b=decodePDFRawStream(raw).decode(),out=new Uint8Array(b.length);let n=0,at=0
 for(const [x,y] of cuts){out.set(b.subarray(at,x),n);n+=x-at;at=y}
 out.set(b.subarray(at),n);n+=b.length-at
 node.set(PDFName.of('Contents'),src.context.register(src.context.flateStream(out.subarray(0,n))))
}
let pdfLib=null
const script=src=>new Promise((ok,no)=>{const x=document.createElement('script');x.src=src;x.onload=ok;x.onerror=()=>no(Error('This needs an internet connection.'));document.head.append(x)})
async function pdfTools(){
 return pdfLib??=(async()=>{await script('vendor/pdf-lib.min.js');await script('vendor/fontkit.min.js');const [font,map]=await Promise.all([fetch('vendor/LiberationSans-Regular.ttf').then(r=>r.arrayBuffer()),fetch('pdfmap.json').then(r=>r.json())]);return {font,map}})().catch(e=>{pdfLib=null;throw e})
}
// One sheet = one original page being filled
class Sheet{
 constructor(doc,page,map,font,annex,code){Object.assign(this,{doc,page,g:map,font,annex,code,from:annex.length,H:page.getHeight(),ink:PDFLib.rgb(.04,.16,.42)})}
 clean(t){return [...String(t??'').replace(/\s*\n\s*/g,' · ')].map(c=>this.font.known.has(c.codePointAt(0))?c:'?').join('')}
 w(t,z){return this.font.widthOfTextAtSize(t,z)}
 wrap(t,z,width){const out=[];let cur='';for(let word of t.split(' ')){while(this.w(word,z)>width&&word.length>1){let n=word.length-1;while(n>1&&this.w(word.slice(0,n),z)>width)n--;if(cur){out.push(cur);cur=''}out.push(word.slice(0,n));word=word.slice(n)}const next=cur?cur+' '+word:word;if(this.w(next,z)<=width)cur=next;else{out.push(cur);cur=word}}out.push(cur);return out}
 text(t,x,base,z,opt={}){this.page.drawText(t,{x,y:this.H-base,size:z,font:this.font,color:opt.color||this.ink})}
 // Site texts of the other kitchens, in the place, size and colour of the original
 site(k,no){for(const [kind,x,base,z,c,x1,x2,lh,t] of this.g.y){const color=hex(c)
  if(kind==='badge'||kind==='bold'){const ls=[...k.S].map(l=>LETTERS[kind][l]),sum=ls.reduce((a,l)=>a+l[0],0)*z/1000,gap=kind==='bold'?(x1-x-sum)/3:0;let at=kind==='bold'?x:(x+x1-sum)/2;for(const [w,p] of ls){this.page.drawSvgPath(p,{x:at,y:this.H-base,scale:z/1000,color,borderWidth:0});at+=w*z/1000+gap}continue}
  const v=t.replace('{R}',k[LANG]).replace('{S}',kind==='right'?no||k.S:k.S).replace('{N}',k.N).replace('{A}',k.A)
  if(kind==='right'){this.text(v,x-this.w(v,z),base,z,{color});continue}
  // No room for a second line in this heading: one line, a little smaller
  if(!lh){let q=z;while(this.w(v,q)>x1-x)q-=.1;this.text(v,x,base,q,{color});continue}
  let at=x,y=base,line='';for(const word of v.split(' ')){const next=line?line+' '+word:word;if(line&&at+this.w(next,z)>x1){this.text(line,at,y,z,{color});at=x2;y+=lh;line=word}else line=next}this.text(line,at,y,z,{color})
 }}
 // Notes without a column on the paper form go into the free areas of the same sheet. Returns what does not fit.
 notes(){
  const items=this.annex.slice(this.from).map(([k,v],i)=>[this.from+i,this.clean('['+(this.from+i+1)+'] '+k+': '+v)]);if(!items.length)return []
  const cols=(this.g.n||[]).filter(r=>r[1]>300).flatMap(([a,b,c,d])=>c-a>600?[[a,b,(a+c)/2-6,d],[(a+c)/2+6,b,c,d]]:[[a,b,c,d]])
  const flow=(ts,z,inline)=>{const out=[],lh=z*1.17;let c=0,y=0,line=''
   const room=()=>{while(c<cols.length&&cols[c][1]+y+lh>cols[c][3]+.6){c++;y=0}return c<cols.length}
   const end=()=>{if(!line)return true;if(!room())return false;out.push([line,cols[c][0]+1,cols[c][1]+y+z*.92]);y+=lh;line='';return true}
   for(const t of ts){if(!inline&&!end())return null;let first=true
    for(const word of t.split(' ')){if(!room())return null;const next=line?line+(first?'   ':' ')+word:word;first=false;if(this.w(next,z)<=cols[c][2]-cols[c][0]-2)line=next;else{if(!end())return null;line=word}}}
   return end()?out:null}
  const draw=(ls,z)=>ls.forEach(([t,x,y])=>this.text(t,x,y,z)),all=items.map(x=>x[1])
  for(const [inline,lo] of [[false,5.6],[true,4.8]])for(let z=7;z>=lo;z-=.2){const r=flow(all,z,inline);if(r){draw(r,z);return []}}
  for(let k=items.length-1;k>=0;k--){const r=flow([...all.slice(0,k),L2('→ weiter in der Anlage','→ continued on the annex')],4.8,true);if(r){draw(r,4.8);return items.slice(k).map(x=>x[0])}}
  return items.map(x=>x[0])
 }
 // Write into a box: largest size that fits, several lines if there is room, the rest goes to the annex page
 box([x0,y0,x1,y1],value,opt={}){
  let t=this.clean(value);if(!t)return
  const pad=opt.pad??2.6,width=x1-x0-2*pad,h=y1-y0-1.5,max=opt.max||7.6,min=opt.min||4.9
  const fit=t=>{for(let z=max;z>=min;z-=.25){const ls=this.wrap(t,z,width),whole=t.split(' ').every(w=>this.w(w,z)<=width||z-.25<min);if(whole&&ls.length*z*1.12<=h)return [z,ls]}return null}
  let r=fit(t)
  if(!r){const n=this.annex.push([opt.label||this.code,t]),mark=' …['+n+']';let k=t.length;do{k=Math.min(k-1,Math.floor(k*.93));r=fit(t.slice(0,k).trim()+mark)}while(!r&&k>1);r||=[min,['['+n+']']]}
  const [z,ls]=r,total=ls.length*z*1.12;let y=opt.top?y0+z:y0+(y1-y0-total)/2+z*.9
  for(const l of ls){this.text(l,opt.center?x0+(x1-x0-this.w(l,z))/2:x0+pad,y,z);y+=z*1.12}
 }
 cell(r,c,v,o){const b=this.g.t[o?.table||0]?.[r]?.[c];if(b)this.box(b,v,o)}
 head(i,v,o={}){const [a,b,c,d]=this.g.p[i];this.box([a+3.5,b+(o.two?20:13),c-3,d-1.5],v,{max:9.5,...o})}
 line(i,v,o={}){const l=this.g.l[i];if(!l||v===''||v==null)return;let t=this.clean(v),z=7.5;while(z>4.6&&this.w(t,z)>l[2]-l[0])z-=.2;if(this.w(t,z)>l[2]-l[0]+1){const n=this.annex.push([o.label||this.code,t]);const m='…['+n+']';while(t.length>1&&this.w(t+m,z)>l[2]-l[0])t=t.slice(0,-1);t+=m}this.text(t,l[0]+1,l[1]-1.5,z)}
 blank(i,v){const u=this.g.u[i];if(u&&v!==''&&v!=null){const t=this.clean(v);let z=9;while(z>5&&this.w(t,z)>u[2]-u[0]+3)z-=.25;this.text(t,(u[0]+u[2]-this.w(t,z))/2,u[1]-3.2,z)}}
 x(cx,cy,r){for(const s of [1,-1])this.page.drawLine({start:{x:cx-r,y:this.H-cy-r*s},end:{x:cx+r,y:this.H-cy+r*s},thickness:1.1,color:this.ink})}
 tick(i,on=true){if(on&&this.g.k[i])this.x(this.g.k[i][0],this.g.k[i][1],this.g.k[i][2]||2.7)}
 square(i,on=true){const q=this.g.s[i];if(on&&q)this.x((q[0]+q[2])/2,(q[1]+q[3])/2,3)}
 pick(base,opts,v){const n=opts.indexOf(v);if(n>=0)this.tick(base+n)}
 ring(r,c){const [a,b,e,d]=this.g.t[0][r][c];this.page.drawEllipse({x:(a+e)/2,y:this.H-(b+d)/2,xScale:(e-a)/2-.6,yScale:(d-b)/2-1,borderColor:PDFLib.rgb(.75,.1,.2),borderWidth:.9})}
 rules(from,n,v,label){const ls=this.g.g.slice(from,from+n),width=ls[0][2]-ls[0][1]-4;let t=this.clean(v),z=8.2,w=this.wrap(t,z,width);while(w.length>n&&z>6){z-=.2;w=this.wrap(t,z,width)}if(w.length>n){const k=this.annex.push([label,t]);w=w.slice(0,n);while(this.w(w[n-1]+' …['+k+']',z)>width)w[n-1]=w[n-1].slice(0,-1);w[n-1]+=' …['+k+']'}w.forEach((l,i)=>this.text(l,ls[i][1]+2,ls[i][0]-2.5,z))}
}
const F06=e=>e.f06&&e.f06!=='F-06'?e.f06:'',ACTION=e=>both(e.values.action,F06(e))
/* Weekly signature and monthly audit at the bottom right. Signatures stay empty: they are signed by hand. */
function verified(d,code,days,chk,k){
 const weeks=new Set(days.map(isoWeek)),months=new Set(days.map(x=>x.slice(0,7))),w=chk.filter(e=>e.form==='CHK-W'&&e.values.form===code&&weeks.has(parseInt(String(e.values.week).replace(/\D/g,''),10))),a=chk.filter(e=>e.form==='CHK-M'&&e.values.form===code&&months.has(e.values.month))
 const e=w.at(-1),v=e?.values;if(e){d.tick(k,v.complete==='Yes');d.tick(k+1,v.complete==='No');d.tick(k+2,v.dev==='Yes');d.tick(k+3,v.dev==='n.a.');d.line(0,v.nos);d.line(1,dmy(e.day));d.line(2,v.name)}
 for(const x of w.slice(0,-1))d.annex.push([L2('Wöchentliche Verifizierung KW ','Weekly verification week ')+x.values.week,both(dmy(x.day),x.values.name,T(formOf('CHK-W').f[2][1])+': '+T(x.values.complete),x.values.nos)])
 if(a.length){d.line(4,dmy(a.at(-1).day));d.line(5,init(a.at(-1).values.name));for(const x of a)if(x.values.open)d.annex.push([L2('Monatliches Audit','Monthly audit'),x.values.open])}
}
const shiftHead=(d,es,sheet)=>{const v=es[0].values;d.head(0,dmy(es[0].day));d.pick(0,SHIFT,v.shift);d.blank(0,isoWeek(es[0].day));d.blank(1,sheet);const n=uniq(es.map(e=>e.values.name));if(n.length===1){d.head(3,n[0],{two:1});d.head(4,init(n[0]))}}
const perShift=es=>by(es,e=>e.day+e.values.shift)
// Every sheet knows its entries, so corrections land on the right page
const on=(es,f)=>Object.assign(f,{es})
const rows=(es,n,f)=>chunk(es,n).map((c,i)=>on(c,f(c,i+1)))
const range2=es=>{const a=es.map(e=>e.day).sort();return a[0]===a.at(-1)?dmy(a[0]):dmy(a[0])+' – '+dmy(a.at(-1))}
const weekSpan=d=>dmy(monday(d))+' – '+dmy(dayAdd(monday(d),6))
/* Every builder returns sheets: functions that fill one page */
const BUILD={
 'F-01':(es,chk)=>rows(es,11,(c,n)=>d=>{
  if(c.length){d.head(0,range2(c));const who=uniq(c.map(e=>e.values.name));if(who.length===1)d.head(2,who[0])}d.blank(0,n)
  c.forEach((e,i)=>{const v=e.values,r=i+1,k=i*9,none=v.group==='No delivery today';d.cell(r,0,dm(e.day)+' '+hm(e.stamp));d.cell(r,1,none?L2('keine Lieferung','no delivery'):v.supplier);d.cell(r,2,v.note);d.cell(r,3,none?'':v.product+(v.group?' ('+T(v.group)+')':''));d.cell(r,4,v.lot);d.cell(r,5,v.batch);d.cell(r,6,deg(v.temp));d.cell(r,7,v.probe)
   d.pick(k,YN,v.pack);d.pick(k+2,YN,v.vehicle);d.pick(k+4,['Yes','No','–'],v.hard);d.pick(k+7,['Accepted','Rejected'],v.result);d.cell(r,12,ACTION(e));d.cell(r,13,v.name)})
  verified(d,'F-01',c.map(e=>e.day),chk,99)}),
 'F-02':(es,chk)=>{
  const months=by(es,e=>e.day.slice(0,7));return (months.length?months:[[]]).flatMap(mon=>{
   const units=uniq([...setupList('units').map(u=>u.n),...mon.map(e=>e.values.unit)])
   return chunk(units,Math.ceil(units.length/Math.ceil(units.length/7))||7).map((us,p,all)=>on(mon.filter(e=>us.includes(e.values.unit)),d=>{
    const day0=mon[0]?.day||s.today;d.head(0,day0.slice(5,7)+' / '+day0.slice(0,4));if(all.length>1){const q=d.g.p[1];d.text(L2('Teil ','Part ')+(p+1)+' / '+all.length,q[0]+82,q[1]+24.5,9)}
    us.forEach((u,i)=>{
     const r=1+i*2,mine=mon.filter(e=>e.values.unit===u),t=mine.at(-1)?.values.type||setupList('units').find(x=>x.n===u)?.t
     d.cell(r,0,u,{max:9});d.cell(r,1,t==='Freezer'?L2('TK','F'):t==='Dry store'?L2('TL','DS'):L2('K','C'),{center:1});d.cell(r,2,t?'≤ '+deg(UNIT[t])+' °C':'',{center:1})
     for(const [j,sh] of ['Early','Late'].entries())for(const g of by(mine.filter(e=>e.values.shift===sh),e=>e.day)){
      const e=g.at(-1),c=3+ +e.day.slice(8),v=e.values,bad=problems(e).length;d.cell(r+j,c,v.empty==='Yes'?L2('leer','empty'):deg(v.temp),{center:1,pad:.8,max:7,min:3.8});if(bad)d.ring(r+j,c)
      for(const x of g){const y=x.values,more=[y.recheck&&L2('nach 30 min ','after 30 min ')+deg(y.recheck)+' °C',y.product&&L2('Produkt ','product ')+deg(y.product)+' °C',y.dates==='No'&&L2('MHD-Kontrolle: nein','date check: no'),y.action,F06(x)].filter(Boolean);if(more.length||x!==e)d.annex.push([dmy(x.day)+' '+T(sh)+' · '+u,[deg(y.temp)+' °C',...more].join(' · ')])}
     }
    })
    for(const [j,sh] of ['Early','Late'].entries())for(const g of by(mon.filter(e=>e.values.shift===sh&&us.includes(e.values.unit)),e=>e.day))d.cell(15+j,3+ +g[0].day.slice(8),uniq(g.map(e=>init(e.values.name))).join(' '),{center:1,pad:.8,max:6.5,min:3.6})
    const pr=uniq(mon.map(e=>e.values.probe));if(pr.length)d.annex.push([T('Probe ID'),pr.join(', ')])
    const last=mon.map(e=>e.day);verified(d,'F-02',last.length?last:[s.today],chk,0)
   }))})},
 'F-03':(es,chk)=>perShift(es).flatMap(g=>rows(g,11,(c,n)=>d=>{shiftHead(d,c,n)
  c.forEach((e,i)=>{const v=e.values,r=i+1;[v.read,v.end,v.dish,v.batch,v.mode==='Reheating'?L2('W','R'):L2('G','C'),v.equip,deg(v.c1),deg(v.c2),v.probe].forEach((x,j)=>d.cell(r,j,x));d.pick(3+i*2,['OK','Continue cooking'],v.result);d.cell(r,10,both(deg(v.re),v.reT,v.result==='Discarded'?T('Discarded'):''));d.cell(r,11,v.name);d.cell(r,12,F06(e));if(v.action)d.annex.push([L2('Zeile ','Line ')+r+' · '+v.dish,v.action])})
  verified(d,'F-03',[c[0].day],chk,25)})),
 'F-04':(es,chk)=>perShift(es).flatMap(g=>rows(g,12,(c,n)=>d=>{shiftHead(d,c,n)
  c.forEach((e,i)=>{const v=e.values,r=i+1,cold=v.kind==='Cold-assembled bowls',two=both(v.t120,deg(v.c120)),six=cold?two:both(v.t6,deg(v.c6));[v.dish,v.batch,v.chiller].forEach((x,j)=>d.cell(r,j,x));d.pick(3+i*4,['Blast chiller','Ice bath'],v.method);d.cell(r,4,cold?L2('kalt zus.','cold'):v.end);d.cell(r,5,v.start);d.cell(r,6,deg(v.c0));d.cell(r,7,deg(v.c60));d.cell(r,8,cold?'':two);d.cell(r,9,six);d.cell(r,10,v.probe);d.pick(5+i*4,['OK','Discarded'],v.result);d.cell(r,12,v.name);d.cell(r,13,F06(e));if(v.action)d.annex.push([L2('Zeile ','Line ')+r+' · '+v.dish,v.action])})
  verified(d,'F-04',[c[0].day],chk,51)})),
 'F-05':(es,chk)=>perShift(es).flatMap(g=>rows(g,13,(c,n)=>d=>{shiftHead(d,c,n)
  c.forEach((e,i)=>{const v=e.values,r=i+1;[v.wave,v.dish,v.hc==='Hot'?L2('W','H'):L2('K','C'),v.end,v.by,both(v.t1,deg(v.c1)),deg(v.bowl),both(v.t2,deg(v.c2))].forEach((x,j)=>d.cell(r,j,x));d.pick(3+i*4,YN,v.plate);d.cell(r,9,v.probe);d.pick(5+i*4,YN,v.release);d.cell(r,11,v.action);d.cell(r,12,v.name);d.cell(r,13,F06(e))})
  for(const w of [1,2])d.line(w-1,uniq(c.filter(e=>parseInt(String(e.values.wave).replace(/\D/g,''),10)===w).map(e=>e.values.name)).join(', '))
  const a=chk.filter(e=>e.form==='CHK-M'&&e.values.form==='F-05'&&e.values.month===c[0].day.slice(0,7)).at(-1);if(a){d.line(4,dmy(a.day));d.line(5,init(a.values.name))}})),
 'F-06':es=>es.map(e=>on([e],d=>{const v=e.values,o=k=>formOf('F-06').f.find(x=>x[0]===k)[3],m=String(e.no||'').match(/-20(\d\d)-(\d+)$/)
  if(m){d.blank(0,m[1]);d.blank(1,m[2])}d.head(1,dmy(e.day)+' '+v.when,{two:1});d.square(v.critical==='Yes'?0:1,!!v.critical);d.head(3,v.name);d.head(4,v.ref)
  d.square(2+o('process').indexOf(v.process),o('process').includes(v.process));for(const c of v.contain||[])d.square(16+o('contain').indexOf(c))
  d.square(22+o('decision').indexOf(v.decision),o('decision').includes(v.decision));d.square(26+o('cause').indexOf(v.cause),o('cause').includes(v.cause))
  d.rules(0,2,v.desc,T('Description'));d.line(0,deg(v.actual));d.line(1,deg(v.limit));d.pick(0,['Known','Unknown'],v.dur);d.line(2,deg(v.hours));d.line(3,v.probe);d.rules(2,3,v.product,L2('4 · Betroffene Ware','4 · Product concerned'))
  d.rules(7,2,v.reason,T('Reason / quantity'));d.rules(9,3,v.fix,T('Corrective action'))
  d.tick(2,!!v.site);d.line(5,v.site);d.tick(3,!!v.lead);d.line(6,v.lead);d.pick(4,['Not met','Met'],v.art);d.line(7,v.auth);d.pick(6,['Yes','n.a.'],v.clients);d.line(8,v.name);d.line(9,v.km);d.pick(8,['Yes','No, new F-06'],v.eff);d.line(11,v.closed);d.line(12,v.closedLead)
  if(!e.open&&v.closed)d.line(13,dmy((Object.values(e.history||{}).at(-1)?.stamp||e.stamp).slice(0,10)))})),
 'F-07':(es,chk)=>by(es,e=>monday(e.day)).map(g=>on(g,d=>{const m0=monday(g[0].day);d.head(0,weekSpan(m0));d.blank(0,isoWeek(m0));d.blank(1,1)
  CLEAN.forEach(([k],i)=>{for(const x of by(g,e=>e.day)){const vals=x.filter(e=>e.values[k]),e=vals.at(-1);if(e)d.cell(i+1,3+wd(e.day),e.values[k]==='Done'?init(e.values.name):e.values[k]==='Not OK'?T('Not OK'):'–',{center:1})}})
  for(const e of g)if(e.values.notes)d.annex.push([dmy(e.day)+' · '+e.values.name,e.values.notes]);verified(d,'F-07',[m0],chk,0)})),
 'F-08':(es,chk,span)=>{
  const A=es.filter(e=>e.form==='F-08A'),B=es.filter(e=>e.form==='F-08B'),weeks=uniq([...A,...(A.length?[]:B)].map(e=>monday(e.day)).concat(A.length||B.length?[]:monday(s.today))).sort()
  return weeks.flatMap((w,wi)=>{const g=A.filter(e=>monday(e.day)===w),b=B.filter(e=>wi===weeks.findIndex(x=>x.slice(0,7)===e.day.slice(0,7)||dayAdd(x,6).slice(0,7)===e.day.slice(0,7))),ps=chunk(by(g,e=>e.values.probe),5),bs=chunk(b,4)
   return Array.from({length:Math.max(ps.length,bs.length)},(_,i)=>on([...(ps[i]||[]).flat(),...(bs[i]||[])],d=>{d.head(0,weekSpan(w));d.head(1,w.slice(5,7)+' / '+w.slice(0,4));d.blank(0,isoWeek(w));d.blank(1,i+1)
    ;(ps[i]||[]).forEach((p,r)=>{d.cell(r+1,0,p[0].values.probe);d.cell(r+1,1,uniq(p.map(e=>e.values.use)).join(', '));for(const e of p){d.cell(r+1,2+wd(e.day),both(deg(e.values.ice),init(e.values.name),F06(e)),{center:1});if(e.values.action)d.annex.push([dmy(e.day)+' · '+p[0].values.probe,e.values.action])}})
    ;(bs[i]||[]).forEach((e,r)=>{const v=e.values,o={table:1};d.cell(r+1,0,dm(e.day),o);d.cell(r+1,1,v.probe,o);d.pick(r*6,['Probe','IR','Fixed','Logger'],v.type);d.cell(r+1,3,deg(v.ice),o);d.cell(r+1,4,both(deg(v.hot),deg(v.ref)),o);d.cell(r+1,5,v.refId,o);d.pick(r*6+4,['OK','Blocked'],v.result);d.cell(r+1,7,ACTION(e),o);d.cell(r+1,8,v.name,o)})
    verified(d,'F-08',[w],chk,24)}))})},
 'F-09':(es,chk)=>es.map(e=>on([e],d=>{const v=e.values;d.head(0,weekSpan(e.day));d.blank(0,isoWeek(e.day));d.blank(1,1);d.head(2,v.name);d.blank(2,deg(v.dry))
  WEEKLY.forEach(([k],i)=>{const n=['Yes','No','n.a.'].indexOf(v[k]);if(n>=0)d.cell(i+1,2+n,'X',{center:1,max:10});d.cell(i+1,5,v[k+'_n'])});if(v.find)d.annex.push([T('Other notes'),v.find])
  d.line(0,dmy(e.day));d.line(1,v.name);const a=chk.filter(x=>x.form==='CHK-M'&&x.values.form==='F-09'&&x.values.month===e.day.slice(0,7)).at(-1);if(a){d.line(5,dmy(a.day));d.pick(0,['In order','Open points'],a.values.result);d.line(7,a.values.open)}})),
 'F-10':(es,chk)=>by(es,e=>e.day).flatMap(g=>rows(g,11,(c,n)=>d=>{d.head(0,dmy(c[0].day));d.head(1,uniq(c.map(e=>e.values.vehicle)).join(', '));d.blank(0,isoWeek(c[0].day));d.blank(1,n)
  c.forEach((e,i)=>{const v=e.values,r=i+1;d.cell(r,0,dm(e.day));d.cell(r,1,v.route);d.cell(r,2,v.load);d.pick(i*6,YN,v.plate);d.pick(i*6+2,YN,v.logger);d.cell(r,5,both(v.client,v.hand));d.cell(r,6,v.min);d.cell(r,7,deg(v.hot));d.cell(r,8,deg(v.cold));d.cell(r,9,v.probe);d.pick(i*6+4,['OK','Taken back'],v.result);d.cell(r,11,ACTION(e));d.cell(r,12,v.name)})
  verified(d,'F-10',[c[0].day],chk,66)})),
 'F-11':es=>{
  const A=es.filter(e=>e.form==='F-11A'),B=es.filter(e=>e.form==='F-11B'),wk=e=>parseInt(String(e.values.week??'').replace(/\D/g,''),10)||isoWeek(e.day),weeks=uniq([...A.map(wk),...B.map(e=>isoWeek(e.day))])
  return (weeks.length?weeks:[isoWeek(s.today)]).flatMap(w=>rows(A.filter(e=>wk(e)===w),8,(c,n)=>d=>{d.head(0,w);d.head(1,uniq(c.map(e=>e.values.pdf)).join(', '));d.head(2,uniq(c.map(e=>e.values.name)).join(', '))
   c.forEach((e,i)=>{const v=e.values,r=i+1;d.cell(r,0,v.dish);d.cell(r,1,v.all);d.pick(i*6,YN,v.recipe);d.pick(i*6+2,YN,v.app);d.pick(i*6+4,YN,v.claims);d.cell(r,5,ACTION(e));d.cell(r,6,v.name)})
   if(n===1)for(const g of by(B.filter(e=>isoWeek(e.day)===w),e=>e.day)){const c=wd(g[0].day),o={table:1};if(c<5){d.cell(1,1+c,g.map(e=>both(e.values.time,e.values.name)).join(', '),o);d.cell(2,1+c,g.filter(e=>e.values.match).map(e=>both(T(e.values.match),F06(e))).join(', '),o)}for(const e of g)if(c>4||e.values.action)d.annex.push([dmy(e.day)+' · '+T('Daily label release'),both(e.values.time,e.values.name,T(e.values.match||''),e.values.action)])}}))},
 'F-13':es=>es.map(e=>on([e],d=>{const v=e.values;d.head(0,dmy(e.day)+' '+hm(e.stamp));d.square(SHIFT.indexOf(v.shift),SHIFT.includes(v.shift));d.head(2,v.people,{two:1});d.head(3,v.name)
  HYG.forEach(([k],i)=>{const n=['Met','Partly','No'].indexOf(v[k]);if(n>=0)d.cell(i+1,2+n,'X',{center:1,max:10});d.cell(i+1,5,v[k+'_n'])});if(v.obs)d.annex.push([T('Other notes'),v.obs]);d.line(0,v.name)})),
 'F-15':es=>{
  const A=es.filter(e=>e.form==='F-15A'),B=es.filter(e=>e.form==='F-15B'),key=e=>e.day+'|'+e.values.client.trim().toLowerCase()
  return uniq([...A,...B].map(key)).flatMap(k=>{const a=A.filter(e=>key(e)===k).at(-1),v=a?.values||{},f=x=>formOf('F-15A').f.find(y=>y[0]===x)[3]
   return rows(B.filter(e=>key(e)===k),11,c=>d=>{d.head(0,dmy(k.slice(0,10)));d.head(1,v.client||c[0].values.client);d.head(2,v.guests);d.head(3,[v.start,v.end].filter(Boolean).join(' – '),{two:1});d.head(4,v.name)
    ;[['before',0],['site',5],['clear',9]].forEach(([n,b])=>(v[n]||[]).forEach(x=>d.square(b+f(n).indexOf(x))));d.line(0,v.load);d.line(1,uniq(c.map(e=>e.values.probe)).join(', '));d.line(2,v.done);d.line(3,v.name)
    c.forEach((e,i)=>{const y=e.values,r=i+1;[y.dish,y.hc==='Hot'?L2('W','H'):L2('K','C'),y.end,both(y.arr,deg(y.c0)),deg(y.c60),deg(y.c120),y.fin].forEach((x,j)=>d.cell(r,j,x));d.pick(i*2,['OK','Discarded'],y.result);if(ACTION(e))d.annex.push([L2('Zeile ','Line ')+r+' · '+y.dish,ACTION(e)])})})})},
 'F-16':(es,chk)=>by(es,e=>monday(e.day)).flatMap(g=>rows(g,13,(c,n)=>d=>{d.head(0,weekSpan(c[0].day));d.head(1,uniq(c.map(e=>e.values.freezer)).join(', '));d.blank(0,isoWeek(c[0].day));d.blank(1,n);d.head(3,uniq(c.map(e=>e.values.name)).join(', '))
  c.forEach((e,i)=>{const v=e.values;[dm(e.day),v.comp,v.batch,v.end,v.no,v.qty,both(v.freezer,deg(v.temp)),both(v.stored,v.name),both(v.disc?dmy(v.disc):'',v.discBy),both(v.remark,F06(e))].forEach((x,j)=>d.cell(i+1,j,x))});verified(d,'F-16',[c[0].day],chk,0)})),
 'F-17':es=>by(es,e=>e.day).flatMap(g=>{
  const sheets=[];for(const e of g){const n=/^\d+$/.test(String(e.values.point).trim())?+e.values.point:0;let r=n>=1&&n<=12?n:0,p=sheets.find(q=>r?!q[r]:Array.from({length:12},(_,i)=>i+1).some(i=>!q[i]));if(!p)sheets.push(p={});if(!r)r=Array.from({length:12},(_,i)=>i+1).find(i=>!p[i]);p[r]=e}
  return sheets.map(q=>on(Object.values(q),d=>{d.head(0,dmy(g[0].day));d.head(1,uniq(g.map(e=>e.values.map)).join(', '));d.head(2,uniq(g.map(e=>e.values.lab)).join(', '));d.head(3,uniq(g.map(e=>e.values.name)).join(', '));d.line(0,uniq(g.map(e=>e.values.name)).join(', '))
   for(const [r,e] of Object.entries(q)){const v=e.values,i=(r-1)*6;d.cell(+r,1,String(v.point).trim()===r?v.loc:L2('Punkt ','Point ')+v.point+': '+v.loc);d.pick(i,['1 contact','2 near','3 far'],v.zone);d.cell(+r,3,v.time);d.cell(+r,4,v.sample);d.pick(i+3,['Negative','Listeria spp.','L. monocytogenes'],v.result);d.cell(+r,6,ACTION(e));d.cell(+r,7,v.name)}}))})
}
const PAIR={'F-08A':['F-08','F-08A','F-08B'],'F-08B':['F-08','F-08A','F-08B'],'F-11A':['F-11','F-11A','F-11B'],'F-11B':['F-11','F-11A','F-11B'],'F-15A':['F-15','F-15A','F-15B'],'F-15B':['F-15','F-15A','F-15B']}
async function makePdf(id,only){
 const site=currentSite(),kit=KITCHEN[site]
 if(m&&!s.setup.pdf?.[LANG])Object.assign(s.setup,{pdf:await hforms.shareTemplates()})
 const entry=s.setup.pdf?.[LANG];if(!entry)throw Error(m?'Upload the official form PDFs on the Setup page first.':'Ask a manager to upload the official form PDFs on the Setup page.')
 const [{font,map},bytes]=await Promise.all([pdfTools(),hforms.template(entry.id)]),geo=map[LANG]
 let [a,b]=span();const kind=SPAN[id];if(kind==='week'){a=monday(a);b=dayAdd(monday(b),6)}if(kind==='month'){a=a.slice(0,8)+'01';const n=dayAdd(b.slice(0,8)+'28',4);b=dayAdd(n.slice(0,8)+'01',-1)}
 if(id==='F-08B'){a=monday(a);b=dayAdd(monday(b),6)}
 const [code,...ids]=PAIR[id]||[id,id],es=only?[only]:(await Promise.all(ids.map(x=>hforms.range(x,a,b)))).flat().sort((x,y)=>x.stamp.localeCompare(y.stamp))
 const chk=only?[]:(await Promise.all(['CHK-W','CHK-M'].map(x=>hforms.range(x,a,dayAdd(b,35)>s.today?s.today:dayAdd(b,35))))).flat().sort((x,y)=>x.stamp.localeCompare(y.stamp))
 if(!es.length)throw Error('No entries in this period, so there is nothing to print.')
 const {PDFDocument,rgb}=PDFLib,src=await PDFDocument.load(bytes),out=await PDFDocument.create();out.registerFontkit(fontkit);const f=await out.embedFont(font,{subset:true});f.known=new Set(f.getCharacterSet())
 const pno=PDF_PAGE[id],annex=[],more=[],sheets=BUILD[code](es,chk),g=geo.pages[pno],left=new Set(es)
 if(site!=='remscheid')clearSite(src,pno,g.x)
 // Corrections and open entries have no column on the paper form
 const extra=e=>{left.delete(e);const k=e.form+' '+dm(e.day)+' '+hm(e.stamp)+(e.pending?'':' #'+e.id);if(e.pending)annex.push([k,T('Not sent yet')]);if(e.open)annex.push([k,L2('Eintrag ist noch offen','Entry is still open')])
  for(const h of Object.values(e.history||{}))if(h.why)annex.push([k,L2('Korrektur ','Correction ')+dmy(h.stamp.slice(0,10))+' '+hm(h.stamp)+', '+h.by+' ('+h.why+'): '+Object.entries(h.old).map(([k,o])=>T(formOf(e.form).f.find(x=>x[0]===k)?.[1]||k)+': '+L2('vorher ','before ')+(T([].concat(o).join(', '))||'–')).join('; ')])}
 for(const [i,fill] of sheets.entries()){
  const [p]=await out.copyPages(src,[pno]);out.addPage(p);const d=new Sheet(out,p,g,f,annex,code)
  if(site!=='remscheid')d.site(kit,fill.es?.[0]?.no?.split('-')[0]);fill(d)
  for(const e of fill.es||[])if(left.has(e))extra(e)
  if(i===sheets.length-1)[...left].forEach(extra)
  more.push(...d.notes())
 }
 // Only if a sheet has more notes than free space
 if(more.length){
  const W=841.92,H=594.96,green=rgb(.008,.286,.188);let p,y,n=0
  const page=()=>{p=out.addPage([W,H]);n++;p.drawText(L2('Anlage zu ','Annex to ')+code+' · '+T(formOf(ids[0]).t),{x:28.5,y:H-40,size:15,font:f,color:green});p.drawText('Bella&Bona GmbH · '+kit.S+' '+kit.N+' · '+dmy(a)+(a===b?'':' – '+dmy(b))+' · '+L2('Seite ','Page ')+n,{x:28.5,y:H-54,size:8,font:f,color:rgb(.4,.45,.43)});p.drawLine({start:{x:28.5,y:H-61},end:{x:813.5,y:H-61},thickness:1.2,color:green});y=78}
  page();const t=new Sheet(out,p,{},f,[],code)
  more.forEach(i=>{const [k,v]=annex[i],kl=t.wrap(t.clean('['+(i+1)+'] '+k),8,205),vl=t.wrap(t.clean(v),8,555),h=Math.max(kl.length,vl.length)*10.5+6;if(y+h>H-30)page();kl.forEach((l,j)=>p.drawText(l,{x:28.5,y:H-y-j*10.5,size:8,font:f,color:green}));vl.forEach((l,j)=>p.drawText(l,{x:245,y:H-y-j*10.5,size:8,font:f,color:t.ink}));p.drawLine({start:{x:28.5,y:H-y-h+13},end:{x:813.5,y:H-y-h+13},thickness:.4,color:rgb(.62,.7,.66)});y+=h})
 }
 out.setTitle(code+' '+T(formOf(ids[0]).t));out.setProducer('BELLABONA HACCP Hub')
 return {bytes:await out.save(),name:only?.no?`${only.no}.pdf`:`${code}_${kit.S}_${a}${a===b?'':'_'+b}.pdf`}
}
async function savePdf(id,only){
 const b=document.querySelector(`[data-a="fpdf:${id}"]`);if(b){b.disabled=true}
 try{
  const {bytes,name}=await makePdf(id,only),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),l=document.createElement('a');l.href=url;l.download=name;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }finally{if(b)b.disabled=false}
}
/* Setup page: upload the two official files. Only the exact files that pdfmap.json was measured from are accepted. */
const pdfSetup=()=>`<h2>Official form PDFs</h2><p>Entries are printed onto these original pages. The files stay behind the login.</p><p>One upload is enough for all branches. Berlin prints as POT Potsdam, Munich as MUC Feldkirchen.</p>${[['de','Deutsch'],['en','English']].map(([k,t])=>`<div class="row line"><b>${t}</b><span>${s.setup.pdf?.[k]?tag('✓ '+esc(s.setup.pdf[k].n),'good'):tag('Missing','warnTag')}</span></div>`).join('')}<label>Choose the PDF files<input type=file id=pdffiles accept="application/pdf" multiple></label><span id=pdfstate aria-live=polite></span>`
document.addEventListener('change',e=>{if(e.target.id==='pdffiles')uploadPdf([...e.target.files]).catch(x=>error(x.message))})
async function uploadPdf(files){
 const {map}=await pdfTools();let n=0
 for(const file of files){
  const buf=await file.arrayBuffer(),sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(x=>x.toString(16).padStart(2,'0')).join(''),lang=Object.keys(map).find(l=>map[l].sha===sha)
  if(!lang)throw Error('This is a different version of the forms. The app only fits V16 draft v0.5 so far.')
  await hforms.setTemplate(lang,file.name.slice(0,80),buf);n++
 }
 if(n)await refresh()
}
