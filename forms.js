/* Online HACCP forms, V16 draft v0.5 (EN), site RSD. One entry = one line of the paper form.
   Field: [key, label, type, options, need]  need: 1 = needed to save, 2 = needed to complete.
   check(v) returns [level, text]: 'bad' = limit missed, F-06 needed; 'warn' = act now. */
const num=x=>x===''||x==null?null:Number(String(x).replace(',','.').replace('−','-'))
const has=x=>num(x)!==null
const mins=(a,b)=>{if(!a||!b)return null;const t=x=>+x.slice(0,2)*60+ +x.slice(3);return (t(b)-t(a)+1440)%1440}
const YN=['Yes','No'],SHIFT=['Early','Late','Night']
const NAME=['name','Your name','text',0,1],PROBE=['probe','Probe ID','text',0,1],ACT=['action','Action taken','area']
const later=(out,d,max,text)=>{if(d===null)return;if(d>720)out.push(['warn','Check the times: the order looks wrong.']);else if(d>max)out.push(['bad',text])}
const RECEIPT={'Minced meat':2,'Offal':3,'Poultry, meat preparations':4,'Fresh meat':7,'Dairy, delicatessen, cooked food':7,'Frozen':-18,'Eggs (cool and dry)':null,'Dry goods':null}
const UNIT={'General chilled':5,'Minced meat unit':2,'Offal unit':3,'Poultry, meat preparations, raw meat':4,'Freezer':-18,'Dry store':20}
const hotCold=(o,label,x,cold,release)=>{
 if(!has(x))return
 x=num(x)
 if(cold){if(x>7)o.push(['bad',label+' above 7 °C: discard.']);else if(x>5)o.push([release?'bad':'warn',label+' 5 to 7 °C: back to chill, re-probe within 30 min, release only at ≤ 5 °C.'])}
 else if(x<60)o.push(['bad',label+' below 60 °C: discard.']);else if(x<65)o.push([release?'bad':'warn',label+' 60.0 to 64.9 °C: one retry in a working warmer (15 to 30 min), then discard.'])
}
const list=(a,opts)=>a.map(([k,l])=>[k,l,'check',opts,2])
const notOK=(a,word,level,text)=>v=>a.filter(([k])=>v[k]===word).map(([,l])=>[level,l+': '+text])
const CLEAN=[['basin1','Hand-wash basins, shift start: water, soap, towels, disinfectant'],['basin2','Hand-wash basins, mid-shift'],['surfaces','Work surfaces, boards, knives (after use)'],['assembly','Assembly stations (before / after use)'],['floors','Floors, handles, doors, switches'],['dispatch','Dispatch tables, thermo boxes inside, hot plates'],['chillers','Chillers inside, seals (weekly)'],['coldroom','Cold room shelves and drains (weekly)'],['dishwasher','Dishwasher filters and interior, pot sink'],['waste','Waste bins and waste area'],['ovens','Combi steamers / ovens'],['vehicle','Vehicle cargo area']]
const WEEKLY=[['w1','Records complete: F-01 to F-08 complete, names and probe IDs present, limits met or action recorded'],['w2','Every deviation has an F-06 with root cause, none open longer than 5 working days'],['w3','F-02 or loggers: every unit measured, alarms answered within 30 min, no unit drifting'],['w4','F-04: cooling plan within chiller capacity, every batch with start, 60, 120 min and 6 h'],['w5','F-05 / F-10: end of cooking, consume-by, hot plate and logger trace per route present'],['w6','F-07 complete, hand sinks signed every shift, 3 areas checked visually'],['w7','Dry store ≤ 20 °C, dry, 15 cm floor clearance, no chemicals on food shelving'],['w8','Chillers: raw below, covered, dated, FIFO, thawing only in a chiller ≤ 4 °C'],['w9','Pests: visual check, bait plan and fly monitoring clear, contractor report current'],['w10','Staff: work clothing, hand hygiene, no open illness cases, jewellery removed'],['w11','F-08, F-11 daily label release and F-16 complete'],['w12r','Recurring deviation (same unit, dish, error)? If yes: which, action']]
const NOTE='Note: finding, evidence, action'
const withNotes=(a,opts)=>a.flatMap(([k,l])=>[[k,l,'check',opts,2],[k+'_n',NOTE,'text']])
const WEEKOK=WEEKLY.slice(0,11)
const HYG=[['h1','Work clothing clean, complete, worn only on site, hair cover'],['h2','Hands washed at shift start, after breaks, raw food and toilet'],['h3','No watches, rings, jewellery, artificial nails or visible nail polish'],['h4','Gloves changed between raw and ready-to-eat'],['h5','Hand-wash basins: warm water, soap, paper towels, disinfectant, accessible'],['h6','Wounds covered with coloured plaster plus glove, nobody with symptoms in the food area'],['h7','Eating, drinking, smoking, phones only outside production'],['h8','Visitors and technicians: coat, hair cover, visitor list'],['h9','Sneeze guards / cough etiquette, vomit clean-up kit complete'],['h10','Training status current for everyone present']]
const SIGNED=['F-01','F-02','F-03','F-04','F-05','F-07','F-08','F-10','F-16']

const FORMS=[
{id:'F-01',t:'Goods receiving',de:'Wareneingangskontrolle',cls:'OPRP 1',g:'Daily',
 limits:'Minced meat ≤ 2 °C · offal ≤ 3 °C · poultry, meat preparations ≤ 4 °C · fresh meat ≤ 7 °C · dairy, delicatessen, cooked food as labelled, max. 7 °C · frozen ≤ –18 °C, accepted to –15 °C only if hard frozen without thaw signs.',
 how:'At least one reading per product group, the warmest value counts. Probe between two packs. Into storage within 20 minutes. No delivery: save one "No delivery" entry. Rejected: do not unload, photo, inform the supplier the same day, F-06.',
 f:[['group','Product group','sel',[...Object.keys(RECEIPT),'No delivery today'],1],['supplier','Supplier','text',0,1],['note','Delivery note no.','text',0,1],['product','Product','text',0,1],['lot','Lot / best before','text',0,1],['batch','Internal batch (H8)','text',0,1],['temp','Product temperature °C','num',0,1],['probe','Probe ID','text',0,1],['pack','Packaging, odour, date OK','radio',YN,1],['vehicle','Vehicle OK','radio',YN,1],['hard','Hard frozen','radio',['Yes','No','–']],['result','Result','radio',['Accepted','Rejected'],1],ACT,NAME],
 skip:(v,k)=>v.group==='No delivery today'?k!=='group'&&k!=='name':['temp','probe'].includes(k)&&['Eggs (cool and dry)','Dry goods'].includes(v.group),
 label:v=>v.group==='No delivery today'?v.group:`${v.supplier} · ${v.product}`+(has(v.temp)?` · ${v.temp} °C`:''),
 check(v){const o=[],x=num(v.temp),l=RECEIPT[v.group];if(v.group==='No delivery today')return o
  if(x!==null&&v.group==='Frozen'){if(x>-15)o.push(['bad','Frozen above –15 °C: reject.']);else if(x>-18&&v.hard!=='Yes')o.push(['bad','Between –18 and –15 °C: only acceptable if hard frozen without thaw signs.'])}
  else if(x!==null&&l!=null&&x>l)o.push(['bad',`Above the ${l} °C limit: reject, not even for same-day production.`])
  if(v.pack==='No')o.push(['bad','Packaging, odour or date not OK.']);if(v.vehicle==='No')o.push(['bad','Vehicle not OK.']);if(v.result==='Rejected')o.push(['bad','Rejected delivery: F-06 needed.']);return o}},
{id:'F-02',t:'Storage temperatures',de:'Lagertemperaturen',cls:'OPRP 2',g:'Daily',need:['Early','Late'],
 limits:'General chilled ≤ 5 °C (target 2 °C) · minced meat unit ≤ 2 °C · offal ≤ 3 °C · poultry, meat preparations, raw meat ≤ 4 °C · freezer ≤ –18 °C · dry store ≤ 20 °C.',
 how:'Every unit twice a day, early and late, probe at the warmest point (top shelf near the door). Above the limit: re-check after 30 min, probe the product, move it, F-06. Raw product above its legal limit: blocked, usable only if the excursion was ≤ 2 h and ≤ 7 °C and it is cooked to ≥ 75 °C in the same shift, otherwise discard. Ready-to-eat above 7 °C for over 2 h or unknown: discard. Frozen above –15 °C: assess, never refreeze. Daily date check per unit.',
 f:[['shift','Reading','radio',['Early','Late'],1],['unit','Unit ID','text',0,1],['type','Unit type','sel',Object.keys(UNIT),1],['empty','Unit is empty','radio',['No','Yes'],1],['temp','Temperature °C','num',0,1],['recheck','Re-check after 30 min °C','num'],['product','Product temperature °C','num'],['probe','Probe ID','text',0,1],['dates','Dates in the unit checked','radio',YN,1],ACT,NAME],
 skip:(v,k)=>v.empty==='Yes'&&['temp','probe','dates'].includes(k),keep:['shift'],label:v=>`${v.shift} · ${v.unit} · `+(v.empty==='Yes'?'empty':v.temp+' °C'),
 check(v){const l=UNIT[v.type];return v.empty!=='Yes'&&has(v.temp)&&l!=null&&num(v.temp)>l?[['bad',`Above this unit's ${l} °C limit: re-check after 30 min, probe and move the product.`]]:[]}},
{id:'F-03',t:'Cooking and reheating',de:'Garen und Wiedererhitzen',cls:'CCP 1',g:'Daily',
 limits:'Core temperature ≥ 75 °C, two probe positions at the thickest point, the lower value counts. Reheating ≥ 75 °C, once only.',
 how:'Every batch of raw meat, poultry, egg dishes, rice, pasta and legumes. Reheat only bulk GN trays without starch whose last reading ≥ 60 °C is under 60 min old. Assembled bowls are never reheated. Below 75 °C: continue cooking and re-probe. Not reached after the second attempt: discard, check the oven, F-06. No reading, no release.',
 f:[['shift','Shift','radio',SHIFT,1],['dish','Dish / product','text',0,1],['batch','Batch / quantity','text',0,1],['mode','Type','radio',['Cooking','Reheating'],1],['equip','Equipment','text',0,1],['end','End of cooking (hot clock starts)','time',0,2],['read','Time of reading','time',0,1],['c1','Core 1 °C','num',0,1],['c2','Core 2 °C','num',0,1],['re','Re-check °C (lower value)','num'],['reT','Re-check time','time'],PROBE,['result','Result','radio',['OK','Continue cooking','Discarded'],1],ACT,NAME],
 keep:['shift'],label:v=>`${v.dish} · ${v.batch} · ${v.c1} / ${v.c2} °C`+(has(v.re)?' → '+v.re+' °C':''),open:v=>v.result==='Continue cooking',
 check(v){const o=[],a=[v.c1,v.c2].filter(has).map(num),m=a.length?Math.min(...a):null
  if(has(v.re)&&num(v.re)<75)o.push(['bad','Still below 75 °C after the second attempt: discard the batch, check the oven.'])
  else if(m!==null&&m<75&&!has(v.re))o.push([v.result==='OK'?'bad':'warn','Below 75 °C: continue cooking and re-probe. Do not release.'])
  if(v.result==='Discarded')o.push(['bad','Batch discarded: F-06 needed.']);return o}},
{id:'F-04',t:'Cooling log',de:'Abkühlprotokoll',cls:'CCP 2',g:'Daily',
 limits:'Cooling starts ≤ 30 min after end of cooking · core ≤ 7 °C within 120 min of leaving heat · then ≤ 5 °C within 6 h · cold-assembled bowls ≤ 5 °C within 2 h.',
 how:'Every cooked batch that is cooled. Blast chiller or ice bath with stirring only, trays ≤ 5 cm, never warm food into a fridge or cold room. Measure the core of the thickest tray. Above 7 °C at 120 min or above 5 °C at 6 h: discard, no rescue. Save now and continue the entry for the later readings.',
 f:[['shift','Shift','radio',SHIFT,1],['kind','Type','radio',['Cooked batch','Cold-assembled bowls'],1],['dish','Dish / product','text',0,1],['batch','Batch, kg, trays','text',0,1],['chiller','Chiller ID','text',0,1],['method','Method','radio',['Blast chiller','Ice bath'],1],['end','End of cooking','time',0,1],['start','Start of cooling','time',0,1],['c0','Start °C','num',0,1],['c60','60 min °C','num',0,2],['t120','120 min reading: time','time',0,2],['c120','120 min °C','num',0,2],['t6','6 h reading: time','time',0,2],['c6','6 h °C','num',0,2],PROBE,['result','Result','radio',['OK','Discarded'],2],ACT,NAME],
 skip:(v,k)=>v.kind==='Cold-assembled bowls'?['end','method','t6','c6','c60'].includes(k):v.result==='Discarded'&&['c60','t120','c120','t6','c6'].includes(k),
 keep:['shift'],label:v=>`${v.dish} · ${v.batch}`,due:v=>v.kind==='Cooked batch'&&v.end?[!has(v.c120)&&[120,'120 min reading'],!has(v.c6)&&[360,'6 h reading']].filter(Boolean)[0]:null,dueFrom:v=>v.end,
 check(v){const o=[],cold=v.kind==='Cold-assembled bowls'
  if(!cold){later(o,mins(v.end,v.start),30,'Cooling started more than 30 min after end of cooking.');const late=mins(v.end,v.t120);if(late>120&&late<=720)o.push(['warn','This reading is '+late+' min after end of cooking. It does not prove 7 °C within 120 min: ask the Kitchen Manager.'])
   if(has(v.c120)&&num(v.c120)>7)o.push(['bad','Above 7 °C at 120 min: discard, no rescue.']);if(has(v.c6)&&num(v.c6)>5)o.push(['bad','Above 5 °C at 6 h: discard, no rescue.'])}
  else if(has(v.c120)&&num(v.c120)>5)o.push(['bad','Cold-assembled bowls above 5 °C after 2 h: discard.'])
  if(v.result==='Discarded')o.push(['bad','Batch discarded: F-06 needed.']);return o}},
{id:'F-05',t:'Hot holding, dispatch and release',de:'Heißhaltung, Versandmessung und Freigabe',cls:'CCP 3',g:'Daily',
 limits:'Hot: release and dispatch ≥ 65 °C, critical ≥ 60 °C to the consume-by time, ≤ 3 h from end of cooking to consume-by. Cold: release and loading ≤ 5 °C, handover ≤ 7 °C.',
 how:'One bowl per dish type and wave plus the batch bowl from assembly. Hot plate in every hot box, ice packs in every cold box. Assembled bowls and starch dishes are never reheated. Nothing leaves the kitchen without release.',
 f:[['shift','Shift','radio',SHIFT,1],['wave','Wave','text',0,1],['dish','Dish / code','text',0,1],['hc','Hot or cold','radio',['Hot','Cold'],1],['end','End of cooking','time',0,1],['by','Consume-by (label)','time',0,1],['t1','Release: time','time',0,1],['c1','Release: °C','num',0,1],['bowl','Batch bowl °C','num',0,1],['t2','Dispatch at loading: time','time',0,2],['c2','Dispatch at loading: °C','num',0,2],['plate','Hot plate / ice pack in box','radio',YN,2],PROBE,['release','Released','radio',YN,2],ACT,['name','Releaser name','text',0,1]],
 skip:(v,k)=>v.hc==='Cold'&&k==='end'||v.release==='No'&&['t2','c2','plate'].includes(k),keep:['shift','wave'],label:v=>`Wave ${v.wave} · ${v.dish} · ${v.c1} °C`+(has(v.c2)?' → '+v.c2+' °C':''),
 check(v){const o=[],cold=v.hc==='Cold',r=v.release==='Yes';hotCold(o,'Release reading',v.c1,cold,r);hotCold(o,'Batch bowl',v.bowl,cold,r);hotCold(o,'Dispatch reading',v.c2,cold,r)
  if(!cold)later(o,mins(v.end,v.by),180,'More than 3 h from end of cooking to consume-by.')
  if(v.plate==='No')o.push(['warn','Add the hot plate or ice pack before the box leaves.']);if(v.release==='No')o.push(['bad','Not released: F-06 needed.']);return o}},
{id:'F-07',t:'Cleaning and disinfection',de:'Reinigung und Desinfektion',cls:'PRP 3',g:'Daily',
 limits:'No hand-sink sign-off at shift start, no production. Product, dose and contact time per Cleaning Product Guide V16.',
 how:'One entry per day: save it at shift start and continue it during the day. Remove debris, clean, rinse, disinfect, contact time, rinse where required, dry. Not in order: do not use it, clean and disinfect again. Ready-to-eat food had contact: Kitchen Manager assesses, F-06.',
 f:[...list(CLEAN,['Done','Not OK','Not due']).map(x=>x[0]==='basin1'?[...x.slice(0,4),1]:x),['notes','Notes, time of re-cleaning','area'],NAME],label:v=>CLEAN.filter(([k])=>v[k]==='Done').length+' of 12 areas done',check:notOK(CLEAN,'Not OK','warn','do not use, clean and disinfect again.')},
{id:'F-08A',t:'Thermometer: daily ice point',de:'Thermometer: Eispunkt täglich',cls:'PRP 10',g:'Daily',
 limits:'Every probe in use must read 0 °C ± 1 °C in ice water.',how:'At shift start: crushed ice, little water, 2 min, probe centred. Include vehicle probes. Out of tolerance: label "BLOCKED", use the reserve probe, review readings since the last good check, F-06.',
 f:[PROBE,['use','Used for','text'],['ice','Ice point °C','num',0,1],ACT,NAME],drop:['probe'],label:v=>`${v.probe} · ${v.ice} °C`,check:v=>has(v.ice)&&Math.abs(num(v.ice))>1?[['bad','Out of tolerance: block this probe and review readings since the last good check.']]:[]},
{id:'F-11B',t:'Daily label release',de:'Etikettenfreigabe',cls:'OPRP 3',g:'Daily',
 limits:'Labels are released by the Kitchen Manager before printing. Assembly checks label = dish for every batch.',how:'Deviation before dispatch: block the batch, correct label, menu or app, or remake the dish, F-06. After dispatch: inform Kitchen Manager, site lead and HACCP lead at once, call the clients, recall the dish.',
 f:[['time','Labels released at','time',0,1],['match','Label = dish checked (assembly)','radio',YN,2],ACT,NAME],label:v=>'Released '+v.time,check:v=>v.match==='No'?[['bad','Label does not match the dish: block the batch.']]:[]},
{id:'F-10',t:'Transport and handover',de:'Transport und Übergabe',cls:'CCP 3',g:'Daily',
 limits:'Reference bowl at handover: hot ≥ 60 °C (target ≥ 65 °C), cold ≤ 7 °C, read in every box.',how:'Top layer at the lid edge of the box packed first. Hot plate in every hot box, ice packs in every cold box, no pre-heating of the box. Hot routes only after validation. Below limit: do not hand over or take back and discard, call the Kitchen Manager, F-06, look back on boxes already delivered, Art. 19 check.',
 f:[['vehicle','Vehicle','text',0,1],['route','Route / driver','text',0,1],['load','Loading time','time',0,1],['plate','Hot plate / ice pack in every box','radio',YN,1],['logger','Logger trace attached','radio',YN,2],['client','Client / box no.','text',0,2],['hand','Handover time','time',0,2],['min','Route minutes','num'],['hot','Reference bowl hot °C','num'],['cold','Reference bowl cold °C','num'],['probe','Probe ID','text',0,2],['result','Result','radio',['OK','Taken back'],2],ACT,NAME],
 keep:['vehicle','route','load'],label:v=>`${v.route} · ${v.client||'on the way'}`+(has(v.hot)?` · hot ${v.hot} °C`:'')+(has(v.cold)?` · cold ${v.cold} °C`:''),extra:v=>!has(v.hot)&&!has(v.cold)&&'a hot or cold reference bowl reading',
 check(v){const o=[];if(has(v.hot)){if(num(v.hot)<60)o.push(['bad','Hot bowl below 60 °C: do not hand over, call the Kitchen Manager.']);else if(num(v.hot)<65)o.push(['warn','Below the 65 °C target, still within the limit.'])}
  if(has(v.cold)&&num(v.cold)>7)o.push(['bad','Cold bowl above 7 °C: do not hand over, call the Kitchen Manager.']);if(v.plate==='No')o.push(['warn','Hot plate or ice pack missing.']);if(v.result==='Taken back')o.push(['bad','Box taken back: F-06 needed.']);return o}},
{id:'F-16',t:'Retained samples',de:'Rückstellproben',cls:'PRP 14',g:'Daily',
 limits:'About 100 g per component, ≤ –18 °C, kept 7 days.',how:'Every component per production day and every event dish from about 50 guests, in a clean sealed bag with date, component, batch and sample number. The entry stays open until the disposal is signed off. Complaint or suspected case: block the sample, do not discard, inform the HACCP lead.',
 f:[['comp','Component / dish','text',0,1],['batch','Internal batch','text',0,1],['end','End of cooking / assembly','time',0,1],['no','Sample no.','text',0,1],['qty','Quantity g','num',0,1],['freezer','Freezer ID','text',0,1],['temp','Freezer °C','num',0,1],['stored','Stored at','time',0,1],['disc','Discarded on (after 7 days)','date',0,2],['discBy','Discarded by','text',0,2],['remark','Remark','area'],NAME],
 keep:['freezer','temp'],label:v=>`${v.no} · ${v.comp}`,dueDays:7,dueText:'discard sample',check:v=>has(v.temp)&&num(v.temp)>-15?[['bad','Freezer above –15 °C.']]:has(v.temp)&&num(v.temp)>-18?[['warn','Freezer above –18 °C.']]:[]},
{id:'F-09',mgr:1,t:'Weekly verification',de:'Wöchentliche Verifizierung',cls:'Kitchen Manager',g:'Weekly',
 limits:'At least three checks observed on site with an evidence note.',how:'On "No": concrete finding, action and deadline, F-06 if safety relevant. Missing records are not filled in afterwards, they are a deviation.',
 f:[['dry','Dry store °C','num',0,2],...withNotes(WEEKLY,['Yes','No','n.a.']),['find','Other notes','area'],NAME],label:v=>WEEKOK.filter(([k])=>v[k]==='Yes').length+(v.w12r==='No'?1:0)+' of 12 in order',extra:v=>WEEKLY.filter(([k])=>v[k+'_n']).length<3&&'at least three evidence notes',
 check:v=>[...notOK(WEEKOK,'No','warn','write finding, action and deadline.')(v),...(v.w12r==='Yes'?[['warn','Recurring deviation: write which one and the action.']]:[]),...(has(v.dry)&&num(v.dry)>20?[['bad','Dry store above 20 °C.']]:[])]},
{id:'F-11A',t:'Weekly allergen check',de:'Allergen-Wochencheck',cls:'OPRP 3',g:'Weekly',
 limits:'For every dish: recipe, ingredients used, menu PDF, label and ordering app match (14 allergens). Oats = gluten.',how:'Before the first production day. "GF" only where Reg. (EU) 828/2014 is met. Allergen-free first, separate boards and containers, clean in between.',
 f:[['week','Menu week','text',0,1],['pdf','Menu PDF version','text',0,1],['dish','Dish / code','text',0,1],['all','Declared allergens','text',0,1],['recipe','Recipe and ingredients incl. substitutes checked','radio',YN,1],['app','Ordering app allergen data checked','radio',YN,1],['claims','GF / VG / VEGAN claims correct','radio',YN,1],['action','Deviation / fix before production','area'],NAME],
 keep:['week','pdf'],label:v=>`Week ${v.week} · ${v.dish}`,check:v=>['recipe','app','claims'].some(k=>v[k]==='No')?[['bad','Allergen data does not match: fix before production.']]:[]},
{id:'F-17',t:'Listeria environmental sampling',de:'Listeria-Umgebungsproben',cls:'Verification',g:'Weekly',
 limits:'At least 10 points per session, 2 to 3 h into production, before cleaning.',how:'One entry per point. Non-contact surface positive: deep clean, root cause, 3 negative re-swabs. Food-contact surface positive: clean and disinfect at once, 5 product tests, look-back, Art. 19 check if L. monocytogenes is confirmed. The entry stays open until the lab result is in.',
 f:[['map','Zone map version','text',0,1],['lab','Lab / order no.','text',0,1],['point','Point no.','text',0,1],['loc','Location / surface','text',0,1],['zone','Zone','radio',['1 contact','2 near','3 far'],1],['time','Time','time',0,1],['sample','Lab sample no.','text',0,1],['result','Result','radio',['Negative','Listeria spp.','L. monocytogenes'],2],ACT,NAME],
 keep:['map','lab'],label:v=>`Point ${v.point} · ${v.loc}`+(v.result?' · '+v.result:''),check:v=>v.result&&v.result!=='Negative'?[['bad','Positive sample: F-06, closed by the HACCP lead.']]:[]},
{id:'CHK-W',mgr:1,t:'Weekly sheet sign-off',de:'Wöchentliche Prüfung je Formular',cls:'Kitchen Manager',g:'Weekly',limits:'The weekly signature at the bottom of each sheet.',how:'One entry per form and week.',
 f:[['form','Form','sel',SIGNED,1],['week','Week no.','text',0,1],['complete','Complete','radio',YN,1],['dev','Deviations with action and F-06','radio',['Yes','n.a.'],1],['nos','F-06 numbers','text'],NAME],keep:['week'],label:v=>`${v.form} · week ${v.week}`,check:v=>v.complete==='No'?[['bad','Missing record: treat it as a deviation.']]:[]},
{id:'F-08B',t:'Thermometer: monthly calibration',de:'Kalibrierung monatlich',cls:'PRP 10',g:'Monthly',
 limits:'Probe: ice point 0 °C ± 1 °C and about 70 °C ± 1 °C against the reference. Infrared ± 2 °C against the probe.',how:'Reference thermometer with yearly certificate. Fixed displays and loggers against the reference at the warmest point. Out of tolerance: block it and use the reserve probe.',
 f:[['probe','Device ID','text',0,1],['type','Type','radio',['Probe','IR','Fixed','Logger'],1],['ice','Ice point °C','num'],['hot','Device reading °C','num',0,1],['ref','Reference reading °C','num',0,1],['refId','Reference ID','text',0,1],['result','Result','radio',['OK','Blocked'],1],ACT,NAME],
 drop:['probe'],keep:['refId'],label:v=>`${v.probe} · ${v.result}`,extra:v=>v.type==='Probe'&&!has(v.ice)&&'the ice point',
 check(v){const o=[],t={Probe:1,IR:2}[v.type];if(v.type==='Probe'&&has(v.ice)&&Math.abs(num(v.ice))>1)o.push(['bad','Ice point out of tolerance.']);if(t&&has(v.hot)&&has(v.ref)&&Math.round(Math.abs(num(v.hot)-num(v.ref))*100)/100>t)o.push(['bad',`More than ${t} °C from the reference.`]);if(v.result==='Blocked')o.push(['bad','Device blocked: F-06 needed.']);return o}},
{id:'F-13',mgr:1,t:'Personal hygiene audit',de:'Audit persönliche Hygiene',cls:'PRP 5',g:'Monthly',
 limits:'Monthly, unannounced, on a production day, at least every second month on the night shift.',how:'Write area and time, never a person\'s name or a diagnosis. "No" at a food-contact point: correct at once, instruct the same day, F-06 on repeat.',
 f:[['shift','Shift','radio',SHIFT,1],['people','People present (number)','num',0,1],...withNotes(HYG,['Met','Partly','No']),['obs','Other notes','area'],['name','Auditor name','text',0,1]],label:v=>HYG.filter(([k])=>v[k]==='Met').length+' of 10 met',check:notOK(HYG,'No','warn','correct at once.')},
{id:'CHK-M',mgr:1,t:'Monthly HACCP audit',de:'Monatliches Audit',cls:'HACCP lead',g:'Monthly',limits:'The monthly audit line of the HACCP lead on each sheet.',how:'One entry per form and month.',
 f:[['form','Form','sel',[...SIGNED,'F-09'],1],['month','Month','month',0,1],['result','Result','radio',['In order','Open points'],1],['open','Open points','area'],NAME],keep:['month'],label:v=>`${v.form} · ${v.month} · ${v.result}`,check:()=>[]},
{id:'F-06',t:'Deviation and corrective action',de:'Abweichungs- und Korrekturmaßnahmenbericht',cls:'All',g:'When it happens',
 limits:'Close within 5 working days. No root cause, no closure. Unknown value, duration or untrusted probe: product stays blocked, in doubt discard.',
 how:'Open one for every missed limit, disposal, rejected delivery, equipment or probe failure, missing record, allergen, foreign-body or pest finding, handover below limit and safety or temperature complaint. Critical = CCP limit breached, product delivered or Art. 19 assessed.',
 f:[['when','Time of deviation','time',0,1],['critical','Critical?','radio',YN,1],['ref','Form / line reference','text',0,1],['process','Process affected','sel',['Receiving','Storage','Cooking','Cooling','Assembly','Hot holding / dispatch','Transport / handover','Cleaning','Allergen / label','Pests','Equipment / probe','Missing record','Catering','Other'],1],['desc','Description','area',0,1],['actual','Actual value','text'],['limit','Limit','text'],['dur','Duration','radio',['Known','Unknown'],1],['hours','Duration in hours','num'],['probe','Probe ID','text'],['product','Product / equipment, quantity, batch, clients (H8)','area',0,1],['contain','Immediate containment','multi',['Product blocked','Moved','Box taken back','Production stopped','Delivery rejected','Route closed'],1],['decision','Kitchen Manager decision','sel',['Released','Cook immediately','Discarded','Returned to supplier'],2],['reason','Reason / quantity','text',0,2],['cause','Root cause','sel',['Equipment','Load / capacity','Training','Procedure','Supplier','Route / box'],2],['fix','Corrective action','area',0,2],['site','Site lead informed at','time',0,2],['lead','HACCP lead informed at','time',0,2],['art','Art. 19 criteria','radio',['Not met','Met'],2],['auth','Authority informed at','time'],['clients','Clients informed','radio',['Yes','n.a.'],2],['name','Found by (your name)','text',0,1],['km','Kitchen Manager','text',0,2],['eff','Effective','radio',['Yes','No, new F-06'],2],['closed','Closed by site lead','text',0,2],['closedLead','Closed by HACCP lead (critical only)','text']],
 label:v=>`${v.process} · ${v.desc}`,extra:v=>v.critical==='Yes'&&!v.closedLead?'closure by the HACCP lead':v.art==='Met'&&!v.auth&&'the time the authority was informed',work:5,
 check:v=>v.art==='Met'&&!v.auth?[['warn','Art. 19 criteria met: inform the authority now.']]:[]},
{id:'F-15A',t:'Catering event checklist',de:'Catering-Veranstaltungsblatt',cls:'Catering',g:'When it happens',limits:'Hot holding ≥ 65 °C before filling, chiller / cooling plates ≤ 7 °C.',how:'Save before departure and continue on site.',
 f:[['client','Client / venue','text',0,1],['guests','Guests','num',0,1],['start','Service start','time',0,1],['end','Service end','time',0,2],['load','Loading time','time',0,1],['before','Before departure','multi',['Event flow diagram present','Venue check done','Hot plates / ice packs in boxes','Allergen cards printed','Retained samples taken (F-16)'],1],['site','On site','multi',['Hand-wash facility available','Chiller / cooling plates ≤ 7 °C','Chafing / hot holding ≥ 65 °C before filling','Sneeze guards, utensils per dish'],2],['clear','Clear-down','multi',['Leftovers discarded, nothing back to stock','Equipment cleaned (F-07)','Deviations on F-06'],2],['done','End time','time',0,2],['name','Catering lead','text',0,1]],label:v=>`${v.client} · ${v.guests} guests`,check:()=>[]},
{id:'F-15B',t:'Catering display temperatures',de:'Catering: Temperaturen am Buffet',cls:'Catering',g:'When it happens',
 limits:'Hot ≥ 65 °C on arrival, below 60 °C discard, probe every 60 min · cold ≤ 7 °C · ≤ 2 h on display and ≤ 3 h from end of cooking, whichever comes first.',how:'One entry per dish or insert. 60.0 to 64.9 °C: one re-probe within 30 min, otherwise discard. Displayed food never returns to stock.',
 f:[['client','Client / venue','text',0,1],['dish','Dish / insert','text',0,1],['hc','Hot or cold','radio',['Hot','Cold'],1],['end','End of cooking','time',0,1],['arr','Arrival time','time',0,1],['c0','Arrival °C','num',0,1],['c60','+60 min °C','num'],['c120','+120 min °C','num'],['fin','Service end time','time',0,2],PROBE,['result','Result','radio',['OK','Discarded'],2],ACT,NAME],
 skip:(v,k)=>v.hc==='Cold'&&k==='end',keep:['client','arr'],label:v=>`${v.client} · ${v.dish} · ${v.c0} °C`,
 check(v){const o=[];for(const [k,l] of [['c0','Arrival'],['c60','+60 min'],['c120','+120 min']])if(has(v[k])){const x=num(v[k]);if(v.hc==='Cold'){if(x>7)o.push(['bad',l+' above 7 °C: discard.'])}else if(x<60)o.push(['bad',l+' below 60 °C: discard.']);else if(x<65)o.push(['warn',l+' 60.0 to 64.9 °C: one re-probe within 30 min, otherwise discard.'])}
  later(o,mins(v.arr,v.fin),120,'More than 2 h on display: discard.');if(v.hc!=='Cold')later(o,mins(v.end,v.fin),180,'More than 3 h from end of cooking: discard.');if(v.result==='Discarded')o.push(['bad','Discarded: F-06 needed.']);return o}}
]
const PAPER=[['F-12','Training and instruction register','staff names and certificates'],['F-14','Illness and return to work','health data']]
const formOf=id=>FORMS.find(f=>f.id===id)

// Status is worked out again from the merged values when an entry is continued
window.formState=(id,v)=>({open:openNow(formOf(id),v),bad:formOf(id).check(v).some(x=>x[0]==='bad')})

/* ---------- screens ---------- */
let formId=null,period='Day',entry=null,formBusy=false
const dayAdd=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function span(){
 if(period==='Week'){const w=(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;return [dayAdd(date,-w),dayAdd(date,6-w)]}
 if(period==='Month'){const n=dayAdd(date.slice(0,8)+'28',4);return [date.slice(0,8)+'01',dayAdd(n.slice(0,8)+'01',-1)]}
 return [date,date]
}
const problems=e=>formOf(e.form).check(e.values||{}).filter(x=>x[0]==='bad')
const openNow=(f,v)=>missing(f,v,2).length>0||!!f.open?.(v)
function missing(f,v,level){
 const m=f.f.filter(([k,,t,,need])=>need&&need<=level&&!f.skip?.(v,k)&&(v[k]==null||v[k]===''||t==='multi'&&!v[k].length)).map(x=>x[1])
 const x=level===2&&f.extra?.(v);return x?[...m,x]:m
}
function dueText(e){
 const f=formOf(e.form),v=e.values
 if(f.dueDays)return dayAdd(e.day,f.dueDays)<=s.today?'Due now: '+f.dueText:'Due '+dayAdd(e.day,f.dueDays)+': '+f.dueText
 if(f.work){let d=e.day,n=f.work;while(n){d=dayAdd(d,1);if(![0,6].includes(new Date(d+'T12:00:00Z').getUTCDay()))n--}return (d<s.today?'OVERDUE, close by ':'Close by ')+d}
 const x=f.due?.(v);if(!x)return ''
 const t=f.dueFrom(v),m=(+t.slice(0,2)*60+ +t.slice(3)+x[0])%1440
 return x[1]+' due '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
function entryLine(e){
 const f=formOf(e.form),bad=problems(e)
 return `<div class="row line"><div><small>${esc(e.form)} · ${e.pending?tag('Not sent yet','warnTag'):'#'+e.id} · ${clock(e.stamp)} · ${esc(e.values.name||'')}</small><br><b>${esc((e.no?e.no+' · ':'')+f.label(e.values))}</b><br>${e.open?tag('Open','warnTag')+' '+esc(dueText(e)):tag('Complete','good')} ${bad.length?e.f06?tag(esc(e.f06),'bad'):tag('F-06 needed','bad'):''}${e.edits?' <small>Changed '+e.edits+'×</small>':''}</div>${bad.length&&!e.f06&&f.id!=='F-06'?btn('Open F-06','fdev:'+ref3(e),'pink'):''}${e.form==='F-06'&&!e.pending?btn('PDF','fpdfone:'+ref3(e)):''}${btn(e.open?'Continue':'View / correct','fedit:'+ref3(e),e.open?'primary':'')}</div>`
}
const ref3=e=>[e.day,e.form,e.id].join('/')
async function formsPage(el){
 const id=formId,day=date
 if(!id){
  const [all,todo]=await Promise.all([hforms.day(day),hforms.todo()])
  if(page!=='Forms'||formId)return
  const card=f=>{
   const es=all.filter(e=>e.form===f.id),got=new Set(es.map(e=>e.values.shift)),bad=es.filter(e=>problems(e).length&&!e.f06).length
   const st=f.need?f.need.map(x=>x+(got.has(x)?' ✓':' –')).join(' · '):es.length+(es.length===1?' entry':' entries')
   const ok=f.need?f.need.every(x=>got.has(x)):es.length>0
   return btn(`<div class=row><small>${f.id} · ${f.cls}</small></div><h3>${f.t}</h3>${LANG==='de'?'':'<p class=muted>'+f.de+'</p>'}<div class=row>${tag(st,ok?'good':'')}${bad?tag('F-06 needed','bad'):''}</div>`,'form:'+f.id,'card')
  }
  el.innerHTML=`<h1>HACCP forms</h1><div class=draft><b>V16 draft v0.5 (EN), written for site RSD Remscheid.</b> Not in force until the Managing Director signs V16. Until then ICO-001 applies.${currentSite()==='remscheid'?'':' <span>Here with the code and address of this kitchen.</span>'}</div>`+
   (todo.length?`<h2>To finish · ${todo.length}</h2>`+todo.map(entryLine).join(''):'')+
   ['Daily','Weekly','Monthly','When it happens'].map(g=>`<h2>${g}</h2><div class=grid>${FORMS.filter(f=>f.g===g&&(m||!f.mgr)).map(card).join('')}</div>`).join('')+
   `<h2>Paper only for now</h2>${PAPER.map(([c,t,w])=>`<div class=line><b>${c} · <span>${t}</span></b><br><span>Stays on paper for now</span> (<span>${w}</span>).</div>`).join('')}`
  return
 }
 const f=formOf(id),[a,b]=span(),es=await hforms.range(id,a,b)
 if(page!=='Forms'||formId!==id)return
 el.innerHTML=btn('All forms','tab:Forms')+`<h1>${f.id.startsWith('CHK')?'':f.id+' · '}${f.t}</h1><p>${LANG==='de'?'':f.de+' · '}${f.cls}</p><div class=check><small>LIMITS</small><p>${f.limits}</p></div><details><summary>How to fill in</summary><p>${f.how}</p></details>
 <div class="row hide" style="margin:16px 0">${date===s.today?(id==='F-02'?btn('Fridge round: all units','fround','primary'):'')+btn('+ New entry','fnew:'+id,id==='F-02'?'':'primary'):'<small>New entries only for today. A missing record is a deviation, not filled in later.</small>'}<span class=push></span>${['Day','Week','Month'].map(p=>btn(p,'fperiod:'+p,p===period?'on':'')).join('')}${!es.length?'':PDF_PAGE[id]?btn('Download PDF','fpdf:'+id):btn('Print list','print')}</div>
 <p><b>${a===b?a:a+' to '+b}</b> · ${es.length} ${es.length===1?'entry':'entries'}</p><div class=screen>${es.map(entryLine).join('')||'<p>No entries.</p>'}</div>
 <table class=sheet><thead><tr><th>Date</th>${id==='F-06'?'<th>No.</th>':''}${f.f.map(x=>'<th>'+esc(x[1])+'</th>').join('')}<th>Status</th><th>F-06</th></tr></thead><tbody>${es.map(e=>`<tr><td>${e.day}</td>${id==='F-06'?'<td>'+esc(e.no)+'</td>':''}${f.f.map(([k])=>'<td>'+esc([].concat(e.values[k]??'').join(', '))+'</td>').join('')}<td>${e.open?'Open':'Complete'}</td><td>${esc(e.f06||(problems(e).length&&id!=='F-06'?'MISSING':''))}</td></tr>`).join('')}</tbody></table>`
}
function field([k,label,type,opts,need],v){
 const x=v[k]??'',n=need?' <i>'+(need===1?'*':'(to complete)')+'</i>':'',id='x-'+k
 if(type==='radio'||type==='check'||type==='multi')return `<fieldset data-k="${k}"><legend>${esc(label)}${n}</legend>${opts.map(o=>`<label><input type=${type==='multi'?'checkbox':'radio'} name="${k}" value="${esc(o)}" ${[].concat(x).includes(o)?'checked':''}><span>${esc(o)}</span></label>`).join('')}</fieldset>`
 const inner=type==='sel'?`<select id="${id}" name="${k}"><option value="">Choose…</option>${opts.map(o=>`<option value="${esc(o)}" ${o===x?'selected':''}>${esc(o)}</option>`).join('')}</select>`
  :type==='area'?`<textarea id="${id}" name="${k}" rows=2>${esc(x)}</textarea>`
  :type==='num'?`<span class=numrow><input id="${id}" name="${k}" inputmode=decimal autocomplete=off value="${esc(x)}"><button type=button data-a="fsign:${k}" aria-label="Plus or minus">±</button></span>`
  :type==='time'?`<span class=numrow><input id="${id}" name="${k}" type=time value="${esc(x)}"><button type=button data-a="fnow:${k}">Now</button></span>`
  :`<input id="${id}" name="${k}" type=${type} autocomplete=off value="${esc(x)}">`+(k in PICK?`<div class=chips data-pick="${k}"></div>`:'')
 return `<div data-k="${k}"><label for="${id}">${esc(label)}${n}</label>${inner}</div>`
}
const remember=v=>{try{const old=JSON.parse(localStorage.hforms||'{}');if(v.probe)old.probe=v.probe;localStorage.hforms=JSON.stringify(old)}catch{}}
const recall=f=>{try{const o=JSON.parse(localStorage.hforms||'{}');return {name:ME.name,...(o.probe&&!f.drop?.includes('probe')&&f.f.some(x=>x[0]==='probe')?{probe:o.probe}:{})}}catch{return {name:ME.name}}}
function entryForm(e){
 entry=e;const f=formOf(e.form),fix=e.id&&!e.open
 modal.className='hform'
 modal.innerHTML=`<form id=hform novalidate><div class=row><h2>${f.t}${e.no?' · '+esc(e.no):''}</h2>${btn('Close','close','push')}</div><div class=check><small>LIMITS</small><p>${f.limits}</p></div>${f.f.map(x=>field(x,e.values)).join('')}
 ${fix?'<div data-k=_why><label for=x-why>Reason for the correction <i>*</i></label><input id=x-why name=_why></div>':''}
 <div id=alerts aria-live=polite></div><p id=warn role=alert></p><div class="row sticky">${e.id?'':'<button name=go value=more>Save + next line</button>'}<button class=primary name=go value=save>Save</button></div>
 ${e.history?`<details><summary>Earlier versions</summary>${Object.values(e.history).map(h=>`<div class=line><small>${clock(h.stamp)} · ${esc(h.why||'continued')}</small><br>${f.f.filter(([k])=>k in h.old).map(([k,l])=>esc(l)+': '+esc([].concat(h.old[k]).join(', ')||'empty')).join('<br>')}</div>`).join('')}</details>`:''}</form>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;formLive();document.querySelectorAll('#hform [data-pick]').forEach(x=>chips(x.dataset.pick))
}
function formValues(){
 const f=formOf(entry.form),d=new FormData($('hform')),v={}
 for(const [k,,t] of f.f)v[k]=t==='multi'?d.getAll(k):String(d.get(k)??'').trim()
 return v
}
function formLive(){
 const f=formOf(entry.form),v=formValues()
 document.querySelectorAll('#hform [data-k]').forEach(x=>{x.hidden=!!f.skip?.(v,x.dataset.k)})
 for(const k in v)if(f.skip?.(v,k))v[k]=Array.isArray(v[k])?[]:''
 $('alerts').innerHTML=f.check(v).map(([l,t])=>`<div class="alert ${l}">${l==='bad'?'<b>F-06 needed.</b> ':''}${esc(t)}</div>`).join('')
 return v
}
document.addEventListener('input',e=>{const f=e.target.form?.id;if(f==='hform'){formLive();if(PICK[e.target.name]!==undefined)chips(e.target.name)}if(f==='rform')roundLive()})
// Pick lists: this branch's setup list first, then what was used last on this device
const PICK={unit:'units',freezer:'units',probe:'probes',supplier:'suppliers',dish:'dishes',comp:'dishes',chiller:'equipment',equip:'equipment',vehicle:'',route:'',client:'',lab:''}
const setupList=kind=>Object.entries(s.setup[kind]||{}).map(([id,x])=>({id,...x})).sort((a,b)=>(b.top?1:0)-(a.top?1:0)||a.n.localeCompare(b.n,'de',{numeric:true}))
const used=()=>{try{return JSON.parse(localStorage.hused||'{}')}catch{return {}}}
function noteUsed(v,f){const u=used(),b=currentSite();for(const k in PICK)if(typeof v[k]==='string'&&v[k]&&(!f||f.f.some(x=>x[0]===k&&x[2]==='text'))){const key=b+'/'+(PICK[k]||k);u[key]=[v[k],...(u[key]||[]).filter(x=>x!==v[k])].slice(0,12)}try{localStorage.hused=JSON.stringify(u)}catch{}}
function picks(k,typed){
 const kind=PICK[k],all=kind?setupList(kind).filter(x=>k!=='freezer'||x.t==='Freezer'):[],known=new Set(all.map(x=>x.n))
 const names=[...all.filter(x=>x.top).map(x=>x.n),...(used()[currentSite()+'/'+(kind||k)]||[]).filter(n=>k!=='freezer'||known.has(n)||!all.length),...all.map(x=>x.n)]
 const q=typed.toLowerCase().trim();return [...new Set(names)].filter(n=>!q||n.toLowerCase().includes(q)).slice(0,q?8:12)
}
function chips(k){
 const box=document.querySelector(`#hform [data-pick="${k}"]`);if(!box)return
 const v=$('x-'+k).value
 box.innerHTML=picks(k,v).filter(n=>n!==v.trim()).map(n=>btn(esc(n),'fpick:'+k+'/'+esc(n))).join('')
}
const hour=()=>+new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit'}).slice(0,2)
const nowTime=()=>new Date().toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})
const starting=f=>{const x=f.f.find(x=>x[0]==='shift'),h=hour();return {...recall(f),...(f.f.some(x=>x[0]==='week')?{week:String(isoWeek(s.today))}:{}),...(f.f.some(x=>x[0]==='month')?{month:s.today.slice(0,7)}:{}),...(x?{shift:h<5||h>=22?(x[3].includes('Night')?'Night':'Late'):h<14?'Early':'Late'}:{})}}
async function saveForm(next){
 if(formBusy)return
 const e=entry,f=formOf(e.form),v=formLive(),why=$('x-why')?.value.trim()
 for(const [k,l,t] of f.f)if(t==='num'&&v[k]!==''&&!Number.isFinite(num(v[k])))throw Error(l+': please enter a number.')
 const m=missing(f,v,1);if(m.length)throw Error('Please fill in: '+m.join('; '))
 if(e.id&&!e.open&&!why)throw Error('Please give the reason for the correction.')
 formBusy=true
 try{
  const open=openNow(f,v),bad=f.check(v).some(x=>x[0]==='bad')
  const saved=await hforms.save(e,v,{open,bad,why});remember(v);noteUsed(v,f)
  if(next&&!bad){entryForm({form:f.id,values:{...recall(f),...Object.fromEntries((f.keep||[]).map(k=>[k,v[k]]))}});$('alerts').innerHTML='<div class="alert ok">Saved. Next line:</div>'}
  else if(bad&&!saved.f06&&f.id!=='F-06'){
   modal.className='';modal.innerHTML=`<h2>Saved. A limit was missed.</h2>${f.check(v).filter(x=>x[0]==='bad').map(x=>`<div class="alert bad">${esc(x[1])}</div>`).join('')}<p>This needs a deviation report.</p><div class=row>${btn('Later','close')}${btn('Open F-06 now','fdev:'+ref3(saved),'primary')}</div>`
  }else modal.close()
  await refresh()
 }finally{formBusy=false}
}
async function formAct(act,k){
 if(act==='form'){window.scrollTo(0,0);formId=k;return refresh()}
 if(act==='fperiod'){period=k;return refresh()}
 if(act==='fnew')return entryForm({form:k,values:starting(formOf(k))})
 if(act==='fround')return round()
 if(act==='fpdf')return savePdf(k)
 if(act==='fpdfone')return savePdf('F-06',await hforms.one(k))
 if(act==='fnow'){$('x-'+k).value=nowTime();return formLive()}
 if(act==='fpick'){const i=k.indexOf('/'),name=k.slice(0,i),v=k.slice(i+1);$('x-'+name).value=v;const u=name==='unit'&&setupList('units').find(x=>x.n===v);if(u&&$('x-type'))$('x-type').value=u.t;formLive();return chips(name)}
 if(act==='fsign'){const i=$('x-'+k),x=i.value.trim();i.value=/^[-−]/.test(x)?x.slice(1):'-'+x;i.focus();return formLive()}
 const e=await hforms.one(k);if(!e)throw Error('Entry not found.')
 if(act==='fedit')return entryForm(e)
 const f=formOf(e.form),t=nowTime()
 const P={'F-01':'Receiving','F-02':'Storage','F-03':'Cooking','F-04':'Cooling','F-05':'Hot holding / dispatch','F-08A':'Equipment / probe','F-08B':'Equipment / probe','F-10':'Transport / handover','F-11A':'Allergen / label','F-11B':'Allergen / label','F-15B':'Catering','CHK-W':'Missing record'}
 entryForm({form:'F-06',source:k,values:{...recall(formOf('F-06')),when:t,ref:e.pending?e.form+' · '+f.label(e.values):e.form+' #'+e.id,process:P[e.form]||'Other',critical:f.cls.startsWith('CCP')?'Yes':'',desc:problems(e).map(x=>x[1]).join(' '),product:f.label(e.values),probe:e.values.probe||''}})
}
