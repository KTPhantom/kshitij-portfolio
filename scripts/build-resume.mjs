// Builds public/resume-Kshitij.pdf from src/data/portfolio.json — the same
// facts as the site, nothing else. Run: npm run resume
// Needs Microsoft Edge or Google Chrome (headless print-to-PDF).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const data = JSON.parse(readFileSync(join(root, 'src/data/portfolio.json'), 'utf8'))
const out = join(root, 'public/resume-Kshitij.pdf')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Concepts are left out: they repeat the skills above and cost the page
const SKILL_LABELS = {
  languages: 'Languages',
  data_ml: 'Data & ML',
  genai: 'GenAI & agents',
  frontend: 'Frontend',
  backend: 'Backend & APIs',
  databases: 'Databases',
  cloud: 'Cloud',
  tools: 'Tools & DevOps',
}

const { pilot } = data
const { contact, education } = pilot
const missions = [...data.mission_archive.filter((m) => m.featured), ...data.mission_archive.filter((m) => !m.featured)]
const roles = (kind) => data.flight_logs.filter((r) => r.kind === kind)

/** One line of heading: title (+ inline detail) left, dates/place right; then bullets */
const entry = (title, detail, right, bullets) => `
  <div class="entry">
    <div class="row"><h3>${title}${detail ? ` <span class="detail">${detail}</span>` : ''}</h3><span class="when">${esc(right ?? '')}</span></div>
    <ul>${bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
  </div>`

const place = (r) => [r.duration, r.location].filter(Boolean).join(' · ')

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(pilot.name)} — Résumé</title>
<style>
  @page { size: A4; margin: 11mm 13mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 8.8pt/1.32 "Segoe UI", Arial, sans-serif; color: #16171a; }
  header { border-bottom: 2px solid #16171a; padding-bottom: 6pt; margin-bottom: 6pt; }
  h1 { font-size: 20pt; letter-spacing: 0.01em; margin: 0; line-height: 1.1; }
  .role { margin: 2pt 0 4pt; font-size: 10.5pt; color: #3b3d42; }
  .contact { font-size: 8.8pt; color: #3b3d42; }
  .contact a { color: inherit; text-decoration: none; }
  .contact span + span::before { content: "·"; margin: 0 6pt; color: #ff5f1f; }
  h2 { font-size: 9pt; letter-spacing: 0.14em; text-transform: uppercase; margin: 8pt 0 3.5pt; padding-bottom: 1.5pt;
       border-bottom: 0.75pt solid #c9c6c0; color: #16171a; }
  h2::before { content: ""; display: inline-block; width: 6pt; height: 6pt; background: #ff5f1f; margin-right: 6pt; vertical-align: 0.5pt; }
  h3 { font-size: 9.8pt; margin: 0; }
  .entry { margin-bottom: 4.5pt; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 12pt; align-items: baseline; }
  .when { font-size: 8.8pt; color: #3b3d42; white-space: nowrap; }
  .detail { font-weight: 400; font-style: italic; color: #3b3d42; font-size: 8.6pt; }
  ul { margin: 1pt 0 0; padding-left: 12pt; }
  li { margin: 0.4pt 0; }
  .skills { display: grid; grid-template-columns: 7.5em 1fr; gap: 0.5pt 10pt; margin: 0; }
  .skills dt { font-weight: 600; }
  .skills dd { margin: 0; }
  .plain { margin: 0; }
</style></head><body>
<header>
  <h1>${esc(pilot.name)}</h1>
  <p class="role">${esc(pilot.role)} · ${esc(education.degree)}, ${esc(education.short)} · ${esc(pilot.status)}</p>
  <p class="contact">
    <span>${esc(contact.phone)}</span>
    <span><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></span>
    <span><a href="https://${esc(contact.linkedin)}">${esc(contact.linkedin)}</a></span>
    <span><a href="https://${esc(contact.github)}">${esc(contact.github)}</a></span>
  </p>
</header>

<h2>Education</h2>
<div class="entry">
  <div class="row"><h3>${esc(education.base)}, ${esc(education.location.split(',')[0])}</h3><span class="when">${esc(education.duration)}</span></div>
  <p class="plain">${esc(education.degree)} · CGPA ${esc(education.cgpa)} / 10</p>
</div>

<h2>Experience</h2>
${roles('experience').map((r) => entry(`${esc(r.role)} — ${esc(r.base)}`, '', place(r), r.achievements)).join('')}

<h2>Projects</h2>
${missions
  .map((m) =>
    entry(
      esc(m.title),
      '· ' + esc(m.tech.join(', ')) + (m.links?.length ? ` · ${m.links.map((l) => `<a href="${esc(l.href)}">${esc(l.href.replace(/^https?:\/\//, ''))}</a>`).join(', ')}` : ''),
      m.date,
      m.details,
    ),
  )
  .join('')}

<h2>Leadership &amp; community</h2>
${roles('leadership').map((r) => entry(`${esc(r.role)} — ${esc(r.base)}`, '', place(r), r.achievements)).join('')}

<h2>Technical skills</h2>
<dl class="skills">
${Object.entries(SKILL_LABELS)
  .filter(([k]) => data.aircraft_systems[k]?.length)
  .map(([k, label]) => `<dt>${esc(label)}</dt><dd>${esc(data.aircraft_systems[k].join(', '))}</dd>`)
  .join('')}
</dl>

<h2>Certifications</h2>
<ul>${data.certifications.map((c) => `<li>${esc(c.name)} — ${esc(c.issuer)}, ${esc(c.year)}</li>`).join('')}</ul>
</body></html>`

const browser = [
  process.env.RESUME_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p))
if (!browser) throw new Error('No Edge/Chrome found — set RESUME_BROWSER to a Chromium executable')

const dir = mkdtempSync(join(tmpdir(), 'resume-'))
const page = join(dir, 'resume.html')
writeFileSync(page, html)
try {
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--user-data-dir=${join(dir, 'profile')}`,
    `--print-to-pdf=${out}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore', timeout: 60_000 })
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(`Wrote ${out}`)
