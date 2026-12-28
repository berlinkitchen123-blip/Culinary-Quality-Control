/* HACCP Hub data layer: email and password sign-in + Firebase Realtime Database.
   /haccp/events/{day}/{id}   shift records        /haccp/open/{id}     unresolved issues
   /haccp/plans/{clip}        site procedures      /haccp/photos/{id}   before/after photos
   /haccp/seq                 record number counter
   /haccp-videos/data/{id} MP4 as base64           /haccp-videos/index  size + sha256 per clip */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js'
import { getDatabase, ref, get, update, onValue, runTransaction } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js'
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js'

const app = initializeApp({
  apiKey: 'AIzaSyBUnQgO6BS3F4Hl8Oj6S9iu0exGaLZgNbI',
  authDomain: 'quality-control-24.firebaseapp.com',
  databaseURL: 'https://quality-control-24-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'quality-control-24',
  appId: '1:708146875113:web:a318755bce78ef99ffbe78'
})
const db = getDatabase(app), auth = getAuth(app)

// Only these accounts may enter. Passwords live in Firebase Authentication, never in this code.
// Anyone can register an address with Firebase, so never add one here before its account exists.
const MANAGERS = ['harsh@bellabona.com']
const allowed = u => MANAGERS.includes((u.email || '').toLowerCase())
const read = async path => (await get(ref(db, path))).val()
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' })
let me = null, base, watching = '', stopWatch = () => {}

function watch(day) {
  if (watching === day) return
  stopWatch(); watching = day
  let first = 2
  const changed = () => { if (first > 0) first--; else window.onRemoteChange?.() }
  const a = onValue(ref(db, 'haccp/events/' + day), changed), b = onValue(ref(db, 'haccp/open'), changed)
  stopWatch = () => { a(); b() }
}

window.api = async (url, b) => {
  const u = new URL(url, location.origin), now = today(), day = u.searchParams.get('day') || now
  if (u.pathname === '/photo') return await read('haccp/photos/' + u.searchParams.get('id')) || {}
  const user = { name: me.displayName || me.email, role: 'Manager' }
  if (u.pathname === '/state') {
    base ??= await (await fetch('data.json')).json()
    const [events, open, plans] = await Promise.all([read('haccp/events/' + day), read('haccp/open'), read('haccp/plans')])
    watch(day)
    const list = x => Object.values(x || {}).sort((a, b) => a.id - b.id)
    return structuredClone({ ...base, user, events: list(events), issues: list(open), plans: list(plans), day, today: now })
  }
  const { action, k, note = '' } = b
  const recordDay = action === 'Verified' ? day : now
  if (['Done', 'Verified'].includes(action)) {
    const same = Object.values(await read('haccp/events/' + recordDay) || {})
    if (same.some(e => e.action === action && e.k === k)) throw Error('Already recorded by someone else. Close this to see it.')
  }
  if (action === 'Resolved' && !await read('haccp/open/' + k)) throw Error('Issue is already resolved.')
  const id = (await runTransaction(ref(db, 'haccp/seq'), n => (n || 0) + 1)).snapshot.val()
  const hasPhoto = !!(b.beforePic || b.afterPic)
  const event = { id, action, k, note, actor: user.name, stamp: new Date().toISOString(), day: recordDay, hasPhoto }
  const w = { [`events/${recordDay}/${id}`]: event }
  if (action === 'Issue') w['open/' + id] = event
  if (action === 'Resolved') w['open/' + k] = null
  if (action === 'Plan') w['plans/' + k] = event
  if (hasPhoto) w['photos/' + id] = { beforePic: b.beforePic || null, afterPic: b.afterPic || null }
  await update(ref(db, 'haccp'), w)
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
  if (!allowed(user)) { await signOut(auth); return gate('This account has no access.') }
  me = user
  const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s)
})
