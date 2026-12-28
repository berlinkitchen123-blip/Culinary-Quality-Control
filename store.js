/* HACCP Hub data layer: Google sign-in + Firebase Realtime Database.
   /haccp/events/{day}/{id}   shift records        /haccp/open/{id}     unresolved issues
   /haccp/plans/{clip}        site procedures      /haccp/photos/{id}   before/after photos
   /haccp/users/{email key}   team access          /haccp/seq           record number counter
   /haccp-videos/data/{id} MP4 as base64           /haccp-videos/index  size + sha256 per clip */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js'
import { getDatabase, ref, get, update, onValue, runTransaction } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js'

const app = initializeApp({
  apiKey: 'AIzaSyBUnQgO6BS3F4Hl8Oj6S9iu0exGaLZgNbI',
  authDomain: 'quality-control-24.firebaseapp.com',
  databaseURL: 'https://quality-control-24-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'quality-control-24',
  appId: '1:708146875113:web:a318755bce78ef99ffbe78'
})
const db = getDatabase(app), auth = getAuth(app)

// Starting access. Managers can add, change or disable people on the Team page.
const START = {
  Manager: ['patelharsh513@gmail.com', 'harsh@bellabona.com', 'berlinkitchen123@gmail.com'],
  Operator: ['bellabonaberlin@gmail.com', 'bellabonaberlin24@gmail.com', 'pandyanamrata26@gmail.com',
    'munichbellabona@gmail.com', 'ivanbellabona@gmail.com', 'dhirajrathod193@gmail.com']
}
const key = email => email.trim().toLowerCase().replaceAll('.', ',')
// Anyone with a verified company address gets in as Operator, unless a manager set another role or disabled them.
const company = u => u.emailVerified && u.email.toLowerCase().endsWith('@bellabona.com')
const access = (people, u) => people[key(u.email)] || (company(u) ? { name: u.email.toLowerCase(), role: 'Operator', active: true } : null)
const read = async path => (await get(ref(db, path))).val()
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' })
let me = null, base, watching = '', stopWatch = () => {}

async function team() {
  const all = {}
  for (const role in START) for (const e of START[role]) all[key(e)] = { name: e, role, active: true }
  return Object.assign(all, await read('haccp/users'))
}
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
  const people = await team(), account = access(people, me)
  if (!account?.active) { location.reload(); throw Error('Access disabled') }
  const user = { name: me.displayName || me.email, role: account.role }
  if (u.pathname === '/state') {
    base ??= await (await fetch('data.json')).json()
    const [events, open, plans] = await Promise.all([read('haccp/events/' + day), read('haccp/open'), read('haccp/plans')])
    watch(day)
    const list = x => Object.values(x || {}).sort((a, b) => a.id - b.id)
    return structuredClone({ ...base, user, events: list(events), issues: list(open), plans: list(plans), day, today: now, users: Object.values(people) })
  }
  const { action, k, note = '' } = b
  if (!['Issue', 'Done'].includes(action) && user.role !== 'Manager') throw Error('Manager only')
  if (action === 'Disabled' && key(k) === key(me.email)) throw Error('You cannot disable your own account')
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
  if (action === 'Account') w['users/' + key(k)] = { name: k.trim().toLowerCase(), role: note, active: true }
  if (action === 'Disabled') w['users/' + key(k)] = { ...people[key(k)], active: false }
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
function gate(text, button) {
  document.getElementById('root').innerHTML = '<div class="card login"><h2>BELLABONA HACCP Hub</h2><p id=gatetext></p><button class=primary id=gate></button></div>'
  document.getElementById('gatetext').textContent = text
  const b = document.getElementById('gate')
  b.textContent = button
  b.onclick = async () => {
    if (auth.currentUser) return signOut(auth)
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' })
    try { await signInWithPopup(auth, p) } catch (e) { document.getElementById('gatetext').textContent = e.message }
  }
}
onAuthStateChanged(auth, async user => {
  if (me) return location.reload()
  if (!user) return gate('Sign in with your work Google account.', 'Sign in with Google')
  let people, account
  try {
    people = await team(); account = access(people, user)
    if (!account?.active) return gate(user.email + ' has no access. Ask a manager to add it.', 'Use another account')
  } catch (e) { return gate('Database not reachable: ' + e.message, 'Sign out') }
  me = user
  // List new company users on the Team page so managers can change or disable them
  if (!people[key(user.email)]) await update(ref(db, 'haccp/users'), { [key(user.email)]: account }).catch(() => {})
  const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s)
})
