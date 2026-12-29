/* HACCP Hub data layer: email and password sign-in + Firebase Realtime Database.
   /haccp/users/{uid}              name, email, role, branch, active
   /haccp/sites/{branch}/...       every branch keeps its own records:
     events/{day}/{id}  shift records        open/{id}     unresolved issues     photos/{id}, plans/{clip}
     forms/{day}/{form}/{id}  HACCP forms    formsTodo     unfinished or F-06 missing
     plans/setup  fridges, probes, suppliers, dishes, equipment (managers write, branch reads)
     assign/{id}  tasks given to people      assignDone/{day}/{id}               seq, formSeq, f06Seq  counters
   /haccp-videos/data/{id}         MP4 as base64
   Who may read and write what is enforced by database.rules.json, published in Firebase. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js'
import { getDatabase, ref, get, update, onValue, runTransaction, push } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js'
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword, deleteUser, setPersistence, inMemoryPersistence, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js'

const config = {
  apiKey: 'AIzaSyBUnQgO6BS3F4Hl8Oj6S9iu0exGaLZgNbI',
  authDomain: 'quality-control-24.firebaseapp.com',
  databaseURL: 'https://quality-control-24-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'quality-control-24',
  appId: '1:708146875113:web:a318755bce78ef99ffbe78'
}
// Own app name, so signing in here never signs the dish check app out on the same device
const app = initializeApp(config, 'haccp')
const db = getDatabase(app), auth = getAuth(app)

const SITES = window.SITES = { remscheid: ['Remscheid', 'RSD'], berlin: ['Berlin', 'POT'], munich: ['Munich', 'MUC'] }
let site = null, S = ''
const live = async path => (await get(ref(db, path))).val()
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' })

// ---- Offline: the last answer for every path stays on this device; new entries wait in a queue until they are sent
let online = null
const wait = ms => new Promise(r => setTimeout(r, ms))
const late = (p, ms) => Promise.race([p, wait(ms).then(() => { throw Error('timeout') })])
const DATA = 'haccp-data-v1', slot = path => 'data/' + encodeURIComponent(path)
// Firebase gives numbered records as arrays with gaps; keep the gaps out of the stored copy
const holes = (_, v) => Array.isArray(v) && Object.keys(v).length !== v.length ? { ...v } : v
async function read(path) {
  await settled
  const box = await globalThis.caches?.open(DATA).catch(() => null)
  if (online && Date.now() > slowUntil) try {
    const v = await late(live(path), 8000)
    await box?.put(slot(path), new Response(JSON.stringify(v, holes))).catch(() => {})
    return v
  } catch (e) { if (/permission/i.test(e.message)) throw e; slowUntil = Date.now() + 15000 }
  const hit = await box?.match(slot(path))
  if (hit) return hit.json()
  if (path.startsWith('haccp/users/')) throw Error('offline')
  return null
}
const needNet = () => { if (!online) throw Error('This needs an internet connection.') }

const idb = new Promise((ok, no) => { const r = indexedDB.open('haccp-queue', 1); r.onupgradeneeded = () => r.result.createObjectStore('q', { keyPath: 'lid' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const idbDo = async (mode, f) => { const t = (await idb).transaction('q', mode), r = f(t.objectStore('q')); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(Error('This device has no storage left. The entry was NOT saved.')) }) }
let queue = [], sending = null, busy = null
const moved = new Map()
const loaded = idbDo('readonly', s => s.getAll()).then(a => { queue = a.sort((a, b) => a.stamp.localeCompare(b.stamp) || a.n - b.n) }).catch(() => {})
const keep = q => idbDo('readwrite', s => s.put(q))
const mine = () => queue.filter(q => me && q.uid === me.uid)
const here = () => queue.filter(q => q.S === S)
const netChanged = () => window.onNetChange?.()
let counter = 0
let info = false, slowUntil = 0
const setOnline = v => { const was = online; online = v; if (v && !was) flush(); netChanged() }
const connected = new Promise(r => onValue(ref(db, '.info/connected'), x => { info = !!x.val(); if (info) { setOnline(true); r() } else if (online) setOnline(false) }))
const settled = Promise.race([connected, wait(3500)]).then(() => { if (online === null) setOnline(false) })
window.addEventListener('offline', () => setOnline(false))
window.addEventListener('online', () => { if (info) setOnline(true) })
async function enqueue(type, data) {
  const q = strip({ lid: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n: counter++, type, S, uid: me.uid, by: me.name, stamp: new Date().toISOString(), day: today(), ...data })
  await keep(q); queue.push(q); netChanged()
  return q
}
// Send now if possible, but never keep the person waiting longer than 6 seconds
const settle = () => online ? Promise.race([flush(), wait(6000)]) : null
const denied = e => /permission/i.test(e.message || e.code || '')
function flush() {
  return sending ??= (async () => {
    await loaded
    const tried = new Set()
    for (let q; online && (q = mine().find(q => !tried.has(q.lid)));) {
      tried.add(q.lid)
      busy = q
      try { await send(q); await idbDo('readwrite', s => s.delete(q.lid)); queue = queue.filter(x => x !== q) } catch (e) {
        if (!denied(e) && !e.final) break
        q.error = e.final ? e.message : 'Not allowed for this account.'; await keep(q).catch(() => {})
      }
      busy = null
    }
    busy = null
  })().finally(() => { sending = null; netChanged(); window.onRemoteChange?.() })
}
async function send(q) {
  const root = q.S.slice(0, -1), code = Object.values(SITES).find((v, i) => 'haccp/sites/' + Object.keys(SITES)[i] === root)[1]
  // The number is written down before the record is sent, so a retry never creates a second record
  const number = async path => { if (!q.id) { q.id = await count(q.S + path); await keep(q) } }
  const put = async (w, path) => { try { await update(ref(db, root), w) } catch (e) { if ((await live(path).catch(() => null))?.stamp !== q.stamp) throw e } }
  if (q.type === 'form') {
    await number('formSeq')
    if (q.form === 'F-06' && !q.no) { q.no = `${code}-${q.day.slice(0, 4)}-${String(await count(q.S + 'f06Seq/' + q.day.slice(0, 4))).padStart(4, '0')}`; await keep(q) }
    const { id, form, day, stamp, by, uid, values, open, bad, no } = q, path = `${day}/${form}/${id}`, e = strip({ id, form, day, stamp, by, uid, values, open, bad, no })
    await put({ ['forms/' + path]: e, ['formsTodo/' + id]: todoOf(e) }, q.S + 'forms/' + path)
    if (q.source) {
      await update(ref(db, q.S + 'forms/' + q.source), { f06: no })
      const from = await live(q.S + 'forms/' + q.source)
      await update(ref(db, q.S + 'formsTodo'), { [from.id]: todoOf(from) })
    }
    const old = `${day}/${form}/${q.lid}`; moved.set(old, path)
    for (const x of queue) if (x.source === old) { x.source = path; await keep(x) }
  } else if (q.type === 'edit') {
    const r = await runTransaction(ref(db, q.S + 'forms/' + q.path), cur => {
      if (!cur) return cur
      if (Object.values(cur.history || {}).some(h => h.stamp === q.stamp)) return
      const old = {}, now = { ...cur.values }
      for (const k in q.changed) { old[k] = now[k] ?? ''; now[k] = q.changed[k] }
      const n = (cur.edits || 0) + 1
      return strip({ ...cur, values: now, edits: n, history: { ...cur.history, ['v' + n]: { stamp: q.stamp, by: q.by, why: q.why || '', old } }, ...formState(cur.form, now) })
    })
    const e = r.snapshot.val()
    if (e) await update(ref(db, q.S + 'formsTodo'), { [e.id]: todoOf(e) })
  } else if (q.type === 'event') {
    if (q.action === 'Done' && Object.values(await live(q.S + 'events/' + q.day) || {}).some(e => e.action === 'Done' && e.k === q.k)) return
    await number('seq')
    const hasPhoto = !!(q.beforePic || q.afterPic), e = { id: q.id, action: q.action, k: q.k, note: q.note, actor: q.by, uid: q.uid, stamp: q.stamp, day: q.day, hasPhoto }
    const w = { [`events/${q.day}/${q.id}`]: e }
    if (q.action === 'Issue') w['open/' + q.id] = e
    if (hasPhoto) w['photos/' + q.id] = { beforePic: q.beforePic || null, afterPic: q.afterPic || null }
    await put(w, `${q.S}events/${q.day}/${q.id}`)
  } else if (q.type === 'tick') {
    await put({ [`assignDone/${q.day}/${q.task}`]: { uid: q.uid, name: q.by, text: q.text, stamp: q.stamp } }, `${q.S}assignDone/${q.day}/${q.task}`).catch(async e => { if (!await live(`${q.S}assignDone/${q.day}/${q.task}`)) throw e })
  }
}
window.net = {
  state: () => ({ online, mine: mine(), others: queue.filter(q => q.uid !== me?.uid) }),
  retry: async () => { needNet(); for (const q of mine()) delete q.error; await settle() }
}
let me = null, base, watching = '', stopWatch = () => {}

function watch(day) {
  if (watching === day) return
  stopWatch(); watching = day
  let first = 6
  const changed = () => { if (first > 0) first--; else window.onRemoteChange?.() }
  const a = onValue(ref(db, S + 'events/' + day), changed), b = onValue(ref(db, S + 'open'), changed), c = onValue(ref(db, S + 'forms/' + day), changed), d = onValue(ref(db, S + 'formsTodo'), changed), f = onValue(ref(db, S + 'assign'), changed), g = onValue(ref(db, S + 'assignDone/' + day), changed)
  stopWatch = () => { a(); b(); c(); d(); f(); g() }
}

window.api = async (url, b) => {
  const u = new URL(url, location.origin), now = today(), day = u.searchParams.get('day') || now
  if (u.pathname === '/photo') { const id = u.searchParams.get('id'); return here().find(q => q.lid === id) || await read(S + 'photos/' + id) || {} }
  const user = me
  if (u.pathname === '/state') {
    base ??= await (await fetch('data.json')).json()
    const [events, open, plans] = await Promise.all([read(S + 'events/' + day), read(S + 'open'), read(S + 'plans')])
    watch(day)
    const list = x => Object.values(x || {}).sort((a, b) => a.id - b.id)
    const { setup, ...notes } = plans || {}
    const waiting = here().filter(q => q.type === 'event').map(q => ({ id: q.lid, action: q.action, k: q.k, note: q.note, actor: q.by, stamp: q.stamp, day: q.day, hasPhoto: !!(q.beforePic || q.afterPic), pending: true }))
    return structuredClone({ ...base, user, setup: setup || {}, events: [...list(events), ...waiting.filter(e => e.day === day)], issues: [...list(open), ...waiting.filter(e => e.action === 'Issue')], plans: list(notes), day, today: now })
  }
  const { action, k, note = '' } = b
  if (!['Issue', 'Done'].includes(action) && me.role !== 'Manager') throw Error('Manager only')
  if (['Issue', 'Done'].includes(action)) {
    if (action === 'Done' && here().some(q => q.type === 'event' && q.action === 'Done' && q.k === k && q.day === now)) throw Error('Already recorded.')
    await enqueue('event', { action, k, note, beforePic: b.beforePic || undefined, afterPic: b.afterPic || undefined }); await settle()
    return {}
  }
  needNet()
  const recordDay = action === 'Verified' ? day : now
  if (action === 'Verified') {
    const same = Object.values(await read(S + 'events/' + recordDay) || {})
    if (same.some(e => e.action === action && e.k === k)) throw Error('Already recorded by someone else. Close this to see it.')
  }
  if (action === 'Resolved' && !await read(S + 'open/' + k)) throw Error('Issue is already resolved.')
  const id = (await runTransaction(ref(db, S + 'seq'), n => (n || 0) + 1)).snapshot.val()
  const event = { id, action, k, note, actor: user.name, uid: me.uid, stamp: new Date().toISOString(), day: recordDay, hasPhoto: false }
  const w = { [`events/${recordDay}/${id}`]: event }
  if (action === 'Resolved') w['open/' + k] = null
  if (action === 'Plan') w['plans/' + k] = event
  await update(ref(db, S.slice(0, -1)), w)
  return { id }
}

// Clips come from the database once, then from this device's cache.
const urls = new Map()
window.videoURL = id => {
  if (!urls.has(id)) urls.set(id, loadVideo(id).catch(e => { urls.delete(id); throw e }))
  return urls.get(id)
}
async function loadVideo(id) {
  const cache = await globalThis.caches?.open('haccp-videos-v1').catch(() => null), at = 'video-cache/' + id
  let blob = await (await cache?.match(at))?.blob()
  if (!blob) {
    needNet()
    const data = await live('haccp-videos/data/' + id)
    if (!data) throw Error('Video not found')
    blob = new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'video/mp4' })
    await cache?.put(at, new Response(blob, { headers: { 'Content-Type': 'video/mp4' } })).catch(() => {})
  }
  return URL.createObjectURL(blob)
}

// HACCP forms: forms/{day}/{form}/{id}; unfinished entries and missing F-06 are indexed in formsTodo
const strip = x => JSON.parse(JSON.stringify(x))
const byId = x => Object.values(x || {}).sort((a, b) => a.id - b.id)
const count = async path => (await runTransaction(ref(db, path), n => (n || 0) + 1)).snapshot.val()
const todoOf = e => e.open || (e.bad && !e.f06 && e.form !== 'F-06') ? e.day + '/' + e.form + '/' + e.id : null
const waitingForm = q => ({ id: q.lid, form: q.form, day: q.day, stamp: q.stamp, by: q.by, uid: q.uid, values: q.values, open: q.open, bad: q.bad, pending: true })
// Show what still waits on this device on top of what the database knows
function overlay(e) {
  if (!e) return e
  const path = `${e.day}/${e.form}/${e.id}`
  for (const q of here()) {
    if (q.type === 'edit' && q.path === path) { const values = { ...e.values, ...q.changed }; e = { ...e, values, ...formState(e.form, values), pending: true } }
    if (q.type === 'form' && q.source === path && !e.f06) e = { ...e, f06: 'F-06' }
  }
  return e
}
window.hforms = {
  one: async path => { path = moved.get(path) || path; const q = here().find(q => `${q.day}/${q.form}/${q.lid}` === path); return overlay(q ? waitingForm(q) : await read(S + 'forms/' + path)) },
  day: async day => [...Object.values(await read(S + 'forms/' + day) || {}).flatMap(byId), ...here().filter(q => q.type === 'form' && q.day === day).map(waitingForm)].map(overlay),
  todo: async () => [...(await Promise.all(Object.values(await read(S + 'formsTodo') || {}).map(p => read(S + 'forms/' + p)))).filter(Boolean).sort((a, b) => a.id - b.id), ...here().filter(q => q.type === 'form').map(waitingForm)].map(overlay).filter(todoOf),
  async range(form, from, to) {
    const days = []
    for (let d = new Date(from + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= to; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10))
    return [...(await Promise.all(days.map(d => read(`${S}forms/${d}/${form}`)))).flatMap(byId), ...here().filter(q => q.type === 'form' && q.form === form && q.day >= from && q.day <= to).map(waitingForm)].map(overlay)
  },
  // Several new entries at once (fridge round)
  async saveAll(form, rows) {
    const qs = []
    for (const r of rows) qs.push(await enqueue('form', { form, ...r }))
    await settle()
    return Promise.all(qs.map(q => hforms.one(`${q.day}/${q.form}/${q.lid}`)))
  },
  async save(e, values, { open, bad, why }) {
    let path = `${e.day}/${e.form}/${e.id}`
    if (!e.id) {
      const q = await enqueue('form', { form: e.form, values, open, bad, source: e.source && (moved.get(e.source) || e.source) })
      path = `${q.day}/${q.form}/${q.lid}`
    } else {
      if (sending && busy && String(e.id) === busy.lid) await Promise.race([sending, wait(8000)])
      path = moved.get(path) || path
      const q = here().find(q => `${q.day}/${q.form}/${q.lid}` === path)
      if (q && q === busy) throw Error('This entry is being sent right now. Please try again in a moment.')
      if (q) { Object.assign(q, { values, open, bad }); await keep(q) } else {
        // Send only what this person changed, so two people can continue the same entry. Old values stay in history.
        const same = (a, b) => JSON.stringify(a?.length ? a : '') === JSON.stringify(b?.length ? b : '')
        const changed = Object.fromEntries(Object.keys(values).filter(k => !same(values[k], e.values[k])).map(k => [k, values[k]]))
        if (!Object.keys(changed).length) return hforms.one(path)
        await enqueue('edit', { path, changed, why })
      }
    }
    await settle()
    return hforms.one(path)
  }
}
// The official form PDFs: the file is written once and never changes; the setup list says which one is current
Object.assign(window.hforms, {
  async template(id) {
    const box = await globalThis.caches?.open('haccp-pdf-v1').catch(() => null), hit = await box?.match('pdf/' + id)
    if (hit) return hit.arrayBuffer()
    needNet()
    const x = await live(S + 'photos/' + id)
    if (!x?.pdf) throw Error('The official form PDF could not be loaded.')
    const bytes = Uint8Array.from(atob(x.pdf), c => c.charCodeAt(0))
    await box?.put('pdf/' + id, new Response(bytes)).catch(() => {})
    return bytes.buffer
  },
  async setTemplate(lang, name, buf) {
    needNet()
    let bin = ''
    const b = new Uint8Array(buf)
    for (let i = 0; i < b.length; i += 8192) bin += String.fromCharCode(...b.subarray(i, i + 8192))
    const id = 'pdf-' + lang + '-' + Date.now()
    // One upload serves every branch
    for (const k of Object.keys(SITES)) {
      await update(ref(db, `haccp/sites/${k}/photos`), { [id]: { pdf: btoa(bin) } })
      await update(ref(db, `haccp/sites/${k}/plans/setup`), { v: 1, ['pdf/' + lang]: { id, n: name } })
    }
  },
  // A branch without the files gets them from a branch that has them (managers only)
  async shareTemplates() {
    needNet()
    const mine = await live(S + 'plans/setup/pdf') || {}
    for (const k of Object.keys(SITES)) {
      const from = `haccp/sites/${k}/`
      if (from === S) continue
      for (const [lang, x] of Object.entries(await live(from + 'plans/setup/pdf') || {})) {
        if (mine[lang]) continue
        if (!await live(S + 'photos/' + x.id)) await update(ref(db, S + 'photos'), { [x.id]: await live(from + 'photos/' + x.id) })
        await setup.set('pdf', lang, x)
        mine[lang] = x
      }
    }
    return mine
  }
})
// Fridges, probes, suppliers, dishes and equipment of this branch
window.setup = {
  add: (kind, items) => { needNet(); return update(ref(db, S + 'plans/setup'), { v: 1, ...Object.fromEntries(items.map(i => [kind + '/' + push(ref(db, S + 'plans/setup')).key, i])) }) },
  set: (kind, id, item) => { needNet(); return update(ref(db, S + 'plans/setup'), { v: 1, [kind + '/' + id]: item }) }
}

// People: only managers can read the list or change it (enforced by the database rules)
let maker
const newPassword = () => {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789', out = []
  while (out.length < 12) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < 248) out.push(abc[n % 31]) }
  return out.join('').replace(/(.{4})(?=.)/g, '$1-')
}
window.team = {
  list: async () => Object.entries(await read('haccp/users') || {}).map(([uid, u]) => ({ uid, ...u })).sort((a, b) => a.name.localeCompare(b.name)),
  async add({ name, email, role, branch }) {
    needNet()
    // A second, in-memory connection creates the login, so the manager stays signed in
    if (!maker) { maker = getAuth(initializeApp(config, 'haccp-new-user')); await setPersistence(maker, inMemoryPersistence) }
    const password = newPassword()
    let made
    try { made = await createUserWithEmailAndPassword(maker, email, password) } catch (e) {
      throw Error(e.code === 'auth/email-already-in-use' ? 'This email already has a login. Look in the list below, or use another email.'
        : e.code === 'auth/invalid-email' ? 'This email address is not valid.' : 'Login could not be created: ' + e.message)
    }
    try {
      await update(ref(db, 'haccp/users'), { [made.user.uid]: { name, email: email.toLowerCase(), role, branch, active: true, created: new Date().toISOString(), by: me.name } })
    } catch (e) { await deleteUser(made.user).catch(() => {}); throw Error('Not saved. Please try again.') }
    await signOut(maker)
    return { name, email: email.toLowerCase(), password }
  },
  set: (uid, change) => { needNet(); return update(ref(db, 'haccp/users/' + uid), change) },
  reset: email => sendPasswordResetEmail(auth, email)
}
window.tasks = {
  list: async () => Object.entries(await read(S + 'assign') || {}).map(([id, a]) => ({ id, ...a })),
  done: async day => ({ ...await read(S + 'assignDone/' + day), ...Object.fromEntries(here().filter(q => q.type === 'tick' && q.day === day).map(q => [q.task, { uid: q.uid, name: q.by, text: q.text, stamp: q.stamp }])) }),
  add: a => { needNet(); return update(ref(db, S + 'assign'), { [push(ref(db, S + 'assign')).key]: { ...a, by: me.name, created: new Date().toISOString() } }) },
  remove: id => { needNet(); return update(ref(db, S + 'assign'), { [id]: null }) },
  tick: async a => { await enqueue('tick', { task: a.id, text: a.text }); await settle() }
}
window.changePassword = async (old, next) => {
  try { await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, old)) } catch { throw Error('Current password is wrong.') }
  await updatePassword(auth.currentUser, next)
}
window.siteName = () => SITES[site].join(' · ')
window.currentSite = () => site
window.setSite = x => { try { localStorage.haccpSite = x } catch {} location.reload() }

window.logout = async () => {
  if (mine().length) await settle()
  if (mine().length) throw Error('Some entries are not sent yet. Connect to the internet before you sign out.')
  await globalThis.caches?.delete(DATA)
  await globalThis.caches?.delete('haccp-pdf-v1')
  await signOut(auth)
}
function gate(text = '') {
  document.getElementById('root').innerHTML = `<form class="card login" id=signin><h2>BELLABONA HACCP Hub</h2>${langPicker()}
    <label>Email<input type=email name=email autocomplete=username required></label>
    <label>Password<input type=password name=password autocomplete=current-password required></label>
    <p id=gatetext role=alert></p><button class=primary>Sign in</button></form>`
  const msg = document.getElementById('gatetext'), form = document.getElementById('signin')
  msg.textContent = text
  form.onsubmit = async e => {
    e.preventDefault()
    const b = form.querySelector('button')
    b.disabled = true; msg.textContent = ''
    try { await signInWithEmailAndPassword(auth, form.email.value.trim(), form.password.value) } catch (x) {
      msg.textContent = x.code === 'auth/network-request-failed' ? 'No connection. Try again.'
        : x.code === 'auth/too-many-requests' ? 'Too many attempts. Wait a few minutes.' : 'Email or password is wrong.'
    }
    b.disabled = false
  }
}
onAuthStateChanged(auth, async user => {
  if (me) return location.reload()
  if (!user) return document.getElementById('signin') || gate()
  let account
  await loaded
  try { account = await read('haccp/users/' + user.uid) } catch { return gate('No connection to the database. Check the internet and reload the page.') }
  if (!account?.active) { await signOut(auth); return gate('This account has no access. Ask a manager.') }
  let saved
  try { saved = localStorage.haccpSite } catch {}
  site = account.role === 'Manager' ? (SITES[saved] ? saved : account.branch) : account.branch
  S = `haccp/sites/${site}/`
  me = window.ME = { ...account, uid: user.uid }
  const now = JSON.stringify([account.role, account.branch, account.active])
  onValue(ref(db, 'haccp/users/' + user.uid), x => { const v = x.val(); if (JSON.stringify([v?.role, v?.branch, v?.active]) !== now) location.reload() }, () => location.reload())
  if (online && queue.length) flush()
  navigator.storage?.persist?.().catch(() => {})
  const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s)
})
