/* HACCP Hub data layer: email and password sign-in + Firebase Realtime Database.
   /haccp/users/{uid}              name, email, role, branch, active
   /haccp/sites/{branch}/...       every branch keeps its own records:
     events/{day}/{id}  shift records        open/{id}     unresolved issues     photos/{id}, plans/{clip}
     forms/{day}/{form}/{id}  HACCP forms    formsTodo     unfinished or F-06 missing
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

const SITES = window.SITES = { remscheid: ['Remscheid', 'RSD'], berlin: ['Berlin', 'BER'], munich: ['Munich', 'MUC'] }
let site = null, S = ''
const read = async path => (await get(ref(db, path))).val()
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' })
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
  if (u.pathname === '/photo') return await read(S + 'photos/' + u.searchParams.get('id')) || {}
  const user = me
  if (u.pathname === '/state') {
    base ??= await (await fetch('data.json')).json()
    const [events, open, plans] = await Promise.all([read(S + 'events/' + day), read(S + 'open'), read(S + 'plans')])
    watch(day)
    const list = x => Object.values(x || {}).sort((a, b) => a.id - b.id)
    return structuredClone({ ...base, user, events: list(events), issues: list(open), plans: list(plans), day, today: now })
  }
  const { action, k, note = '' } = b
  if (!['Issue', 'Done'].includes(action) && me.role !== 'Manager') throw Error('Manager only')
  const recordDay = action === 'Verified' ? day : now
  if (['Done', 'Verified'].includes(action)) {
    const same = Object.values(await read(S + 'events/' + recordDay) || {})
    if (same.some(e => e.action === action && e.k === k)) throw Error('Already recorded by someone else. Close this to see it.')
  }
  if (action === 'Resolved' && !await read(S + 'open/' + k)) throw Error('Issue is already resolved.')
  const id = (await runTransaction(ref(db, S + 'seq'), n => (n || 0) + 1)).snapshot.val()
  const hasPhoto = !!(b.beforePic || b.afterPic)
  const event = { id, action, k, note, actor: user.name, uid: me.uid, stamp: new Date().toISOString(), day: recordDay, hasPhoto }
  const w = { [`events/${recordDay}/${id}`]: event }
  if (action === 'Issue') w['open/' + id] = event
  if (action === 'Resolved') w['open/' + k] = null
  if (action === 'Plan') w['plans/' + k] = event
  if (hasPhoto) w['photos/' + id] = { beforePic: b.beforePic || null, afterPic: b.afterPic || null }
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
    const data = await read('haccp-videos/data/' + id)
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
window.hforms = {
  one: path => read(S + 'forms/' + path),
  day: async day => Object.values(await read(S + 'forms/' + day) || {}).flatMap(byId),
  todo: async () => (await Promise.all(Object.values(await read(S + 'formsTodo') || {}).map(hforms.one))).filter(Boolean).sort((a, b) => a.id - b.id),
  async range(form, from, to) {
    const days = []
    for (let d = new Date(from + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= to; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10))
    return (await Promise.all(days.map(d => read(`${S}forms/${d}/${form}`)))).flatMap(byId)
  },
  async save(e, values, { open, bad, why, f06form }) {
    const stamp = new Date().toISOString()
    let saved
    if (!e.id) {
      const id = await count(S + 'formSeq'), day = today()
      saved = strip({ id, form: e.form, day, stamp, by: me.name, uid: me.uid, values, open, bad })
      if (f06form) saved.no = `${SITES[site][1]}-${day.slice(0, 4)}-${String(await count(S + 'f06Seq/' + day.slice(0, 4))).padStart(4, '0')}`
      await update(ref(db, S.slice(0, -1)), { [`forms/${day}/${e.form}/${id}`]: saved, ['formsTodo/' + id]: todoOf(saved) })
      if (e.source) {
        await update(ref(db, S + 'forms/' + e.source), { f06: saved.no })
        const from = await hforms.one(e.source)
        await update(ref(db, S + 'formsTodo'), { [from.id]: todoOf(from) })
      }
      return saved
    }
    // Write only what this person changed, so two people can continue the same entry. Old values stay in history.
    const same = (a, b) => JSON.stringify(a?.length ? a : '') === JSON.stringify(b?.length ? b : '')
    const changed = Object.keys(values).filter(k => !same(values[k], e.values[k]))
    const path = `${S}forms/${e.day}/${e.form}/${e.id}`
    if (!changed.length) return hforms.one(`${e.day}/${e.form}/${e.id}`)
    const r = await runTransaction(ref(db, path), cur => {
      if (!cur) return cur
      const old = {}, now = { ...cur.values }
      for (const k of changed) { old[k] = now[k] ?? ''; now[k] = values[k] }
      return strip({ ...cur, values: now, edits: (cur.edits || 0) + 1, history: { ...cur.history, ['v' + ((cur.edits || 0) + 1)]: { stamp, by: me.name, why: why || '', old } }, ...formState(cur.form, now) })
    })
    saved = r.snapshot.val()
    await update(ref(db, S + 'formsTodo'), { [saved.id]: todoOf(saved) })
    return saved
  }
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
  set: (uid, change) => update(ref(db, 'haccp/users/' + uid), change),
  reset: email => sendPasswordResetEmail(auth, email)
}
window.tasks = {
  list: async () => Object.entries(await read(S + 'assign') || {}).map(([id, a]) => ({ id, ...a })),
  done: async day => await read(S + 'assignDone/' + day) || {},
  add: a => update(ref(db, S + 'assign'), { [push(ref(db, S + 'assign')).key]: { ...a, by: me.name, created: new Date().toISOString() } }),
  remove: id => update(ref(db, S + 'assign'), { [id]: null }),
  tick: a => update(ref(db, S + 'assignDone/' + today()), { [a.id]: { uid: me.uid, name: me.name, text: a.text, stamp: new Date().toISOString() } })
}
window.changePassword = async (old, next) => {
  try { await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, old)) } catch { throw Error('Current password is wrong.') }
  await updatePassword(auth.currentUser, next)
}
window.siteName = () => SITES[site].join(' · ')
window.currentSite = () => site
window.setSite = x => { try { localStorage.haccpSite = x } catch {} location.reload() }

window.logout = () => signOut(auth)
function gate(text = '') {
  document.getElementById('root').innerHTML = `<form class="card login" id=signin><h2>BELLABONA HACCP Hub</h2>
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
  try { account = await read('haccp/users/' + user.uid) } catch { return gate('No connection to the database. Check the internet and reload the page.') }
  if (!account?.active) { await signOut(auth); return gate('This account has no access. Ask a manager.') }
  let saved
  try { saved = localStorage.haccpSite } catch {}
  site = account.role === 'Manager' ? (SITES[saved] ? saved : account.branch) : account.branch
  S = `haccp/sites/${site}/`
  me = window.ME = { ...account, uid: user.uid }
  const now = JSON.stringify([account.role, account.branch, account.active])
  onValue(ref(db, 'haccp/users/' + user.uid), x => { const v = x.val(); if (JSON.stringify([v?.role, v?.branch, v?.active]) !== now) location.reload() }, () => location.reload())
  const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s)
})
