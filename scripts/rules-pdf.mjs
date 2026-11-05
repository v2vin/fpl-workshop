#!/usr/bin/env node
// Prints the prize rules (src/data/rules.ts) to an A4 PDF with headless Google Chrome, in the app's
// Montserrat and colours. Run it after changing the rules so the PDF matches the app's /rules page.
//
//   npm run rules:pdf -- "../FPL Workshop – Prize Rules.pdf"
//   CHROME=/path/to/chrome npm run rules:pdf -- out.pdf     # Chrome somewhere unusual
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { APP_NOTES, RULES, RULES_DATE, RULES_UPDATED } from '../src/data/rules.ts'
import {
  ENTRIES_CLOSE,
  FIRST_PRIZE_MONTH,
  PRIZE_HOLD_DAYS,
  SITE_URL,
  WORKSHOP_NAME,
} from '../src/lib/config.ts'

const out = path.resolve(process.argv[2] ?? 'FPL Workshop – Prize Rules.pdf')
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const b64 = (file) => readFileSync(new URL(`../${file}`, import.meta.url)).toString('base64')
const font = b64(
  'node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2',
)
const logo = b64('docs/assets/logo-horizontal.png')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const date = (iso, opts) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'Africa/Blantyre', ...opts })
const longDate = (iso) => date(iso, { day: 'numeric', month: 'long', year: 'numeric' })
const firstMonth = date(`${FIRST_PRIZE_MONTH}-01`, { month: 'long', year: 'numeric' })
// "Thursday 22 October 2026", without the comma en-GB puts after the weekday.
const closeDay = `${date(ENTRIES_CLOSE, { weekday: 'long' })} ${longDate(ENTRIES_CLOSE)}`
const site = SITE_URL.replace('https://', '')

const FACTS = [
  ['Prize months', `Every month from ${firstMonth}`],
  ['Entries close', closeDay],
  ['Monthly winner', 'Most points across the month’s gameweeks'],
  ['Tie-break', 'Best single gameweek, then drawn by lot'],
  ['Prize held', `${PRIZE_HOLD_DAYS} days from the announcement`],
  ['Entry', 'Free · prizes delivered within Malawi'],
]

const sections = RULES.map(
  (s, i) => `
  <section class="rules">
    <h2><span class="no">${String(i + 1).padStart(2, '0')}</span>${esc(s.title)}</h2>
    <ol>
      ${s.items.map((item, j) => `<li><span class="ref">${i + 1}.${j + 1}</span><span>${esc(item)}</span></li>`).join('\n      ')}
    </ol>
  </section>`,
).join('')

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>${WORKSHOP_NAME} – Prize Rules</title>
<style>
  @font-face {
    font-family: 'Montserrat';
    src: url(data:font/woff2;base64,${font}) format('woff2');
    font-weight: 100 900;
  }
  :root {
    --pitch-900: #0e2a1b; --pitch-800: #143a25;
    --pine-50: #fbf7ee; --pine-100: #f3e7cf; --pine-200: #e8d3a8;
    --pine-600: #946733; --pine-700: #744f2a;
    --ink: #1c1917; --muted: #57534e;
  }
  @page {
    size: A4;
    margin: 18mm 18mm 20mm;
    @bottom-left {
      content: '${WORKSHOP_NAME} Mini-League – Prize Rules';
      font: 500 7.5pt Montserrat, sans-serif; color: #78716c;
    }
    @bottom-right {
      content: 'Page ' counter(page) ' of ' counter(pages);
      font: 500 7.5pt Montserrat, sans-serif; color: #78716c;
    }
  }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font: 400 9.6pt/1.45 Montserrat, sans-serif; color: var(--ink); }
  header { display: flex; align-items: flex-end; justify-content: space-between;
    border-bottom: 2.5pt solid var(--pitch-800); padding-bottom: 4mm; }
  header img { height: 16mm; display: block; }
  header .meta { text-align: right; font-size: 8pt; color: var(--muted); line-height: 1.6; }
  header .meta b { display: block; font-size: 7.5pt; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--pine-700); font-weight: 800; }
  h1 { font-weight: 800; font-size: 27pt; line-height: 1.02; letter-spacing: -0.04em;
    color: var(--pitch-900); margin: 6mm 0 1.5mm; }
  .lede { font-size: 10pt; color: var(--muted); margin: 0 0 5mm; max-width: 140mm; }
  .facts { display: grid; grid-template-columns: repeat(3, 1fr);
    background: var(--pine-50); border: 0.75pt solid var(--pine-200); border-radius: 3mm;
    margin-bottom: 4mm; }
  .facts div { padding: 2.6mm 3.6mm; border-right: 0.75pt solid var(--pine-200); }
  .facts div:nth-child(3n) { border-right: 0; }
  .facts div:nth-child(-n+3) { border-bottom: 0.75pt solid var(--pine-200); }
  .facts dt { font-size: 6.8pt; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--pine-700); }
  .facts dd { margin: 1mm 0 0; font-size: 9pt; font-weight: 600; color: var(--pitch-800); line-height: 1.35; }
  section.rules { padding: 3.8mm 0 0.6mm; border-bottom: 0.75pt solid var(--pine-200);
    break-inside: avoid; }
  h2 { font-weight: 700; font-size: 13pt; letter-spacing: -0.02em; color: var(--pitch-800);
    margin: 0 0 2.2mm; break-after: avoid; display: flex; align-items: baseline; gap: 4mm; }
  h2 .no { font: 600 9pt ui-monospace, Menlo, monospace; color: var(--pine-600); width: 7mm; }
  ol { list-style: none; margin: 0; padding: 0 0 0 11mm; }
  li { display: grid; grid-template-columns: 9mm 1fr; margin: 0 0 1.7mm; break-inside: avoid; }
  li .ref { font: 500 8pt/1.9 ui-monospace, Menlo, monospace; color: #a8a29e; }
  .app { margin-top: 5mm; background: var(--pine-100); border-radius: 3mm; padding: 4mm 5mm 2.2mm;
    break-inside: avoid; }
  .app h2 { font-size: 11.5pt; margin-bottom: 2mm; }
  .app p { margin: 0 0 3mm; font-size: 8.8pt; color: var(--muted); }
  .app ul { margin: 0; padding-left: 4.5mm; font-size: 9pt; }
  .app li { display: list-item; margin-bottom: 1.3mm; }
  .end { margin-top: 4mm; font-size: 8pt; color: var(--muted); }
  .end b { color: var(--pitch-800); }
</style>
</head>
<body>
  <header>
    <img src="data:image/png;base64,${logo}" alt="${WORKSHOP_NAME}">
    <div class="meta"><b>Prize rules</b>Published ${longDate(RULES_DATE)}<br>${
      RULES_UPDATED !== RULES_DATE ? `Updated ${longDate(RULES_UPDATED)}<br>` : ''
    }2026–27 season</div>
  </header>
  <h1>Prize Rules</h1>
  <p class="lede">How the monthly prize works in the ${WORKSHOP_NAME} mini-league. ${WORKSHOP_NAME} posts any change in the league group first.</p>
  <dl class="facts">
    ${FACTS.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n    ')}
  </dl>
${sections}
  <aside class="app">
    <h2>How the app applies these rules</h2>
    <p>The ${WORKSHOP_NAME} app at ${site} works the rules out like this.</p>
    <ul>
      ${APP_NOTES.map((n) => `<li>${esc(n)}</li>`).join('\n      ')}
    </ul>
  </aside>
  <p class="end">The full rules are also in the app at <b>${site}/rules</b>.</p>
</body>
</html>
`

const dir = mkdtempSync(path.join(tmpdir(), 'rules-pdf-'))
const page = path.join(dir, 'rules.html')
writeFileSync(page, html)
const run = spawnSync(
  chrome,
  [
    '--headless',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--user-data-dir=${path.join(dir, 'profile')}`,
    `--print-to-pdf=${out}`,
    `file://${page}`,
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)
if (run.status !== 0) {
  console.error(`rules-pdf: Chrome failed (${run.error?.message ?? `exit ${run.status}`})`)
  process.exit(1)
}
console.log(
  `Wrote ${out}: ${RULES.length} sections, ${RULES.reduce((n, s) => n + s.items.length, 0)} rules`,
)
