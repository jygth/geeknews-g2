// Drives the simulator automation API (npm run dev + npm run simulate) and saves screenshots.
import fs from 'node:fs'
const BASE = process.env.SIM || 'http://127.0.0.1:9900'
const OUT = 'docs/screens'
let since = 0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function logs() {
  const j = await (await fetch(`${BASE}/api/console?since_id=${since}`)).json()
  for (const e of j.entries || []) { since = Math.max(since, e.id || 0); console.log('  console:', String(e.message).slice(0, 160)) }
}
async function shot(name) {
  const b = Buffer.from(await (await fetch(`${BASE}/api/screenshot/glasses`)).arrayBuffer())
  fs.writeFileSync(`${OUT}/${name}.png`, b); console.log('saved', name)
}
async function input(action, wait = 900) {
  console.log('>', action)
  await fetch(`${BASE}/api/input`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
  await sleep(wait); await logs()
}
const deadline = Date.now() + 40000
for (;;) {
  try { await logs(); const j = await (await fetch(`${BASE}/api/console`)).json(); if ((j.entries || []).some((e) => String(e.message).includes('[gn] ready'))) break } catch {}
  if (Date.now() > deadline) throw new Error('not ready'); await sleep(500)
}
await sleep(800)
await shot('01-list')
await input('down'); await input('down'); await shot('02-list-third')
await input('click', 1200); await shot('03-detail')
await input('down'); await shot('04-detail-down1')
await input('down'); await shot('05-detail-down2')
await input('down'); await shot('06-detail-down3')
await input('up'); await shot('07-detail-up')
await input('click', 1200); await shot('08-back-to-list')
for (let i = 0; i < 4; i++) await input('down', 500)
await shot('10-list-next-page')
const w = Buffer.from(await (await fetch(`${BASE}/api/screenshot/webview`)).arrayBuffer()); fs.writeFileSync(`${OUT}/09-phone.png`, w)
