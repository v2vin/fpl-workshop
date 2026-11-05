#!/usr/bin/env node
// Local helper for recording "pick and confirm your team" (docs/video-pick-and-confirm-team.md).
// Emulator only: it always points at localhost and never loads credentials, so it cannot touch
// production. Run it while `npm run dev` is up.
//
//   node scripts/demo-team-video.mjs reset     # remove every account, team pick and saved email
//   node scripts/demo-team-video.mjs token     # make the demo account and print a sign-in snippet
//   node scripts/demo-team-video.mjs status    # list team picks and whether they are confirmed
//   node scripts/demo-team-video.mjs confirm   # play FPL showing the renamed team; run the check
import { spawn } from 'node:child_process'
import http from 'node:http'

process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080'
process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099'
delete process.env.GOOGLE_APPLICATION_CREDENTIALS

const { initializeApp } = await import('firebase-admin/app')
const { getAuth } = await import('firebase-admin/auth')
const { getFirestore } = await import('firebase-admin/firestore')
const { suggestedTeamName } = await import('../src/lib/teamCode.ts')

const PROJECT_ID = 'fpl-workshop'
const FAKE_FPL_PORT = 8765
const DEMO = {
  uid: 'demo-manager',
  displayName: 'Demo Manager',
  email: 'demo.manager@example.com',
  emailVerified: true,
}

initializeApp({ projectId: PROJECT_ID })
const db = getFirestore()
const auth = getAuth()

async function emulatorUp() {
  try {
    await fetch('http://localhost:8080/')
    await fetch('http://localhost:9099/')
  } catch {
    console.error('The emulators are not running. Start them with `npm run dev` first.')
    process.exit(1)
  }
}

async function deleteAll(collection) {
  const snap = await db.collection(collection).get()
  const batch = db.batch()
  for (const d of snap.docs) batch.delete(d.ref)
  await batch.commit()
  return snap.size
}

async function reset() {
  const claims = await deleteAll('claims')
  const managers = await deleteAll('managers')
  const contacts = await deleteAll('contacts')
  const res = await fetch(`http://localhost:9099/emulator/v1/projects/${PROJECT_ID}/accounts`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error(`could not clear emulator accounts: HTTP ${res.status}`)
  console.log(
    `Reset: removed ${claims} team pick(s), ${managers} account record(s), ${contacts} saved ` +
      'email(s) and every emulator sign-in. In the browser, sign out or reload before the next take.',
  )
}

async function token() {
  try {
    await auth.createUser(DEMO)
  } catch (err) {
    if (err.code !== 'auth/uid-already-exists') throw err
  }
  const t = await auth.createCustomToken(DEMO.uid)
  console.log(`Demo account: ${DEMO.displayName} <${DEMO.email}>`)
  console.log('Paste this into the browser console on http://localhost:5173 to sign in as it:\n')
  console.log(`{
  const src = await (await fetch('/src/lib/firebase.ts')).text()
  const dep = src.match(/\\/node_modules\\/\\.vite\\/deps\\/firebase_auth\\.js\\?v=\\w+/)[0]
  const { auth } = await import('/src/lib/firebase.ts')
  const { signInWithCustomToken } = await import(dep)
  await signInWithCustomToken(auth, '${t}')
  'signed in as ' + auth.currentUser.displayName
}`)
}

async function claimsWithNames() {
  const snap = await db.collection('claims').get()
  return Promise.all(
    snap.docs.map(async (d) => {
      const entry = await db.doc(`entries/${d.id}`).get()
      return {
        entryId: d.id,
        teamName: entry.get('teamName') ?? '',
        playerName: entry.get('playerName') ?? '',
        uid: d.get('uid'),
        code: d.get('verifyCode') ?? null,
        verified: d.get('verified') === true,
        verifiedBy: d.get('verifiedBy') ?? null,
      }
    }),
  )
}

async function status() {
  const claims = await claimsWithNames()
  if (claims.length === 0) return console.log('No team picks yet.')
  for (const c of claims) {
    console.log(
      `${c.playerName} · ${c.teamName} (entry ${c.entryId}) picked by ${c.uid}: ` +
        (c.verified
          ? `confirmed (${c.verifiedBy})`
          : c.code
            ? `waiting for -FPL-${c.code}`
            : 'no code yet'),
    )
  }
}

async function confirm() {
  const pending = (await claimsWithNames()).filter((c) => !c.verified && c.code)
  if (pending.length === 0) {
    console.error('Nothing to confirm: pick a team in the app first, and make sure it has a code.')
    process.exit(1)
  }
  // Stand in for FPL: every waiting team now carries its code, as if the manager renamed it.
  const renamed = new Map(pending.map((c) => [c.entryId, suggestedTeamName(c.teamName, c.code)]))
  const server = http.createServer((req, res) => {
    const id = /^\/entry\/(\d+)\/$/.exec(req.url ?? '')?.[1]
    res.setHeader('Content-Type', 'application/json')
    if (!id || !renamed.has(id)) {
      res.statusCode = 404
      return res.end('{}')
    }
    res.end(JSON.stringify({ name: renamed.get(id), name_change_blocked: false }))
  })
  await new Promise((r) => server.listen(FAKE_FPL_PORT, r))
  for (const [id, name] of renamed) console.log(`FPL (stand-in) now shows entry ${id} as "${name}"`)

  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, ['scripts/verify-teams.mjs', '--emulator'], {
      stdio: 'inherit',
      env: { ...process.env, FPL_API: `http://localhost:${FAKE_FPL_PORT}` },
    })
    child.on('exit', resolve)
  })
  server.close()
  if (code !== 0) process.exit(code ?? 1)
  console.log('Done. The app updates by itself; the team now shows as Confirmed.')
}

const commands = { reset, token, status, confirm }
const command = commands[process.argv[2]]
if (!command) {
  console.error('Usage: node scripts/demo-team-video.mjs reset | token | status | confirm')
  process.exit(1)
}
await emulatorUp()
await command()
