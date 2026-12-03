// Baut die statische Seite nach ./public — `node build.mjs`. Optional: esbuild minimiert CSS und JS (ohne esbuild werden die Dateien unverändert ausgeliefert).
// Texte: von www.zurbuchen-therapie.de (Stand 18.11.2026) und aus Pamela Zurbuchens Entwurf. Fließtexte liegen in ./content/*.md.
// Nichts erfunden: keine Zahlen, Stimmen oder Bilder, die nicht vorlagen.
import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const ROOT = dirname(fileURLToPath(import.meta.url))
const OUT = join(ROOT, 'public')
const ORIGIN = 'https://www.zurbuchen-therapie.de'

// CSS und JS: minimiert, mit Inhalts-Kennung in der Adresse, damit sie dauerhaft im Browser bleiben dürfen
let esbuild = null
try { esbuild = await import('esbuild') } catch (e) { console.warn('esbuild fehlt: CSS und JS werden nicht minimiert') }
const asset = (file, loader) => {
  const src = readFileSync(join(OUT, file), 'utf8')
  let out = src
  if (esbuild) { try { out = esbuild.transformSync(src, { loader, minify: true, legalComments: 'none', target: 'es2019' }).code } catch (e) { console.warn('Minimieren fehlgeschlagen:', file, e.message) } }
  const name = file.replace(/\.(css|js)$/, '.min.$1')
  writeFileSync(join(OUT, name), out)
  return `/${name}?v=${createHash('sha1').update(out).digest('hex').slice(0, 8)}`
}
const CSS_URL = asset('styles.css', 'css')
const JS_URL = asset('site.js', 'js')

const P = {
  name: 'Pamela Zurbuchen',
  practice: 'ZeitRaum',
  street: 'Weilheimer Str. 9',
  zip: '86899',
  city: 'Landsberg am Lech',
  phone: '0176-43 45 22 86',
  tel: '+4917643452286',
  mail: 'zurbuchen-therapie@gmx.de',
  areas: ['Landsberg am Lech', 'Kaufering', 'Buchloe', 'Türkheim', 'Bad Wörishofen', 'Schwabmünchen', 'Schongau', 'Dießen am Ammersee', 'Weilheim', 'Mindelheim'],
}
const ADDRESS = `${P.practice}, ${P.street}, ${P.zip} ${P.city}`
const GMAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${P.practice}, ${P.street}, ${P.zip} ${P.city}`)
// Standort-Karte: lädt erst nach einem Klick, vorher geht keine Anfrage an Google.
const MAPS_Q = encodeURIComponent(`${P.practice} ${P.name}, ${P.street}, ${P.zip} ${P.city}`)
const MAPS_ROUTE = 'https://www.google.com/maps/dir/?api=1&destination=' + MAPS_Q
const MAPS_EMBED = 'https://www.google.com/maps?q=' + MAPS_Q + '&hl=de&z=16&output=embed'
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500s7-6 7-11.500a7 7 0 0 0-14 0c0 5.500 7 11.500 7 11.500z"/><circle cx="12" cy="10" r="2.600"/></svg>'
const MAPS = 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(`${P.street}, ${P.zip} ${P.city}`)
const NAV = [['/angebot/', 'Angebot'], ['/ueber-mich/', 'Über mich'], ['/kurse/', 'Kurse'], ['/preise/', 'Preise'], ['/blog/', 'Blog'], ['/kontakt/', 'Kontakt']]


// ── Kleine Auszeichnung für ./content: Absätze, ## und ###, Listen mit "- ", Zitat mit "> ", **fett**, *kursiv*, [Text](Ziel)
const glass = t => t.split(' ').map((w, i) => `<span class="gw" style="--i:${i}">${w}</span>`).join(' ')
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[(.+?)\]\((.+?)\)/g, '<a class="link" href="$2">$1</a>')
const anchor = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const toc = (text, extra = '') => `<aside class="toc rv"><nav aria-label="Auf dieser Seite"><ul>${[...text.matchAll(/^## (.+)$/gm)].map(m => `<li><a href="#${anchor(m[1])}">${inline(m[1])}</a></li>`).join('')}</ul></nav>${extra}</aside>`
const minutes = text => Math.max(1, Math.round(text.split(/\s+/).length / 200))
const md = text => text.trim().split(/\n{2,}/).map(block => {
  const lines = block.split('\n')
  if (block.startsWith('### ')) return `<h3 class="rv">${inline(block.slice(4))}</h3>`
  if (block.startsWith('## ')) return `<h2 class="rv" id="${anchor(block.slice(3))}">${inline(block.slice(3))}</h2>`
  if (block.startsWith('> ')) return `<blockquote class="quote rv">${inline(block.slice(2))}</blockquote>`
  if (lines.every(l => l.startsWith('- '))) {
    return `<ul class="list rv">${lines.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`
  }
  return `<p class="rv">${lines.map(inline).join('<br>')}</p>`
}).join('\n')

const docs = readdirSync(join(ROOT, 'content')).filter(f => f.endsWith('.md')).map(f => {
  const [, head, body] = readFileSync(join(ROOT, 'content', f), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const d = Object.fromEntries(head.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  return { ...d, body }
})
const SERVICE_ORDER = ['/einzeltherapie/', '/paartherapie/', '/jugendcoaching/', '/erziehungsberatung/', '/kommunikationstraining/', '/vortraege-und-schulungen/', '/walk-and-talk/']
const services = SERVICE_ORDER.map(p => docs.find(d => d.path === p))
const posts = docs.filter(d => d.type === 'post').sort((a, b) => b.path.localeCompare(a.path))
const slug = p => p.replace(/\//g, '')

// ── Bausteine
const ld = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`
const picture = (name, [big, small], alt, w, h, attrs = 'loading="lazy" decoding="async"') =>
  `<picture><source type="image/webp" srcset="/img/${name}-${small}.webp ${small}w, /img/${name}-${big}.webp ${big}w" sizes="(max-width: 960px) 74vw, 440px"><img src="/img/${name}-${big}.jpg" srcset="/img/${name}-${small}.jpg ${small}w, /img/${name}-${big}.jpg ${big}w" sizes="(max-width: 960px) 74vw, 440px" width="${w}" height="${h}" alt="${esc(alt)}" ${attrs}></picture>`
const rimg = (name, w, h, alt) => `<picture><source type="image/webp" srcset="/img/${name}-480.webp 480w, /img/${name}-960.webp 960w, /img/${name}-1440.webp 1440w" sizes="(max-width: 960px) 92vw, 520px"><img src="/img/${name}-960.jpg" srcset="/img/${name}-480.jpg 480w, /img/${name}-960.jpg 960w, /img/${name}-1440.jpg 1440w" sizes="(max-width: 960px) 92vw, 520px" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"></picture>`
const portrait = (name, sizes, alt, w, h, caption = '') => `<figure class="portrait rv"><div class="tilt"><div class="frame">${picture(name, sizes, alt, w, h, 'fetchpriority="high" decoding="async"')}</div></div>${caption && `<figcaption><b>${caption.split('|')[0]}</b><span>${caption.split('|')[1]}</span></figcaption>`}</figure>`
const mark = ''
const nameOf = d => d.name.replace('Kommunikationstraining', 'Kommunikations&shy;training').replace('Erziehungsberatung', 'Erziehungs&shy;beratung')
const card = (d, i = 0, goWord = 'Mehr erfahren') => `<a class="card rv" style="--d:${i * 60}ms" href="${d.path}"><h3>${nameOf(d)}</h3><p>${inline(d.card || d.teaser)}</p><span class="go">${goWord}</span></a>`
const book = (thema, cls = 'primary', label = 'Termin anfragen') => `<a class="btn ${cls}" href="/termin/${thema ? '?thema=' + thema : ''}">${label}</a>`

const PRICES = [['Erstgespräch', 'kostenfrei', 'ca. 30 Minuten, zum gegenseitigen Kennenlernen'], ['Einzelsitzung', '100 €', '60 Minuten'], ['Paargespräch', '180 €', '90 Minuten'], ['Jugendcoaching', '100 €', '60 Minuten'], ['Erziehungsberatung', '100 €', '60 Minuten'], ['Onlineberatung', '100 €', '60 Minuten']]
const place = `<a class="place" href="${GMAPS}" target="_blank" rel="noopener"><span class="place-pin" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M10 17.500s5.500-4.700 5.500-9.200a5.500 5.500 0 0 0-11 0c0 4.500 5.500 9.200 5.500 9.200z"/><circle cx="10" cy="8.300" r="2"/></svg></span><span class="place-text"><b>${P.practice}</b><span>${P.street}, ${P.zip} ${P.city}</span></span><span class="place-go">In Google Maps öffnen</span></a>`
const prices = (n = PRICES.length) => `<div class="fees rv">${PRICES.slice(0, n).map(([t, p, s]) => `<div class="fee"><span class="fee-name">${t}</span><span class="fee-note">${s}</span><b class="fee-price">${p}</b></div>`).join('')}</div>`

const cta = (du, title, text, thema) => `
<section class="cta-wrap"><div class="cta rv">
  ${mark}
  <h2>${title || 'Der erste Schritt ist ein Gespräch.'}</h2>
  <p>${text || (du ? 'Das Erstgespräch ist kostenfrei und dauert etwa 30 Minuten. Du oder Deine Eltern können mir schreiben oder mich anrufen.' : 'Das Erstgespräch ist kostenfrei und dauert etwa 30 Minuten.')}</p>
  <div class="actions">${book(thema, 'gold')}<a class="btn on-deep" href="/kontakt/#schreiben">E-Mail schreiben</a></div>
</div></section>`

const stepsShort = () => `<div class="steps-wrap rv" data-steps><span class="steps-line" aria-hidden="true"><i></i></span><ol class="steps">
    <li><h3>Erstgespräch</h3><p>Kostenfrei, etwa 30 Minuten.</p></li>
    <li><h3>Passt es?</h3><p>Wir klären es gemeinsam.</p></li>
    <li><h3>Ihr Rhythmus</h3><p>Meist genügen wenige Termine.</p></li>
  </ol></div>`
const steps = du => `<div class="steps-wrap rv" data-steps><span class="steps-line" aria-hidden="true"><i></i></span><ol class="steps">
    <li><h3>Erstgespräch</h3><p>Kostenfrei, etwa 30 Minuten. ${du ? 'Du erzählst, was Dich gerade bewegt und was sich verändern soll.' : 'Sie schildern, was Sie zurzeit bewegt und was sich verändern soll.'}</p></li>
    <li><h3>Passt es?</h3><p>Gemeinsam klären wir, ob meine Begleitung zu ${du ? 'Deinem' : 'Ihrem'} Anliegen passt.</p></li>
    <li><h3>${du ? 'Dein' : 'Ihr'} Rhythmus</h3><p>${du ? 'Du wählst' : 'Sie wählen'} die Abstände der Sitzungen. Meist genügen wenige Termine.</p></li>
  </ol></div>`

const G = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>'
const STARS = '<span class="stars" role="img" aria-label="5 von 5 Sternen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800L10 14.900l-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z"/></svg><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800L10 14.900l-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z"/></svg><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800L10 14.900l-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z"/></svg><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800L10 14.900l-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z"/></svg><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.600l2.600 5.300 5.800.8-4.200 4.100 1 5.800L10 14.900l-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z"/></svg></span>'
// Drei kleine Zeichnungen, die sich bewegen: Raum, Gehen, Bildschirm
// Zeichnungen: Linien mit Klasse d zeichnen sich beim Erscheinen selbst, f blendet ein, der Rest läuft als ruhige Schleife
const ART_RAW = {
  praxis: `<svg class="art art-praxis" viewBox="0 0 240 150" aria-hidden="true"><defs><clipPath id="zw-win"><rect x="75" y="15" width="42" height="38" rx="4"/></clipPath></defs>
<ellipse class="rug f" style="--i:1" cx="96" cy="125" rx="82" ry="4.500"/>
<g class="lampon"><path class="cone" d="M181 52h18l20 72h-58z"/></g>
<g class="soft"><rect class="pane f" style="--i:4" x="74" y="14" width="44" height="40" rx="5"/><g clip-path="url(#zw-win)"><g class="cloud cw"><path d="M2 10h24a5 5 0 0 0 0-10 8 8 0 0 0-15-2 5.500 5.500 0 0 0-9 4.500A4 4 0 0 0 2 10z" transform="translate(-8 24) scale(.7)"/></g></g><rect class="d" style="--i:4" x="74" y="14" width="44" height="40" rx="5"/><path class="d" style="--i:5" d="M96 14v40M74 34h44"/></g>
<path class="ground d" style="--i:0" d="M10 124h220"/>
<path class="d" style="--i:1" d="M26 116V93a12 12 0 0 1 12-12h26a12 12 0 0 1 12 12v23"/><path class="seat d" style="--i:2" d="M20 105a4 4 0 0 1 4-4h54a4 4 0 0 1 4 4v11H20z"/><path class="d" style="--i:2" d="M25 116v8M77 116v8"/>
<path class="d" style="--i:3" d="M124 116V95a10 10 0 0 1 10-10h22a10 10 0 0 1 10 10v21"/><path class="seat d" style="--i:3" d="M119 106a4 4 0 0 1 4-4h44a4 4 0 0 1 4 4v10h-52z"/><path class="d" style="--i:3" d="M124 116v8M166 116v8"/>
<g class="thin"><path class="d" style="--i:6" d="M91 104h18M100 104v20"/><path class="d" style="--i:7" d="M96 104v-6h8v6M104 99.500h2.500v3H104"/><path class="steam" d="M98 94c-2.500-3 2.500-5 0-8.500"/><path class="steam s2" d="M102.500 94c-2.500-3 2.500-5 0-8.500"/></g>
<path class="d" style="--i:4" d="M190 124V52M182 124h16"/><path class="shade d" style="--i:5" d="M178 52h24l-6-20h-12z"/><ellipse class="bulb" cx="190" cy="53" rx="9" ry="2.600"/><g class="pull"><path class="cord" d="M197.500 52v11"/><circle class="knob" cx="197.500" cy="64.500" r="1.900"/></g>
<circle class="mote" cx="186" cy="98" r="1.100"/><circle class="mote m2" cx="195" cy="106" r=".9"/><circle class="mote m3" cx="182" cy="112" r="1"/>
<path class="pot d" style="--i:6" d="M208 124l-2-11h18l-2 11z"/><g class="leaf" style="transform-origin:215px 113px"><path class="d" style="--i:7" d="M215 113c0-10 4-17 11-20-1 9-4 16-11 20"/></g><g class="leaf l2" style="transform-origin:215px 113px"><path class="d" style="--i:8" d="M215 113c-1-8-5-14-12-15 1 8 5 13 12 15"/></g></svg>`,
  walk: `<svg class="art art-walk" viewBox="0 0 240 150" aria-hidden="true">
<g class="f" style="--i:2"><g class="sunwrap"><circle class="halo" cx="196" cy="38" r="19"/><circle class="sun" cx="196" cy="38" r="11"/></g></g>
<g class="f soft" style="--i:4"><g class="cloud c1"><path d="M2 10h24a5 5 0 0 0 0-10 8 8 0 0 0-15-2 5.500 5.500 0 0 0-9 4.500A4 4 0 0 0 2 10z" transform="translate(0 12)"/></g></g>
<g class="hills"><path class="hillfill" d="M-240 106c40-22 80-22 120 0s80 22 120 0 80-22 120 0 80 22 120 0 80-22 120 0 80 22 120 0V150h-720z"/><path class="hill d" style="--i:0" d="M-240 106c40-22 80-22 120 0s80 22 120 0 80-22 120 0 80 22 120 0 80-22 120 0 80 22 120 0"/></g>
<g class="f" style="--i:3"><g class="pass"><g class="tree"><path d="M40 131v-28"/><path class="crown" d="M40 106c-11 0-17-8-17-17s7-18 17-18 17 9 17 18-6 17-17 17z"/></g></g><g class="pass p2"><g class="tree"><path d="M40 131v-20"/><path class="crown" d="M40 113c-8 0-12-6-12-12s5-13 12-13 12 7 12 13-4 12-12 12z"/></g></g></g>
<g class="f" style="--i:1"><path class="ground run" d="M-40 132h320"/></g>
<g class="enter"><g transform="translate(100 1)"><ellipse class="shadow" cx="1" cy="131" rx="11" ry="1.800"/><g class="walker"><path class="arm a" d="M0 73l-2 12 3 9"/><g class="leg a"><path d="M0 100v15"/><g class="shin"><path d="M0 115v15h5"/></g></g><g class="leg b"><path d="M0 100v15"/><g class="shin"><path d="M0 115v15h5"/></g></g><path class="coat" d="M-6.500 66c3.500-3 9.500-3 13 0 2 10 3.500 22 4 35H-10.500c1-13 2.500-25 4-35z"/><path class="collar" d="M-3 66.500l3 4.500 3-4.500"/><circle class="head" cx="0" cy="55" r="7.500"/><path class="hairfill" d="M-7.500 54.500c-.8-5.800 2.800-10 7.500-10s8 3.800 7.600 9.200c-1.200-2.800-3.600-4.200-6.600-4.200-3.200 0-6 1.600-8.500 5z"/><path class="arm b" d="M0 73l-2 12 3 9"/></g></g><g class="w2" transform="translate(134 5) scale(.9)"><ellipse class="shadow" cx="1" cy="131" rx="11" ry="1.800"/><g class="walker"><path class="arm a" d="M0 73l-2 12 3 9"/><g class="leg a"><path d="M0 100v15"/><g class="shin"><path d="M0 115v15h5"/></g></g><g class="leg b"><path d="M0 100v15"/><g class="shin"><path d="M0 115v15h5"/></g></g><path class="coat" d="M-6 66c3-3 9-3 12 0 2 8 4.500 22 6.500 35H-12.500c2-13 4.500-27 6.500-35z"/><path class="collar" d="M-3.500 67.500c2 2.200 5 2.200 7 0"/><circle class="head" cx="0" cy="55" r="7.500"/><path class="hairfill" d="M-8.200 57c-1.400-8 2.500-13 8.400-13 5 0 8.200 3.600 7.800 8.300-2.700-1.900-5.400-2.800-7.800-2.500-2.600.3-4.300 1.800-5.300 3.700l.4 6.500c.3 1.800 1.400 3 2.800 3.600l-1.900 2.400c-2.700-1.500-4-4.700-4.400-9z"/><path class="arm b" d="M0 73l-2 12 3 9"/></g></g><g class="thin"><g class="say"><rect x="70" y="22" width="26" height="15" rx="7.500"/><path d="M88 37l2.500 4"/><circle class="dot" cx="77.500" cy="29.500" r="1.200"/><circle class="dot d2" cx="83" cy="29.500" r="1.200"/><circle class="dot d3" cx="88.500" cy="29.500" r="1.200"/></g><g class="say y2"><rect x="148" y="30" width="24" height="14" rx="7"/><path d="M154 44l-2.500 4"/><path d="M154.500 37h11"/></g></g></g></svg>`,
  online: `<svg class="art art-online" viewBox="0 0 240 150" aria-hidden="true"><defs><clipPath id="zw-scr"><rect x="53" y="25" width="134" height="84" rx="7"/></clipPath></defs>
<ellipse class="rug f" style="--i:0" cx="120" cy="125" rx="98" ry="4"/>
<rect class="screen d" style="--i:0" x="52" y="24" width="136" height="86" rx="8"/>
<g clip-path="url(#zw-scr)"><path class="glare" d="M60 14h20l-34 110H26z"/></g>
<path class="d" style="--i:1" d="M14 124h212M108 110l-3 14M132 110l3 14"/>
<g class="nod" style="transform-origin:120px 70px"><circle class="head d" style="--i:3" cx="120" cy="58" r="11"/></g><path class="d" style="--i:4" d="M98 96c2-12 10-18 22-18s20 6 22 18"/>
<g class="f thin" style="--i:7"><g class="live"><circle class="ring" cx="64" cy="36" r="3"/><circle class="pt" cx="64" cy="36" r="2.400"/></g><rect class="pip" x="155" y="80" width="26" height="22" rx="5"/><circle cx="168" cy="88" r="3.500"/><path d="M161.500 99.500c1-4 3.500-5.500 6.500-5.500s5.500 1.500 6.500 5.500"/></g>
<g class="bubble b1 thin"><rect x="148" y="34" width="30" height="17" rx="8.500"/><circle class="dot" cx="156.500" cy="42.500" r="1.400"/><circle class="dot d2" cx="163" cy="42.500" r="1.400"/><circle class="dot d3" cx="169.500" cy="42.500" r="1.400"/></g>
<g class="thin"><path class="d" style="--i:5" d="M27 124v-10h11v10M38 117h3v4h-3"/><path class="steam" d="M30.500 109c-2-2.500 2-4 0-7"/><path class="steam s2" d="M34.500 109c-2-2.500 2-4 0-7"/></g>
<path class="pot d" style="--i:6" d="M200 124l-2-10h16l-2 10z"/><g class="leaf" style="transform-origin:206px 114px"><path class="d" style="--i:7" d="M206 114c0-10 4-17 11-20-1 9-4 16-11 20"/></g><g class="leaf l2" style="transform-origin:206px 114px"><path class="d" style="--i:8" d="M206 114c-1-8-5-14-12-15 1 8 5 13 12 15"/></g></svg>`,
}
const ART = Object.fromEntries(Object.entries(ART_RAW).map(([k, v]) => [k, v.replace(/\n/g, '').replace(/class="([^"]*\bd)"/g, 'class="$1" pathLength="1"')]))

const FAQ = [
  ['Was bedeutet systemische Therapie?', 'Systemische Therapie betrachtet Menschen im Zusammenhang mit ihrem Umfeld und ihren Beziehungen. Gemeinsam schauen wir auf Herausforderungen, vorhandene Stärken und neue Perspektiven, damit Veränderungen möglich werden.'],
  ['Wie läuft ein erstes Gespräch ab?', 'Sie schildern, was Sie zurzeit bewegt und was sich verändern soll. Gemeinsam klären wir, ob meine Begleitung zu Ihrem Anliegen passt. Das Erstgespräch ist kostenfrei und dauert etwa 30 Minuten.'],
  ['Gibt es Unterstützung für Jugendliche?', 'Im Jugendcoaching können junge Menschen ihre Gedanken ordnen, eigene Ressourcen entdecken und passende Wege im Umgang mit Herausforderungen entwickeln.'],
  ['Kann ich auch als Elternteil kommen?', 'In der Erziehungsberatung schauen wir auf die Situation in Ihrer Familie und erarbeiten neue Perspektiven für den Alltag und die Kommunikation.'],
  ['Sind Termine online möglich?', 'Ja. Ich begleite Menschen flexibel online oder offline; je nach Anliegen kann ein Gespräch auch in der Natur stattfinden.'],
  ['Was kostet eine Sitzung?', 'Das Erstgespräch ist kostenfrei. Eine Einzelsitzung, ein Jugendcoaching, eine Erziehungsberatung oder eine Onlineberatung kosten 100 € für 60 Minuten, ein Paargespräch 180 € für 90 Minuten.'],
  ['Wo ist die Praxis?', `Im ${ADDRESS}. Ich begleite Klienten aus dem Raum ${P.areas.join(', ')} und Umgebung, online auch deutschlandweit sowie aus Österreich und der Schweiz.`],
]
const faq = `<div class="faq rv">${FAQ.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`

// Zeichen: eine Familie, 24er Raster, nur Linie
const ICO = {
  book: '<path d="M4 5.500c2.500-1 5-1 8 .500v13c-3-1.500-5.500-1.500-8-.500zM20 5.500c-2.500-1-5-1-8 .500v13c3-1.500 5.500-1.500 8-.500z"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.500 3.500 5.500 3.500 8.500s-1 6-3.500 8.500c-2.500-2.500-3.500-5.500-3.500-8.500s1-6 3.500-8.500z"/>',
  mountain: '<path d="M3 19l6-10 4 6 2.500-3.500L21 19z"/><circle cx="17" cy="6" r="1.600"/>',
  cap: '<path d="M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.800V16c1.500 1.500 3.500 2.200 5.500 2.200s4-.7 5.500-2.200v-4.200M21.500 9.500v5"/>',
  talk: '<path d="M4 6.500a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3 2.500v-2.500a2 2 0 0 1-2-2zM16 9.500h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2v2.300l-2.800-2.300H12"/>',
  ban: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>',
  drawer: '<path d="M4.500 4.500h15v15h-15zM4.500 12h15M10 8.200h4M10 15.800h4"/>',
  small: '<path d="M4 7a2.500 2.500 0 0 1 2.500-2.500h11A2.500 2.500 0 0 1 20 7v7a2.500 2.500 0 0 1-2.500 2.500H11l-4 3v-3h-.5A2.500 2.500 0 0 1 4 14z"/><path d="M9 10.700h.01M12 10.700h.01M15 10.700h.01"/>',
  couple: '<circle cx="9" cy="12" r="5.500"/><circle cx="15" cy="12" r="5.500"/>',
  steps: '<path d="M4 19h4v-4h4v-4h4V7h4"/>',
  monitor: '<path d="M4 5.500h16V16H4zM9.500 19.500h5M12 16v3.500"/>',
  kids: '<circle cx="7" cy="9.500" r="2.200"/><circle cx="17" cy="9.500" r="2.200"/><circle cx="12" cy="7.500" r="2.500"/><path d="M3.500 17.500c.4-2.300 1.700-3.500 3.500-3.500M20.500 17.500c-.4-2.300-1.700-3.500-3.500-3.500M7.500 19.500c.5-3 2.200-4.500 4.500-4.500s4 1.500 4.500 4.500"/>',
  peace: '<path d="M5 19c2-7 6-11 14-14M9.500 12.500c-2.500-.5-3.500-2-3.500-4 2 0 3.500 1 3.500 4zM13.500 9c-2-1-2.500-2.500-2-4.500 2 .5 3 2 2 4.500zM12 15c2.500.5 4.500-.3 5.500-2-2-1-4-.6-5.500 2z"/>',
  down: '<path d="M12 4.500v10M8 11l4 4 4-4M5 19.500h14"/>',
  user: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 19.500c.8-4 3.500-6 7-6s6.200 2 7 6"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11M4.500 7h.01M4.500 12h.01M4.500 17h.01"/>',
  pin: '<path d="M12 20.500s6.500-5.500 6.500-10.800a6.500 6.500 0 0 0-13 0c0 5.300 6.500 10.800 6.500 10.800z"/><circle cx="12" cy="9.800" r="2.300"/>',
  area: '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  phone: '<path d="M8 3.800l-2.600.5a1.200 1.200 0 0 0-1 1.300c.6 7.400 6.600 13.400 14 14a1.200 1.200 0 0 0 1.300-1l.5-2.600a1.200 1.200 0 0 0-.7-1.300l-2.900-1.200a1.200 1.200 0 0 0-1.300.3l-1.100 1.300a9.600 9.600 0 0 1-5.400-5.400l1.300-1.100a1.200 1.200 0 0 0 .3-1.300L9.300 4.500A1.200 1.200 0 0 0 8 3.800z"/>',
  mail: '<path d="M4 6.500h16v11H4zM4.500 7l7.500 6 7.500-6"/>',
  cal: '<path d="M4.500 6h15v13.500h-15zM4.500 10.500h15M8.500 3.500v4M15.500 3.500v4"/>',
}
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`
const glance = `
<div class="infos">
  <div class="info rv">${ico('user')}<div><h3>Wer</h3><p>${P.name}, systemische und traumasensible Therapeutin und Coach, Dipl. Sozialpädagogin (FH), seit über 18 Jahren selbstständig.</p></div></div>
  <div class="info rv" style="--d:60ms">${ico('pin')}<div><h3>Wo</h3><p>${ADDRESS}, sowie online und als Walk and Talk.</p><p><a class="link" href="${GMAPS}" target="_blank" rel="noopener">In Google Maps öffnen</a></p></div></div>
  <div class="info rv">${ico('phone')}<div><h3>Telefon</h3><p><a class="info-big" href="tel:${P.tel}">${P.phone}</a></p><p>Bitte auf den Anrufbeantworter sprechen, ich rufe zurück.</p></div></div>
  <div class="info rv" style="--d:60ms">${ico('mail')}<div><h3>E-Mail</h3><p><a class="info-big" href="mailto:${P.mail}">${P.mail}</a></p><p><a class="link" href="#schreiben">Oder direkt hier schreiben</a></p></div></div>
  <div class="info is-wide rv">${ico('list')}<div><h3>Angebot</h3><p class="info-tags">${services.map(s => `<a href="${s.path}">${s.name}</a>`).join('')}</p></div></div>
  <div class="info rv">${ico('area')}<div><h3>Einzugsgebiet</h3><p>${P.areas.join(', ')} und Umgebung. Online deutschlandweit, in Österreich und der Schweiz.</p></div></div>
  <div class="info rv" style="--d:60ms">${ico('cal')}<div><h3>Schulferien</h3><p>Während der bayerischen Schulferien ist die Praxis nicht besetzt. Danach melde ich mich, so schnell es mir möglich ist.</p></div></div>
</div>
<figure class="raum-wide rv"><picture><source type="image/webp" srcset="/img/raum-weit-960.webp 960w, /img/raum-weit-1920.webp 1920w, /img/raum-weit-2880.webp 2880w" sizes="(max-width: 1240px) 94vw, 1200px"><img src="/img/raum-weit-1920.jpg" srcset="/img/raum-weit-960.jpg 960w, /img/raum-weit-1920.jpg 1920w, /img/raum-weit-2880.jpg 2880w" sizes="(max-width: 1240px) 94vw, 1200px" width="2880" height="1920" alt="Praxisraum ZeitRaum in Landsberg am Lech: zwei Sessel, Beistelltisch, Stehlampe, Liege am Fenster und Landschaftsbild" loading="lazy" decoding="async"></picture></figure>
<div class="anfahrt rv">
  <figure class="anfahrt-foto">${rimg('raum-eingang', 1500, 2000, 'Eingang der Praxis ZeitRaum in Landsberg am Lech: Glastür mit der orangen Schrift ZeitRaum und Blick in den Flur')}</figure>
  <div class="anfahrt-karte">
    <div class="anfahrt-map" data-map><button class="loc-load" type="button" data-map-load data-src="${MAPS_EMBED}">${PIN}<b>Karte laden</b></button></div>
    <div class="anfahrt-body">
      <h3>So finden Sie mich</h3>
      <p>${P.practice}<br>${P.street}, ${P.zip} ${P.city}</p>
      <div class="anfahrt-acts"><a class="btn primary" href="${MAPS_ROUTE}" target="_blank" rel="noopener">Route planen</a><a class="btn" href="${GMAPS}" target="_blank" rel="noopener">In Google Maps öffnen</a></div>
      <p class="small">Beim Laden der Karte wird eine Verbindung zu Google hergestellt.</p>
    </div>
  </div>
</div>`
const contactForm = `
<form class="cform rv" id="kontakt-form" method="post" action="/api/anfrage" data-mail="${P.mail}" novalidate>
  <input type="hidden" name="art" value="kontakt">
  <p class="cform-trap" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></p>
  <label class="cfield"><span>Name <i aria-hidden="true">*</i></span><input placeholder=" " type="text" name="name" autocomplete="name" required minlength="2" maxlength="120"></label>
  <div class="cform-row">
    <label class="cfield"><span>E-Mail <i aria-hidden="true">*</i></span><input placeholder=" " type="email" name="email" autocomplete="email" inputmode="email" required maxlength="160"></label>
    <label class="cfield"><span>Telefon (optional)</span><input placeholder=" " type="tel" name="telefon" autocomplete="tel" inputmode="tel" maxlength="40"></label>
  </div>
  <label class="cfield"><span>Ihre Nachricht <i aria-hidden="true">*</i></span><textarea name="nachricht" rows="5" required minlength="5" maxlength="1500" placeholder="Worum geht es? Wann erreiche ich Sie am besten?"></textarea></label>
  <label class="ccheck"><input type="checkbox" name="einwilligung" value="1" required><span>Ich willige ein, dass meine Angaben, auch zu meiner Gesundheit, zur Beantwortung meiner Nachricht verarbeitet werden. Widerruf jederzeit möglich. <a class="link" href="/datenschutz/">Datenschutz</a></span></label>
  <p class="cform-error" data-cform-error role="alert" hidden></p>
  <div class="cform-end"><button class="btn primary" type="submit">Nachricht senden</button><p class="small">Bitte keine Notfälle über dieses Formular. In akuten Krisen: Telefonseelsorge 0800 111 0 111.</p></div>
  <div class="cform-done" data-cform-done hidden tabindex="-1"><h3>Danke, Ihre Nachricht ist angekommen.</h3><p>Ich melde mich bei Ihnen. Während der bayerischen Schulferien kann es etwas länger dauern.</p></div>
</form>`

// Kursdetails, früher als PDF-Kursblatt: jetzt direkt auf der Seite in einem Fenster
const COURSE_INFO = [
  { lead: 'Steckt ihr mitten im Übergang vom Paar zur Familie oder seid gerade Eltern geworden? Ihr merkt, dass sich etwas verändert, Konflikte sich mehren und die Paarbeziehung anders geworden ist?', points: ['Was macht unsere Partnerschaft wieder lebendig, und wie halten wir sie lebendig?', 'Wie gehen wir achtsam und wertschätzend miteinander um und kommunizieren besser?', 'Wie kann eine Krise als Chance genutzt werden?', 'Wie finden wir gute Entscheidungen in wichtigen Lebensfragen?'], how: 'In Kurzvorträgen geht es um typische Paarsituationen. Jedes Paar kann eigene Themen einbringen und lernt in Übungen die eigene Paardynamik, Ressourcen und individuelle Lösungen kennen. Die meiste Zeit verbringt ihr als Paar miteinander.', info: [['Wann', 'Samstag und Sonntag, jeweils 10 bis 17 Uhr. Neuer Termin, sobald genügend Anmeldungen da sind.'], ['Wo', 'ZeitRaum, Weilheimer Str. 9, Landsberg am Lech'], ['Gruppe', 'maximal 3 Paare'], ['Kursgebühr', '250 € pro Paar']] },
  { lead: 'Mehr Gelassenheit und Ruhe im Erziehungsalltag, hin zu einem wertschätzenden Miteinander. Gute Erziehung lässt sich lernen, üben und verbessern, wie Lesen und Schreiben auch.', points: ['Bindungsstarke, tragfähige und wertschätzende Erziehungsmethoden kennenlernen', 'Sinnvolle Grenzen setzen', 'Erfahren, wie Ihr Kind besser kooperiert', 'Ihr Kind gut begleiten und ermutigen'], how: 'Das Elterntraining ist angelehnt an die STEP-Methode und unterstützt Eltern in ihrer Erziehungs- und Beziehungsarbeit. Freiwillige Nachtreffen helfen, das Gelernte in der Familie zu festigen.', info: [['Wann', 'Wochenendseminar Freitag bis Sonntag. Nächster Termin auf Anfrage.'], ['Wo', 'ZeitRaum, Weilheimer Str. 9, Landsberg am Lech'], ['Gruppe', 'maximal 8 Personen'], ['Kursgebühr', '200 € pro Person, für Paare 20 % Rabatt']], note: 'Bitte das Alter des Kindes bei der Anmeldung angeben.' },
  { lead: 'Dasselbe Elterntraining als Online-Kurs, bequem von zu Hause aus. Für mehr Gelassenheit und Ruhe im Erziehungsalltag.', points: ['Bindungsstarke, tragfähige und wertschätzende Erziehungsmethoden kennenlernen', 'Sinnvolle Grenzen setzen', 'Erfahren, wie Ihr Kind besser kooperiert', 'Ihr Kind gut begleiten und ermutigen'], how: 'Zehn Treffen, angelehnt an die STEP-Methode. Beim ersten Treffen werden alle weiteren Termine gemeinsam mit der Gruppe abgesprochen. Freiwillige Nachtreffen helfen, dranzubleiben.', info: [['Wann', '10 Treffen, samstags 10:30 bis 12:30 Uhr. Start auf Anfrage.'], ['Wo', 'online'], ['Gruppe', 'maximal 6 Personen'], ['Kursgebühr', '200 € pro Person, für Paare 20 % Rabatt']], note: 'Bitte das Alter des Kindes bei der Anmeldung angeben.' },
  { lead: 'Für Kinder ist die Trennung der Eltern oft ein einschneidendes Erlebnis. In der Gruppe bekommen sie Raum, mit der veränderten Lebenssituation besser umgehen zu lernen, und emotionale Unterstützung.', points: ['Elternabend mit Hinweisen, wie Eltern ihr Kind zu Hause unterstützen können', 'Im geschützten Rahmen über Gedanken, Gefühle, Ängste und Wünsche sprechen', 'Gefühle wahrnehmen, zulassen und ausdrücken, auch Scham überwinden', 'Eigene Ressourcen und neue Lösungen kennenlernen', 'Selbstwert stärken und eine eigenständige Beziehung zu beiden Eltern aufbauen'], how: 'Zwei Gruppen nach Alter: 8 bis 10 Jahre und 11 bis 13 Jahre.', info: [['Wann', 'wöchentlich, 10 Treffen, 17 bis 18 Uhr. Start, sobald genügend Anmeldungen da sind.'], ['Wo', 'ZeitRaum, Weilheimer Str. 9, Landsberg am Lech'], ['Gruppe', 'maximal 4 Kinder'], ['Kursgebühr', '200 € pro Kind, Geschwister 10 % Rabatt']], note: 'Bitte das Alter des Kindes bei der Anmeldung angeben.' },
]
const courseSheet = (c, i, t, ic) => `<dialog class="sheet course-sheet" id="kurs-${i}" aria-labelledby="kurs-${i}-t">
  <div class="sheet-in" tabindex="-1">
    <div class="sheet-grip" aria-hidden="true"><span></span></div>
    <button class="sheet-x" type="button" data-sheet-close aria-label="Schließen"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
    <span class="course-ico">${ico(ic)}</span>
    <h2 id="kurs-${i}-t">${t}</h2>
    <p class="sheet-lead">${c.lead}</p>
    <h3>Darum geht es</h3>
    <ul class="cs-points">${c.points.map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="cs-how">${c.how}</p>
    <dl class="cs-info">${c.info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${c.note ? `<p class="cs-note">${c.note}</p>` : ''}
    <div class="cs-acts"><a class="btn primary" href="/termin/?thema=kurs">Kurs anfragen</a></div>
  </div>
</dialog>`
const COURSES = [
  ['couple', 'Eltern sein, Paar bleiben', 'Seitdem die Kinder da sind, ist alles anders? Streit nimmt zu, die Liebe ab? Dann lade ich herzlich zu diesem Paar-Seminar ein.', 'Wochenendseminar, maximal 3 Paare', '/downloads/eltern-sein-paar-bleiben.pdf'],
  ['steps', 'Schritt für Schritt als Eltern fit', 'Mehr Gelassenheit und Ruhe im Erziehungsalltag. Das Elterntraining hilft, ein kooperatives und konfliktärmeres Zusammenleben in der Familie zu entwickeln.', 'Wochenendseminar im ZeitRaum, maximal 8 Personen', '/downloads/schritt-fuer-schritt-als-eltern-fit.pdf'],
  ['monitor', 'Schritt für Schritt als Eltern fit, online', 'Dasselbe Elterntraining als Online-Kurs, von zu Hause aus.', 'Online-Kurs, 10 Treffen, maximal 6 Personen', '/downloads/schritt-fuer-schritt-als-eltern-fit-online.pdf'],
  ['kids', 'Gruppe für Trennungs- und Scheidungskinder', 'In dem Gruppenangebot wird Kindern der Raum und die Möglichkeit gegeben, mit der Scheidung oder Trennung ihrer Eltern besser zurechtzukommen.', 'Für Kinder von 8 bis 13 Jahren, 10 Treffen, maximal 4 Kinder', '/downloads/gruppe-trennungs-und-scheidungskinder.pdf'],
]

// ── Strukturierte Daten
const business = {
  '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': ORIGIN + '/#praxis',
  name: `${P.name}, ${P.practice}`,
  description: 'Systemische und traumasensible Therapie in Landsberg am Lech: Einzel- und Paartherapie, Jugendcoaching und Erziehungsberatung, in der Praxis, online und als Walk and Talk.',
  url: ORIGIN + '/', logo: ORIGIN + '/img/icon-512.png', telephone: P.tel, email: P.mail, priceRange: '€€',
  address: { '@type': 'PostalAddress', streetAddress: P.street, postalCode: P.zip, addressLocality: P.city, addressRegion: 'Bayern', addressCountry: 'DE' },
  areaServed: [...P.areas.map(a => ({ '@type': 'City', name: a })), { '@type': 'Country', name: 'Deutschland' }, { '@type': 'Country', name: 'Österreich' }, { '@type': 'Country', name: 'Schweiz' }],
  availableLanguage: 'de', founder: { '@id': ORIGIN + '/#pamela-zurbuchen' }, employee: { '@id': ORIGIN + '/#pamela-zurbuchen' },
  slogan: 'Systemische und traumasensible Einzel- und Paartherapie', currenciesAccepted: 'EUR', hasMap: GMAPS,
  contactPoint: { '@type': 'ContactPoint', contactType: 'Terminanfrage', email: P.mail, telephone: P.tel, availableLanguage: 'de', areaServed: 'DE' },
  knowsAbout: ['Systemische Therapie', 'Traumasensible Begleitung', 'Paartherapie', 'Jugendcoaching', 'Erziehungsberatung', 'Kommunikationstraining', 'Walk and Talk', 'Onlineberatung'],
  image: [ORIGIN + '/img/pamela-zurbuchen-992.jpg', ORIGIN + '/img/og.jpg', ORIGIN + '/img/pamela-zurbuchen-praxis-764.jpg', ORIGIN + '/img/raum-ueberblick-1440.jpg', ORIGIN + '/img/raum-lampe-1440.jpg', ORIGIN + '/img/raum-liege-1440.jpg', ORIGIN + '/img/raum-ueberblick-1440.jpg', ORIGIN + '/img/raum-fenster-1440.jpg'],
  photo: [{ '@type': 'ImageObject', url: ORIGIN + '/img/raum-ueberblick-1440.jpg', caption: 'Blick in die Praxis ZeitRaum in Landsberg am Lech' }, { '@type': 'ImageObject', url: ORIGIN + '/img/raum-lampe-1440.jpg', caption: 'Praxisraum mit warmem Licht' }, { '@type': 'ImageObject', url: ORIGIN + '/img/raum-liege-1440.jpg', caption: 'Liege mit Decke am Fenster' }, { '@type': 'ImageObject', url: ORIGIN + '/img/raum-ueberblick-1440.jpg', caption: 'Überblick über den Praxisraum ZeitRaum' }, { '@type': 'ImageObject', url: ORIGIN + '/img/raum-fenster-1440.jpg', caption: 'Praxisraum mit Blick zum Fenster' }],
  makesOffer: PRICES.map(([t, p, s]) => ({ '@type': 'Offer', name: `${t} (${s.split(',')[0]})`, price: p === 'kostenfrei' ? '0' : p.replace(' €', ''), priceCurrency: 'EUR' })),
  potentialAction: { '@type': 'ReserveAction', name: 'Termin anfragen', target: ORIGIN + '/termin/' },
}
const person = {
  '@context': 'https://schema.org', '@type': 'Person', '@id': ORIGIN + '/#pamela-zurbuchen', name: P.name,
  jobTitle: 'Systemische und traumasensible Therapeutin und Coach, Dipl. Sozialpädagogin (FH)',
  image: ORIGIN + '/img/pamela-zurbuchen-992.jpg', url: ORIGIN + '/ueber-mich/', worksFor: { '@id': ORIGIN + '/#praxis' },
  description: 'Dipl. Sozialpädagogin (FH) und Systemische Therapeutin (IFW), seit über 18 Jahren selbstständig in Landsberg am Lech.',
  hasCredential: [
    { '@type': 'EducationalOccupationalCredential', name: 'Dipl. Sozialpädagogin (FH)', credentialCategory: 'degree' },
    { '@type': 'EducationalOccupationalCredential', name: 'Systemische Therapeutin (IFW)', credentialCategory: 'certification' },
  ],
  knowsAbout: ['Systemische Therapie', 'Traumasensible Begleitung', 'Paartherapie', 'Jugendcoaching', 'Erziehungsberatung', 'Bindungspsychotherapie', 'Kommunikationstraining'],
}
const PROVIDER = { '@type': 'ProfessionalService', '@id': ORIGIN + '/#praxis', name: `${P.name}, ${P.practice}`, url: ORIGIN + '/', address: business.address }
const AUTHOR = { '@type': 'Person', '@id': ORIGIN + '/#pamela-zurbuchen', name: P.name, url: ORIGIN + '/ueber-mich/' }
const PUBLISHER = { '@type': 'Organization', '@id': ORIGIN + '/#praxis', name: `${P.name}, ${P.practice}`, url: ORIGIN + '/', logo: { '@type': 'ImageObject', url: ORIGIN + '/img/icon-512.png', width: 512, height: 512 } }
const crumbs = (...items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Start', '/'], ...items].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + path })) })

// ── Seiten
const pages = []

pages.push({
  path: '/',
  title: 'Systemische Therapie und Paartherapie in Landsberg am Lech | Pamela Zurbuchen',
  desc: 'Systemische und traumasensible Einzel- und Paartherapie, Jugendcoaching und Erziehungsberatung in Landsberg am Lech. In der Praxis, online oder als Walk and Talk. Erstgespräch kostenfrei.',
  ld: [business, person, { '@context': 'https://schema.org', '@type': 'WebSite', '@id': ORIGIN + '/#website', name: P.name, url: ORIGIN + '/', inLanguage: 'de', publisher: { '@id': ORIGIN + '/#praxis' } }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  body: `
<div class="hero-stack" aria-hidden="true"><i></i><i></i></div>
<section class="hero hero-photo"><i class="hero-tilt" aria-hidden="true"></i><i class="hero-tilt t2" aria-hidden="true"></i>
  <picture class="hero-bg"><source type="image/webp" media="(max-width: 960px)" srcset="/img/hero-900.webp"><source type="image/webp" media="(min-width: 1500px)" srcset="/img/hero-2400.webp"><source type="image/webp" srcset="/img/hero-1366.webp"><img src="/img/hero-1366.jpg" width="1366" height="768" alt="Pamela Zurbuchen, systemische und traumasensible Therapeutin in Landsberg am Lech, lächelnd im Freien" fetchpriority="high" decoding="async"></picture>
  <div class="wrap hero-grid">
  <div class="hero-card">
    <h1 class="glass">${glass('Systemische und traumasensible Therapie in')} <span class="place-h">${['Landsberg', 'am&nbsp;Lech'].map((w, i) => `<span class="gw" style="--i:${i + 5}">${w}</span>`).join(' ')}</span></h1>
    <p class="lead rv" style="--d:80ms">In der Praxis, online oder im Gehen.</p>
    <form class="quick rv" style="--d:160ms" action="/termin/" method="get" aria-label="Termin anfragen">
      <p class="quick-line">Ich interessiere mich für <label><span class="sr">Anliegen</span><select name="thema"><option value="" selected disabled hidden>Thema wählen</option><option value="einzeltherapie">Einzeltherapie</option><option value="paartherapie">Paartherapie</option><option value="jugendcoaching">Jugendcoaching</option><option value="erziehungsberatung">Erziehungsberatung</option><option value="kurs">Kurse und Trainings</option><option value="offen">Orientierung</option></select></label>. Am liebsten <label><span class="sr">Form</span><select name="ort"><option value="" selected disabled hidden>Ort wählen</option><option value="praxis">in der Praxis</option><option value="online">online</option><option value="walk">beim Walk and Talk</option><option value="egal">egal wo</option></select></label> und <label><span class="sr">Wunschzeit</span><select name="zeit"><option value="" selected disabled hidden>Zeit wählen</option><option value="vormittags">vormittags</option><option value="nachmittags">nachmittags</option><option value="abends">am frühen Abend</option><option value="flexibel">flexibel</option></select></label>.</p>
      <div class="quick-foot"><button class="btn primary" type="submit">Termin anfragen</button><ul class="quick-facts"><li><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>Erstgespräch kostenfrei</li><li><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 4.8V8l2.200 1.400"/></svg>ca. 30 Minuten</li></ul></div>
    </form>
  </div>
</div>
</section>

<section class="trust-strip"><div class="wrap">
  <a class="g-badge rv" href="#stimmen">${G}<span><b>5,0 ${STARS}</b><small>Google-Bewertungen</small></span></a>
  <ul class="quals rv" style="--d:80ms"><li>Dipl. Sozialpädagogin (FH)</li><li>Systemische Therapeutin (IFW)</li><li>Seit über 18 Jahren selbstständig</li></ul>
</div></section>

<section class="section" id="angebot"><div class="wrap split">
  <h2 class="rv">Was beschäftigt Sie gerade?</h2>
  <ul class="links rv">
    <li><a href="/einzeltherapie/">Ich bin erschöpft <span>Einzeltherapie</span></a></li>
    <li><a href="/paartherapie/">Wir verstehen uns nicht mehr <span>Paartherapie</span></a></li>
    <li><a href="/erziehungsberatung/">Der Familienalltag ist anstrengend <span>Erziehungsberatung</span></a></li>
    <li><a href="/jugendcoaching/">Schule, Freunde, Zukunft <span>Jugendcoaching</span></a></li>
    <li><a href="/kommunikationstraining/">Unser Team redet aneinander vorbei <span>Kommunikationstraining</span></a></li>
    <li><a href="/termin/">Ich weiß es noch nicht genau <span>Erstgespräch</span></a></li>
  </ul>
</div></section>

<section class="deep">${mark}<div class="wrap">
  <figure class="rv">
    <blockquote class="quote">„Ich weiß, dass ich nichts weiß – alles hat einen Sinn.“</blockquote>
    <figcaption class="lead quote-by"><a class="link" href="/ueber-mich/">Mehr über mich</a></figcaption>
  </figure>
</div></section>


<section class="section"><div class="wrap">
  <div class="head rv"><h2>So beginnt es</h2></div>
  ${stepsShort()}
</div></section>

<section class="section"><div class="wrap">
  <div class="head rv"><h2>Sie entscheiden, was Ihnen guttut</h2></div>
  <div class="grid g3 ways">
    <div class="way rv">${ART.praxis}<h3>In der Praxis</h3><p>${P.street}, ${P.city}</p></div>
    <div class="way rv" style="--d:90ms">${ART.walk}<h3>Walk and Talk</h3><p>Im Gehen kommt vieles in Fluss.</p></div>
    <div class="way rv" style="--d:180ms">${ART.online}<h3>Online</h3><p>Deutschlandweit, Österreich und Schweiz.</p></div>
  </div>
</div></section>


<section class="section" id="raum"><div class="wrap">
  <div class="head rv"><h2>Ein Raum zum Ankommen</h2><p>Warmes Licht, bequeme Sessel und Zeit zum Durchatmen: So sieht die Praxis in der ${P.street} aus.</p></div>
  <div class="raum">
    <figure class="raum-a rv">${rimg('raum-ueberblick', 2048, 1587, 'Blick in die Praxis ZeitRaum in Landsberg am Lech: zwei Sessel, Beistelltisch, Stehlampe, Liege und Fenster mit Vorhang')}</figure>
    <figure class="raum-b rv" style="--d:80ms">${rimg('raum-lampe', 3060, 4080, 'Praxisraum mit warmem Licht der Stehlampe, Blumen und Taschentüchern auf dem Beistelltisch')}</figure>
    <figure class="raum-c rv" style="--d:160ms">${rimg('raum-liege', 3060, 4080, 'Liege mit Kissen und Decke am Fenster der Praxis, daneben Gräser in einer Vase')}</figure>
  </div>
</div></section>

<section class="section tinted" id="stimmen"><div class="wrap">
  <div class="rev-head rv"><h2>Was Menschen über die Begleitung sagen</h2></div>
  <div class="grid g2">
    <figure class="card voice rv"><div class="voice-top">${STARS}${G}</div><blockquote class="quote">„Pamela Zurbuchen hat eine sehr angenehme und einfühlsame Art! Außerdem die Fähigkeit aufmerksam zu …“</blockquote><figcaption><b>Brigitte B.</b><span>Google-Rezension, Auszug</span></figcaption></figure>
    <figure class="card voice rv" style="--d:80ms"><div class="voice-top">${STARS}${G}</div><blockquote class="quote">„Seit Jahren suche ich bei Frau Zurbuchen Rat bei Erziehungsfragen. Mit ihrem Feingefühl hatte sie bisher immer den richtigen Riecher …“</blockquote><figcaption><b>Angie L.</b><span>Google-Rezension, Auszug</span></figcaption></figure>
    <figure class="card voice voice-wide rv" style="--d:120ms">${STARS}<blockquote class="quote">„Pamela hat mich über mehrere Jahre sehr einfühlsam in ganz unterschiedlichen Themenbereichen begleitet, von der Persönlichkeitsentwicklung bis hin zu Kindererziehungsfragen und diversen Alltagsthemen. Meine Bedürfnisse standen dabei immer im Zentrum, und Pamela hat es immer verstanden, mir das mitzugeben, was mir in dem Moment am meisten half. Gleichzeitig war es ihr immer ein grosses Anliegen, dass ich nicht von ihr abhängig wurde und dass ich mir selbst helfen kann, mit ganz vielen sehr hilfreichen und alltagsnahen Tipps und Tricks. Ich bin Pamela sehr dankbar für alles, was sie mir mit auf den Weg gegeben hat, und kann sie wärmstens empfehlen!“</blockquote><figcaption><b>Pascale</b><span>Rückmeldung einer Klientin</span></figcaption></figure>
  </div>
  <p class="small rev-note rv">Die ersten beiden Stimmen sind Auszüge aus öffentlichen Google-Rezensionen, Stand November 2026, unverändert übernommen; die dritte ist eine Rückmeldung per E-Mail, die ich mit Einverständnis der Verfasserin veröffentliche. Ob die Bewertenden meine Leistungen tatsächlich in Anspruch genommen haben, wird nicht überprüft.</p>
  <div class="rev-score rv"><div class="g-badge">${G}<span><b>5,0 ${STARS}</b><small>Google-Bewertungen</small></span></div></div>
</div></section>


<section class="section"><div class="wrap">
  <div class="head rv"><h2>Was eine Sitzung kostet</h2><p><a class="btn btn-more" href="/preise/">Alle Preise</a></p></div>
  ${prices(3)}
</div></section>

<section class="section"><div class="wrap">
  <div class="head rv"><h2>Kurse und Gedanken</h2></div>
  <div class="bento">
    <a class="tile tile-deep rv" href="/kurse/"><span class="tile-ico">${ico('couple')}</span><span class="tile-kind">Kurse und Seminare</span><h3>Für Eltern, Paare und Kinder</h3><ul class="tile-list">${COURSES.filter(c => !/online/i.test(c[1])).map(c => `<li>${c[1]}</li>`).join('')}</ul><span class="tile-go">Alle Kurse ansehen</span></a>
    <a class="tile tile-blush rv" style="--d:120ms" href="/blog/"><span class="tile-ico">${ico('book')}</span><span class="tile-kind">Blog</span><h3>Gedanken und Impulse</h3><ul class="tile-list">${posts.slice(0, 3).map(d => `<li>${d.name}</li>`).join('')}</ul><span class="tile-go">Weiterlesen</span></a>
  </div>
</div></section>

<section class="section"><div class="wrap split faq-split">
  <div class="rv"><h2>Häufige Fragen</h2><a class="btn btn-more" href="/kontakt/">Frage stellen</a></div>
  ${faq}
</div></section>
${cta()}`,
})

const SVC_ART = {
  '/einzeltherapie/': ART.praxis,
  '/walk-and-talk/': ART.walk,
  '/paartherapie/': `<svg class="art art-svc art-paar" viewBox="0 0 240 150" aria-hidden="true">
<ellipse class="rug" cx="120" cy="127" rx="96" ry="4.500"/>
<g class="soft"><rect class="pane" x="98" y="14" width="44" height="36" rx="5"/><rect x="98" y="14" width="44" height="36" rx="5"/><path d="M120 14v36M98 32h44"/></g>
<path stroke="var(--wine-300)" d="M12 126h216"/>
<g transform="translate(74 0) scale(1 1)"><path class="seat" d="M-20 124V84a8 8 0 0 1 8-8h2v32h28v8H-12v8"/><path d="M-16 116v8M16 116v8"/><circle class="head" cx="0" cy="58" r="7.500"/><path class="coat" d="M-7 70c3-3 11-3 14 0l2 36H-8z"/><path d="M-2 106h20v20h4"/><path d="M7 76l8 14 7-3"/></g><g transform="translate(166 0) scale(-1 1)"><path class="seat" d="M-20 124V84a8 8 0 0 1 8-8h2v32h28v8H-12v8"/><path d="M-16 116v8M16 116v8"/><circle class="head" cx="0" cy="58" r="7.500"/><path class="coat" d="M-7 70c3-3 11-3 14 0l2 36H-8z"/><path d="M-2 106h20v20h4"/><path d="M7 76l8 14 7-3"/></g>
<g class="thin"><path d="M108 108h24M120 108v18"/><path d="M111 108v-5h6v5M125 108v-5h6v5"/><path class="steam" d="M114 99c-2-2.500 2-4 0-7"/><path class="steam s2" d="M128 99c-2-2.500 2-4 0-7"/></g>
<g class="thin"><g class="say"><rect class="seat" x="70" y="28" width="30" height="16" rx="8"/><path d="M80 44l-2 4"/><circle class="dot" cx="78" cy="36" r="1.200"/><circle class="dot d2" cx="85" cy="36" r="1.200"/><circle class="dot d3" cx="92" cy="36" r="1.200"/></g><g class="say y2"><rect class="seat" x="140" y="28" width="30" height="16" rx="8"/><path d="M160 44l2 4"/><path d="M148 36h14"/></g></g>
<g class="sway"><path class="pot" d="M214 126l-2-10h14l-2 10z"/><path d="M219 116c0-9 4-15 10-18-1 8-4 14-10 18M219 116c-1-7-4-12-10-13 1 7 4 11 10 13"/></g>
</svg>`,
  '/jugendcoaching/': `<svg class="art art-svc art-jug" viewBox="0 0 240 150" aria-hidden="true"><g><g class="rise"><circle cx="186" cy="92" r="26" fill="var(--blush-300)" stroke="none" opacity=".3"/><circle class="glowsun" cx="186" cy="92" r="15" fill="var(--blush-300)" stroke="none"/></g></g>
<path class="hillback" d="M-4 100c30-14 60-16 92-8s66 10 96 0 40-10 60-6V150H-4z"/><path class="hillfill" d="M-4 100c30-14 60-16 92-8s66 10 96 0 40-10 60-6V150H-4z"/>
<path class="hillfill" d="M-4 118c40-10 84-10 124-2s80 6 124-4V150H-4z"/>
<path stroke="var(--wine-300)" d="M-4 100c30-14 60-16 92-8s66 10 96 0 40-10 60-6"/>
<path class="road" d="M70 150c8-14 30-22 52-28s38-14 46-26c-2 12-14 22-34 30s-34 14-40 24z"/>
<path class="road" d="M150 112c10-2 22-4 34-10-8 8-20 12-30 14z"/>
<g class="tree"><path stroke="var(--wine-300)" d="M40 104V92"/><path class="crown" d="M40 94c-8 0-12-6-12-12s5-13 12-13 12 7 12 13-4 12-12 12z"/></g>
<g class="tree t2"><path stroke="var(--wine-300)" d="M214 98v-9"/><path class="crown" d="M214 91c-6 0-9-4-9-9s4-10 9-10 9 5 9 10-3 9-9 9z"/></g>
<g transform="translate(66 1)"><ellipse class="shadow" cx="0" cy="130.500" rx="11" ry="1.800"/><path d="M-3 101v29M3.500 101v29"/><path class="seat" d="M-13 72h7v20h-7a3 3 0 0 1-3-3V75a3 3 0 0 1 3-3z"/><path class="coat" d="M-6 66c3-3 9-3 12 0 2 10 3 22 4 35H-10c1-13 2-25 4-35z"/><circle class="head" cx="0" cy="55" r="7.500"/><path d="M-7.500 52c2-6 13-6 15 0"/><path d="M6 72l6 13"/></g>
<g transform="translate(140 0)"><path d="M10 122V96"/><path class="seat" d="M10 98h20l5 5-5 5H10z"/><path class="seat" stroke="var(--wine-300)" d="M10 110H-6l-5 4.500 5 4.500h16z"/></g>
<g class="fly"><path class="bird" d="M0 0q3-3 6 0q3-3 6 0" transform="translate(150 50)"/><path class="bird b2" d="M0 0q2-2 4 0q2-2 4 0" transform="translate(166 42)"/></g>
</svg>`,
  '/erziehungsberatung/': `<svg class="art art-svc art-erz" viewBox="0 0 240 150" aria-hidden="true">
<ellipse class="rug" cx="122" cy="127" rx="88" ry="4.500"/>
<g class="soft"><rect class="pane" x="168" y="16" width="44" height="38" rx="5"/><rect x="168" y="16" width="44" height="38" rx="5"/><path d="M190 16v38M168 35h44"/></g>
<path stroke="var(--wine-300)" d="M12 126h216"/>
<g class="sway"><path class="pot" d="M26 126l-2-11h16l-2 11z"/><path d="M32 115c0-10 4-17 11-20-1 9-4 16-11 20M32 115c-1-8-5-14-12-15 1 8 5 13 12 15"/></g>
<g transform="translate(84 0)"><path class="seat" d="M-13 106h26v5h-26z"/><path d="M-10 111v15M10 111v15"/><circle class="head" cx="0" cy="58" r="7.500"/><path class="coat" d="M-7 70c3-3 11-3 14 0l2 36H-8z"/><path d="M-2 106h20v20h4"/><path d="M7 76l12 16"/></g>
<g class="blocks"><rect class="seat" x="114" y="114" width="13" height="12" rx="1.500"/><rect class="seat" x="127" y="114" width="13" height="12" rx="1.500"/><rect class="seat b2" x="120" y="102" width="13" height="12" rx="1.500"/><rect class="seat b3 drop" x="121" y="90" width="11" height="12" rx="1.500"/></g>
<g transform="translate(154 40) scale(.66)"><ellipse class="shadow" cx="0" cy="130.500" rx="11" ry="1.800"/><path d="M-3 101v29M3.500 101v29"/><path class="coat" d="M-6 66c3-3 9-3 12 0 2 10 3 22 4 35H-10c1-13 2-25 4-35z"/><circle class="head" cx="0" cy="55" r="7.500"/><path d="M-5 72l-14 16"/><path d="M5 72l5 15"/></g>
</svg>`,
}
const SVC_ART_MINI = {
  '/kommunikationstraining/': `<svg class="art art-svc art-komm" viewBox="0 0 240 150" aria-hidden="true">
<ellipse class="rug" cx="120" cy="130" rx="100" ry="4.500"/>
<g class="soft"><rect class="pane" x="14" y="16" width="40" height="34" rx="5"/><rect x="14" y="16" width="40" height="34" rx="5"/><path d="M34 16v34M14 33h40"/></g>
<path stroke="var(--wine-300)" d="M12 128h216"/>
<g transform="translate(64 0)"><circle class="head" cx="0" cy="56" r="7.500"/><path class="coat" d="M-9 69c3-3 15-3 18 0l3 37h-24z"/><path d="M9 78l10 14 8-4"/></g><g transform="translate(120 0)"><circle class="head" cx="0" cy="56" r="7.500"/><path class="coat" d="M-9 69c3-3 15-3 18 0l3 37h-24z"/></g><g transform="translate(176 0) scale(-1 1)"><circle class="head" cx="0" cy="56" r="7.500"/><path class="coat" d="M-9 69c3-3 15-3 18 0l3 37h-24z"/><path d="M9 78l10 14 8-4"/></g>
<path class="seat" d="M30 106h180v7H30z"/><path d="M42 113v15M198 113v15"/>
<g class="thin"><rect class="seat" x="92" y="98" width="22" height="8" rx="1.500"/><path d="M96 102h14"/><path d="M134 106v-6h8v6"/><path class="steam" d="M138 96c-2-2.500 2-4 0-7"/></g>
<g class="thin"><g class="say"><rect class="seat" x="34" y="22" width="44" height="20" rx="10"/><path d="M52 42l-3 6"/><circle class="dot" cx="47" cy="32" r="1.600"/><circle class="dot d2" cx="56" cy="32" r="1.600"/><circle class="dot d3" cx="65" cy="32" r="1.600"/></g>
<g class="say y2"><rect class="seat" x="98" y="14" width="44" height="20" rx="10"/><path d="M120 34v5"/><path d="M108 24h24M108 29h14"/></g>
<g class="say y3"><rect class="seat" x="160" y="22" width="44" height="20" rx="10"/><path d="M186 42l3 6"/><path d="M170 32l5 5 9-10"/></g></g>
<g class="sway"><path class="pot" d="M214 128l-2-10h14l-2 10z"/><path d="M219 118c0-9 4-15 10-18-1 8-4 14-10 18M219 118c-1-7-4-12-10-13 1 7 4 11 10 13"/></g>
</svg>`,
  '/vortraege-und-schulungen/': `<svg class="art art-svc" viewBox="0 0 240 150" aria-hidden="true"><path stroke="var(--wine-300)" d="M12 126h216"/><rect class="seat" x="62" y="22" width="116" height="68" rx="6"/><path d="M82 44h48M82 58h76M82 72h34"/><circle class="head" cx="60" cy="108" r="7"/><circle class="head" cx="100" cy="108" r="7"/><circle class="head" cx="140" cy="108" r="7"/><circle class="head" cx="180" cy="108" r="7"/><path d="M50 126c2-8 18-8 20 0M90 126c2-8 18-8 20 0M130 126c2-8 18-8 20 0M170 126c2-8 18-8 20 0"/></svg>`,
}
pages.push({
  path: '/angebot/',
  title: 'Angebot: Therapie, Coaching und Beratung in Landsberg am Lech | Pamela Zurbuchen',
  desc: 'Einzeltherapie, Paartherapie, Jugendcoaching, Erziehungsberatung, Kommunikationstraining, Vorträge und Schulungen. In Landsberg am Lech, online und als Walk and Talk.',
  ld: [crumbs(['Angebot', '/angebot/']), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: ORIGIN + s.path })) }],
  body: `
<section class="page-hero"><div class="wrap">
  <h1 class="glass">${glass('Meine Leistungen')}</h1>
  <p class="lead rv" style="--d:160ms">Therapie, Coaching und Beratung für Einzelpersonen, Eltern, Paare, Jugendliche und Organisationen. Ich arbeite on- und offline.</p>
</div></section>
<section class="section"><div class="wrap">
  <div class="svc-grid">${services.map((s, i) => { const sl = slug(s.path); const th = ['kommunikationstraining', 'vortraege-und-schulungen'].includes(sl) ? 'kurs' : sl === 'walk-and-talk' ? 'offen&ort=walk' : sl; const art = SVC_ART[s.path] || SVC_ART_MINI[s.path] || ''; return `<article class="svc-tile rv" style="--d:${(i % 3) * 80}ms"><div class="svc-pic">${art}</div><div class="svc-txt"><h2><a href="${s.path}">${nameOf(s)}</a></h2><p class="svc-price">${s.price === 'nach Absprache' ? 'Kosten nach Absprache' : s.price}</p><p>${inline(s.card)}</p><p class="svc-acts"><span class="svc-more">Mehr erfahren</span><a class="svc-go" href="/termin/?thema=${th}">Termin anfragen</a></p></div></article>` }).join('')}</div>
</div></section>
${cta()}`,
})

for (const s of services) {
  pages.push({
    path: s.path, title: s.title, desc: s.desc,
    ld: [crumbs(['Angebot', '/angebot/'], [s.name, s.path]), (() => {
      const m = String(s.price || '').match(/^(\d+)\s*€\s*für\s*(\d+)\s*Minuten/)
      return { '@context': 'https://schema.org', '@type': 'Service', '@id': ORIGIN + s.path + '#leistung', name: s.name, serviceType: s.name, description: s.desc, url: ORIGIN + s.path, image: ORIGIN + '/img/og.jpg', inLanguage: 'de', provider: PROVIDER, areaServed: P.areas.concat(['Deutschland', 'Österreich', 'Schweiz']),
        availableChannel: [{ '@type': 'ServiceChannel', name: 'In der Praxis', serviceLocation: { '@id': ORIGIN + '/#praxis' } }, { '@type': 'ServiceChannel', name: 'Online', serviceUrl: ORIGIN + '/termin/' }],
        ...(m ? { offers: { '@type': 'Offer', price: m[1], priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: ORIGIN + '/termin/', description: `${m[2]} Minuten` } } : {}) }
    })()],
    body: `
<section class="page-hero"><div class="wrap${(SVC_ART[s.path] || SVC_ART_MINI[s.path]) ? ' has-art' : ''}">
  <p class="small crumb rv"><a class="link" href="/angebot/">Angebot</a></p>
  <h1 class="glass">${glass(s.h1)}</h1>
  <p class="lead rv" style="--d:260ms">${s.lead}</p>
  ${(SVC_ART[s.path] || SVC_ART_MINI[s.path]) ? `<figure class="svc-art rv" style="--d:320ms">${SVC_ART[s.path] || SVC_ART_MINI[s.path]}</figure>` : ''}
</div></section>
<section class="section"><div class="wrap with-aside">
  <div class="prose" data-fold>${md(s.body)}</div>
  <aside class="aside rv">
    <dl>
      <div><dt>Kosten</dt><dd class="big">${s.price}</dd></div>
      <div><dt>Erstgespräch</dt><dd>kostenfrei, ca. 30 Minuten</dd></div>
      <div><dt>Ort</dt><dd>${P.practice}, ${P.city}, online oder als Walk and Talk</dd></div>
    </dl>
    ${book(slug(s.path), 'gold')}
    <a class="small" href="/preise/">Alle Preise und Informationen</a>
  </aside>
</div></section>
<a class="svc-book" href="/termin/${slug(s.path) ? '?thema=' + slug(s.path) : ''}">Termin anfragen<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a>
<section class="section"><div class="wrap">
  <div class="head rv"><h2>So beginnt es</h2></div>
  ${steps(s.du)}
</div></section>
<section class="section"><div class="wrap">
  <div class="head rv"><h2>Weitere Angebote</h2></div>
  <div class="grid g3">${services.filter(o => o !== s).slice(0, 3).map((o, i) => card(o, i)).join('')}</div>
</div></section>
${cta(s.du, undefined, undefined, slug(s.path))}`,
  })
}

pages.push({
  path: '/ueber-mich/',
  title: 'Über Pamela Zurbuchen | Systemische Therapeutin und Coach in Landsberg am Lech',
  desc: 'Pamela Zurbuchen, Dipl. Sozialpädagogin (FH), systemische Einzel-, Paar- und Familientherapeutin (IFW), traumasensibel, seit über 18 Jahren selbstständig in Landsberg am Lech.',
  ld: [person, crumbs(['Über mich', '/ueber-mich/'])],
  body: `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <h1 class="glass">${glass('Hallo, ich bin Pamela Zurbuchen.')}</h1>
    <p class="lead rv" style="--d:360ms">Jahrgang 1975, verheiratet, eine Tochter. Ich begleite Menschen als systemische, traumasensible Therapeutin und Coach.</p>
    <p class="lead rv" style="--d:440ms">Seit über 18 Jahren arbeite ich selbstständig mit Einzelpersonen, Paaren, Familien und in Organisationen.</p>
    <div class="actions rv" style="--d:520ms">${book()}</div>
  </div>
  ${portrait('pamela-zurbuchen-praxis', [764, 480], 'Pamela Zurbuchen im Gespräch', 764, 955, `${P.name}|Systemische und traumasensible Therapeutin und Coach`)}
</div></section>
<section class="deep">${mark}<div class="wrap">
  <figure class="rv">
    <blockquote class="quote">„Ich weiß, dass ich nichts weiß – alles hat einen Sinn.“</blockquote>
    <figcaption class="lead quote-by">Diesen Sinn möchte ich mit einer wertschätzenden und neugierigen Haltung erforschen, um mein Gegenüber individuell und bestmöglich begleiten zu können.</figcaption>
  </figure>
</div></section>
<section class="section"><div class="wrap">
  <div class="split"><h2 class="rv">Was mich ausmacht</h2><p class="lead rv" style="--d:80ms">Ich liebe tiefgründige Gespräche. Lache gerne und bin viel in der Natur. Meine feinen Antennen begleiten mich schon mein ganzes Leben und bereichern mich und meine Arbeit.</p></div>
  <div class="likes">
    <div class="like-card is-warm rv"><h3>Das macht mich glücklich</h3><ul class="facts">${[['book', 'Gute Bücher, ob Fachbuch oder Roman'], ['globe', 'Reisen'], ['mountain', 'Kraftorte'], ['cap', 'Fortbildungen'], ['talk', 'Inspirierende Gespräche']].map(([i, t]) => `<li>${ico(i)}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="like-card rv" style="--d:90ms"><h3>Was ich nicht mag</h3><ul class="facts">${[['ban', 'Respektlosigkeit gegenüber Mensch und Natur'], ['drawer', 'Schubladendenken'], ['small', 'Small-Talk']].map(([i, t]) => `<li>${ico(i)}<span>${t}</span></li>`).join('')}</ul></div>
  </div>
</div></section>
<section class="section"><div class="wrap">
  <div class="head rv"><h2>Meine Einstellung</h2></div>
  <ol class="tenets">${['Es gibt immer einen Weg.', 'Veränderung ist jederzeit möglich.', 'Schaue auf das ganze System und hinter die Kulissen, damit Du verstehen kannst.', 'Jeder Mensch, jedes System hat seine ganz individuellen Lösungsansätze.', 'Es gibt nicht nur „Schwarz oder Weiß“: in der Mitte ist es bunt.', 'Ich weiß, dass ich nichts weiß, deshalb forsche ich achtsam nach, um den anderen zu verstehen.'].map((t, i) => `<li class="rv" style="--d:${i * 60}ms">${t}</li>`).join('')}</ol>
</div></section>
<section class="section"><div class="wrap split">
  <div class="rv"><h2>Meine wichtigsten Qualifikationen</h2></div>
  <div class="prose">${md(`- Dipl. Sozialpädagogin (FH)
- Systemische Einzel-, Paar- und Familientherapeutin (IFW)
- Bindungspsychotherapie: bindungsbasierte Beratung und Therapie für Kinder und Jugendliche (Prof. Dr. Brisch, München)
- Fortbildungen zum Thema Trauma und traumasensibel arbeiten (u. a. Gunda Frey und Dami Charf)
- Dipl. Integrative Klangpädagogin (Tanja Draxler, Institut für Klang- und Entspannungspädagogik, Österreich)
- Phonophorese-Master (Tonpunktur / Klangzentrum Österreich)
- Ausgebildete STEP-Elterntrainerin
- Fortbildung in AD(H)S-Elternberatung
- Lernberaterin von Grundschulkindern
- und einige andere kleinere Fortbildungen`)}</div>
</div></section>
${cta()}`,
})

pages.push({
  path: '/kurse/',
  title: 'Kurse und Seminare für Eltern, Paare und Kinder | Pamela Zurbuchen',
  desc: 'Kurse in Landsberg am Lech und online: Eltern sein, Paar bleiben. Schritt für Schritt als Eltern fit. Gruppe für Trennungs- und Scheidungskinder.',
  ld: [crumbs(['Kurse', '/kurse/']), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: COURSES.map(([ic, t, text, meta], i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Course', name: t, description: text + ' ' + meta + '.', url: ORIGIN + '/kurse/', inLanguage: 'de', provider: { '@type': 'Organization', name: P.name + ', ' + P.practice, sameAs: ORIGIN + '/' } } })) }],
  body: `
<section class="page-hero"><div class="wrap">
  <h1 class="glass">${glass('Kurse und Seminare')}</h1>
  <p class="lead rv" style="--d:160ms">Für Eltern, Paare und Kinder, im ${P.practice} in Landsberg am Lech und online. Termine, Ablauf und Kursgebühr finden Sie in den Details zu jedem Kurs.</p>
</div></section>
<section class="section"><div class="wrap">
  <div class="courses">${COURSES.map(([ic, t, text, meta, pdf], i) => `
    <article class="course rv" style="--d:${(i % 2) * 80}ms"><header class="course-head"><span class="course-ico">${ico(ic)}</span><div><p class="course-kind">${meta.split(', ')[0]}</p><h2>${t}</h2></div></header><p class="course-text">${text}</p><ul class="course-facts">${meta.split(', ').slice(1).map(m => `<li>${m}</li>`).join('')}</ul><div class="course-acts"><button class="course-btn is-soft" type="button" data-course-open="kurs-${i}">Details ansehen</button><a class="course-btn" href="/termin/?thema=kurs">Anfragen</a></div></article>`).join('')}
  </div>
</div></section>
${COURSES.map(([ic, t], i) => courseSheet(COURSE_INFO[i], i, t, ic)).join('')}
${cta(false, 'Fragen zu einem Kurs?', 'Bitte bei Kursen für Kinder das Alter des Kindes angeben.', 'kurs')}`,
})

for (const d of docs.filter(d => d.type === 'page')) {
  const isCourse = d.path.startsWith('/kurse/')
  pages.push({
    path: d.path, title: d.title, desc: d.desc,
    ld: [isCourse ? crumbs(['Kurse', '/kurse/'], [d.name, d.path]) : crumbs([d.name, d.path])],
    body: `
<section class="page-hero"><div class="wrap${d.logo ? ' with-logo' : ''}">
  <div>${isCourse ? '<p class="small crumb rv"><a class="link" href="/kurse/">Kurse</a></p>' : ''}<h1 class="glass">${glass(d.h1)}</h1>
  <p class="lead rv" style="--d:260ms">${d.lead}</p></div>
  ${d.logo ? `<img class="logo rv" src="/img/die-friedensstifter-480.webp" width="480" height="480" alt="Logo Die Friedensstifter" decoding="async">` : ''}
</div></section>
${d.prices ? `<section class="section"><div class="wrap"><h2 class="sr">Preise im Überblick</h2>${prices()}</div></section>` : ''}
<section class="section"><div class="wrap with-toc">${toc(d.body)}<div class="prose" data-fold>${d.path === '/preise/' ? md(d.body).replace('</p>', '</p>' + place) : md(d.body)}</div></div></section>
${isCourse ? cta(false, 'Kurs anfragen', 'Gerne berate ich Sie zu Ablauf, Terminen und Kosten.', 'kurs') : cta()}`,
  })
}

pages.push({
  path: '/blog/',
  title: 'Blog: Gedanken zu Therapie, Partnerschaft und Elternsein | Pamela Zurbuchen',
  desc: 'Der Blog von Pamela Zurbuchen, Landsberg am Lech: Impulse zu Erschöpfung, Partnerschaft, Elternsein, Walk and Talk und systemischer Therapie.',
  ld: [crumbs(['Blog', '/blog/'])],
  body: `
<section class="page-hero"><div class="wrap">
  <h1 class="glass">${glass('Gedanken und Impulse')}</h1>
  <p class="lead rv" style="--d:200ms">Was hilft, wenn alles zu viel wird? Wie finden Paare wieder zueinander, und was brauchen Kinder? Hier teile ich, was ich in meiner Arbeit beobachte und gelernt habe.</p>
</div></section>
<section class="section"><div class="wrap"><h2 class="sr">Artikel</h2><div class="grid g2">${posts.map((p, i) => card(p, i, 'Weiterlesen')).join('')}</div></div></section>
${cta()}`,
})

for (const d of posts) {
  pages.push({
    path: d.path, title: d.title, desc: d.desc, ogType: 'article', published: d.published,
    ld: [crumbs(['Blog', '/blog/'], [d.name, d.path]), { '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': ORIGIN + d.path + '#beitrag', headline: d.h1.replace(/&shy;/g, ''), description: d.desc, url: ORIGIN + d.path, mainEntityOfPage: ORIGIN + d.path, inLanguage: 'de', wordCount: d.body.split(/\s+/).length, author: AUTHOR, publisher: PUBLISHER, isPartOf: { '@type': 'Blog', '@id': ORIGIN + '/blog/#blog', name: 'Blog von ' + P.name, url: ORIGIN + '/blog/' }, image: [ORIGIN + '/img/og.jpg'], ...(d.published ? { datePublished: d.published } : {}) }],
    body: `
<article>
<section class="page-hero"><div class="wrap">
  <p class="small crumb rv"><a class="link" href="/blog/">Blog</a></p>
  <h1 class="glass">${glass(d.h1)}</h1>
  <p class="small by rv" style="--d:260ms">Von <a class="link" href="/ueber-mich/">${P.name}</a></p>
</div></section>
<section class="section"><div class="wrap with-toc">${toc(d.body, `<p class="small">Lesezeit etwa ${minutes(d.body)} Minuten</p>`)}<div class="prose">${md(d.body)}</div></div></section>
</article>
<section class="section"><div class="wrap">
  <div class="head rv"><h2>Passend dazu</h2></div>
  <div class="grid g2">${card(services[3], 0)}${card(posts.find(p => p !== d), 1, 'Weiterlesen')}</div>
</div></section>
${cta(false, undefined, undefined, 'erziehungsberatung')}`,
  })
}

pages.push({
  path: '/kontakt/',
  title: 'Kontakt und Erstgespräch | Pamela Zurbuchen, Landsberg am Lech',
  desc: `Kostenfreies Erstgespräch vereinbaren: ${P.phone}, ${P.mail}. ${ADDRESS}. Auch online und als Walk and Talk.`,
  ld: [business, crumbs(['Kontakt', '/kontakt/'])],
  body: `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <h1 class="glass">${glass('Melden Sie sich, ganz unverbindlich.')}</h1>
    <p class="lead rv" style="--d:360ms">Ich arbeite unbürokratisch und lösungsorientiert. Das Erstgespräch ist kostenfrei und dauert etwa 30 Minuten.</p>
    <div class="actions rv" style="--d:440ms">${book()}<a class="btn" href="tel:${P.tel}">${P.phone}</a></div>
  </div>
  ${portrait('pamela-zurbuchen-praxis', [764, 480], 'Pamela Zurbuchen', 764, 955)}
</div></section>
<section class="section"><div class="wrap">
  <div class="head rv"><h2>Auf einen Blick</h2></div>
  ${glance}
</div></section>
<section class="section" id="schreiben"><div class="wrap split">
  <div class="rv"><h2>Schreiben Sie mir</h2><p class="lead" style="margin-top:16px">Ein paar Zeilen genügen. Ich antworte persönlich.</p><p style="margin-top:20px">Lieber Schritt für Schritt? <a class="link" href="/termin/">Termin in fünf Fragen anfragen</a></p></div>
  ${contactForm}
</div></section>
<section class="section"><div class="wrap">
  <div class="head rv"><h2>Was eine Sitzung kostet</h2><p><a class="btn btn-more" href="/preise/">Alle Preise und Informationen</a></p></div>
  ${prices(3)}
</div></section>`,
})

// Terminanfrage: eine Frage pro Bildschirm. Ohne Skript ist es ein normales Formular.
const opt = (name, type, items) => `<div class="opts${items.length > 4 ? ' two' : ''}">${items.map(([v, label], i) => `<label class="opt"><input type="${type}" name="${name}" value="${esc(v)}"><kbd aria-hidden="true">${'ABCDEFGH'[i]}</kbd><span>${label}</span></label>`).join('')}</div>`
const next = (label = 'Weiter') => `<p class="err" role="alert"></p><div class="next"><button class="btn primary" type="button" data-next>${label}</button><span class="small">oder Enter drücken</span></div>`
pages.push({
  path: '/termin/', bodyClass: 'flow-page',
  title: 'Termin anfragen | Pamela Zurbuchen, Landsberg am Lech',
  desc: 'In fünf kurzen Fragen zum kostenfreien Erstgespräch mit Pamela Zurbuchen: Anliegen, Ort, Wunschzeit und Kontakt. Sie erhalten einen Terminvorschlag.',
  ld: [crumbs(['Termin anfragen', '/termin/'])],
  body: `
<section class="flow" aria-label="Terminanfrage">
  <div class="flow-bar" aria-hidden="true"><i></i></div>
  <form id="flow" action="/api/anfrage" method="post" novalidate data-mail="${P.mail}">
    <fieldset class="step on" data-step="thema" data-kind="single">
      <legend><span class="count">Frage 1 von 5</span><h1>Worum geht es?</h1></legend>
      <p class="hint">Das Erstgespräch ist kostenfrei und dauert etwa 30 Minuten.</p>
      ${opt('thema', 'radio', [['einzeltherapie', 'Einzeltherapie'], ['paartherapie', 'Paartherapie'], ['jugendcoaching', 'Jugendcoaching'], ['erziehungsberatung', 'Erziehungsberatung'], ['kurs', 'Kurs, Training oder Vortrag'], ['offen', 'Ich bin noch unsicher']])}
      <p class="err" role="alert"></p>
    </fieldset>
    <fieldset class="step" data-step="ort" data-kind="single">
      <legend><span class="count">Frage 2 von 5</span>Wie möchten Sie sich treffen?</legend>
      ${opt('ort', 'radio', [['praxis', 'In der Praxis in Landsberg am Lech'], ['online', 'Online'], ['walk', 'Walk and Talk in der Natur'], ['egal', 'Das ist mir gleich']])}
      <p class="err" role="alert"></p>
    </fieldset>
    <fieldset class="step" data-step="zeit" data-kind="multi">
      <legend><span class="count">Frage 3 von 5</span>Wann passt es Ihnen meistens?</legend>
      <p class="hint">Mehrere Antworten möglich. Sie erhalten danach einen Terminvorschlag.</p>
      ${opt('zeit', 'checkbox', [['vormittags', 'Vormittags'], ['nachmittags', 'Nachmittags'], ['abends', 'Am frühen Abend'], ['flexibel', 'Ich bin flexibel']])}
      ${next()}
    </fieldset>
    <fieldset class="step" data-step="kontakt" data-kind="fields">
      <legend><span class="count">Frage 4 von 5</span>Wie darf ich Sie erreichen?</legend>
      <p class="hint">E-Mail oder Telefon genügt.</p>
      <div class="fields">
        <div class="field"><label for="f-name">Ihr Name</label><input id="f-name" name="name" autocomplete="name" placeholder="Vor- und Nachname" required maxlength="120"></div>
        <div class="field"><label for="f-email">E-Mail</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="name@beispiel.de" maxlength="160"></div>
        <div class="field"><label for="f-tel">Telefon</label><input id="f-tel" name="telefon" type="tel" autocomplete="tel" inputmode="tel" placeholder="Für einen Rückruf" maxlength="40"></div>
        <div class="hp" aria-hidden="true"><label for="f-web">Website</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
      </div>
      ${next()}
    </fieldset>
    <fieldset class="step" data-step="nachricht" data-kind="fields">
      <legend><span class="count">Frage 5 von 5</span>Möchten Sie mir noch etwas mitgeben?</legend>
      <p class="hint">Freiwillig. Bitte keine sensiblen Details, die besprechen wir im Gespräch.</p>
      <div class="fields">
        <div class="field"><label for="f-msg">Ihre Nachricht</label><textarea id="f-msg" name="nachricht" maxlength="1500" placeholder="Zum Beispiel: Rückruf am liebsten ab 17 Uhr"></textarea></div>
        <label class="check"><input type="checkbox" name="einwilligung" value="ja" required><span>Ich willige ein, dass meine Angaben, auch zu meiner Gesundheit, zur Beantwortung meiner Anfrage verarbeitet werden. Widerruf jederzeit möglich. Mehr dazu im <a class="link" href="/datenschutz/">Datenschutz</a>.</span></label>
      </div>
      <p class="err" role="alert"></p>
      <div class="next"><button class="btn primary" type="submit">Anfrage senden</button></div>
    </fieldset>
    <section class="step done" data-step="fertig" aria-live="polite">
      <img src="/img/logo-192.webp?v=4" width="192" height="192" alt="">
      <h2 data-done-title>Danke, Ihre Anfrage ist unterwegs.</h2>
      <p class="lead" data-done-text>Ich melde mich mit einem Terminvorschlag bei Ihnen. Während der bayerischen Schulferien kann es etwas länger dauern.</p>
      <div class="actions"><a class="btn primary" data-done-mail hidden href="mailto:${P.mail}">E-Mail öffnen</a><a class="btn" href="/">Zur Startseite</a></div>
    </section>
  </form>
  <div class="flow-nav"><div class="flow-nav-in"><button class="flow-back" type="button" data-prev>Zurück</button><span class="flow-count" aria-hidden="true" data-count-label></span><button class="flow-fwd" type="button" data-fwd>Weiter</button></div></div>
</section>`,
})

for (const d of docs.filter(d => d.type === 'legal')) {
  pages.push({ path: d.path, title: d.title, desc: d.desc, noindex: true, body: `
<section class="page-hero"><div class="wrap"><h1 class="glass">${glass(d.h1)}</h1></div></section>
<section class="section"><div class="wrap"><div class="prose">${md(d.body)}</div></div></section>` })
}

pages.push({ path: '/404', file: '404.html', title: 'Seite nicht gefunden | Pamela Zurbuchen', desc: 'Diese Seite gibt es nicht.', noindex: true, body: `
<section class="lost"><div class="wrap">
  <img class="lost-mark" src="/img/logo-512.webp?v=4" width="512" height="512" alt="">
  <h1 class="glass">${glass('Hier geht es nicht weiter.')}</h1>
  <p class="lead">Die Seite wurde verschoben oder es gab sie nie. Von der Startseite aus finden Sie alles wieder.</p>
  <div class="actions"><a class="btn primary" href="/">Zur Startseite</a><a class="btn" href="/angebot/">Zum Angebot</a><a class="btn" href="/kontakt/">Kontakt</a></div>
</div></section>` })

// ── Hülle
const FOOT = [
  ['Angebot', services.map(s => [s.path, s.name])],
  ['Mehr', [['/ueber-mich/', 'Über mich'], ['/kurse/', 'Kurse'], ['/preise/', 'Preise'], ['/blog/', 'Blog'], ['/kontakt/', 'Kontakt'], ['/termin/', 'Termin anfragen']]],
]
const SLOGAN = 'Systemische und traumasensible Einzel- und Paartherapie'
const brand = `<a class="brand" href="/" aria-label="${P.name}, Startseite"><img class="brand-mark" src="/img/logo-96.webp?v=4" width="96" height="96" alt=""><span class="brand-text"><b>${P.name}</b><small>${SLOGAN}</small></span></a>`
const current = (p, h) => p.path === h || p.path.startsWith(h) || (h === '/angebot/' && SERVICE_ORDER.includes(p.path))
// Chat unten rechts: Fenster mit Verlauf, Vorschlägen und Eingabe. Die Antworten holt die Seite von /api/chat (feste Wissensbasis, kein Sprachmodell, nichts wird gespeichert).
const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>'
const widgets = `
<div class="cw" data-chat>
  <button class="cw-backdrop" type="button" aria-label="Chat schließen" data-chat-close tabindex="-1"></button>
  <div class="cw-panel" id="chat-panel" role="dialog" aria-label="Chat mit der digitalen Assistenz" inert>
    <div class="cw-grip" aria-hidden="true"><span></span></div>
    <div class="cw-head">
      <img class="cw-avatar" src="/img/pamela-avatar.webp?v=2" width="44" height="44" alt="">
      <div class="cw-head-text"><p class="cw-names">${P.name}</p><p class="cw-status"><span class="cw-status-dot" aria-hidden="true"></span>Digitale Assistenz der Praxis</p></div>
      <button class="cw-close" type="button" aria-label="Schließen" data-chat-close>${X}</button>
    </div>
    <div class="cw-thread" aria-live="polite"></div>
    <div class="cw-chips" role="group" aria-label="Vorschläge"></div>
    <div class="cw-foot-cta"><a class="cw-cta" href="/termin/">Termin anfragen</a></div>
    <form class="cw-composer"><input name="q" type="text" autocomplete="off" maxlength="200" placeholder="Frage schreiben…" aria-label="Nachricht"><button class="cw-send" type="submit" aria-label="Senden"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></button></form>
    <p class="cw-note">Automatische Antworten, kein Live-Gespräch. Bitte keine Gesundheitsdaten eingeben. In akuten Krisen: Telefonseelsorge 0800 111 0 111 oder Notruf 112.</p>
  </div>
  <button class="cw-launcher" type="button" aria-expanded="false" aria-controls="chat-panel">
    <span class="cw-launcher-face" aria-hidden="true"><img src="/img/pamela-avatar.webp?v=2" width="42" height="42" alt="" loading="lazy" decoding="async"><i></i></span>
    <span class="cw-launcher-mark" aria-hidden="true"><svg class="cw-ico" viewBox="0 0 20 20"><path d="M10 3.200c-4.100 0-7.300 2.800-7.300 6.400 0 1.900.9 3.600 2.400 4.800l-.6 2.900 3.200-1.500c.7.200 1.500.3 2.300.3 4.100 0 7.300-2.800 7.300-6.500S14.100 3.200 10 3.200z"/><circle cx="6.900" cy="9.700" r=".95"/><circle cx="10" cy="9.700" r=".95"/><circle cx="13.100" cy="9.700" r=".95"/></svg></span>
    <span class="cw-launcher-text"><span>Haben Sie Fragen?</span><small>Antworten sofort</small></span>
    <span class="cw-launcher-x" aria-hidden="true">${X}</span>
  </button>
</div>
<nav class="dock" data-dock aria-label="Schnellzugriff">
  <button type="button" data-loc-open aria-label="Standort anzeigen" aria-controls="standort">${PIN}</button>
  <a class="dock-main" href="/termin/">Termin anfragen</a>
</nav>
<div class="loc" data-loc>
  <button class="loc-pill" type="button" data-loc-open aria-expanded="false" aria-controls="standort">${PIN}<span>Standort</span></button>
  <section class="loc-card" id="standort" hidden aria-label="Standort der Praxis">
    <div class="loc-grip" aria-hidden="true"><span></span></div>
    <button class="loc-x" type="button" data-loc-close aria-label="Schließen">${X}</button>
    <div class="loc-map" data-loc-map><button class="loc-load" type="button" data-loc-load data-src="${MAPS_EMBED}">${PIN}<b>Karte laden</b></button></div>
    <div class="loc-body">
      <h2>${P.practice}, ${P.name}</h2>
      <p class="loc-addr">${PIN}<span>${P.street}, ${P.zip} ${P.city}</span></p>
      <div class="loc-acts">
        <a class="btn primary" href="${MAPS_ROUTE}" target="_blank" rel="noopener"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 3 3.500 8.600l5.600 2.300 2.300 5.600z"/></svg>Route</a>
        <a class="btn loc-wide" href="${GMAPS}" target="_blank" rel="noopener">In Google Maps öffnen</a>
      </div>
      <p class="loc-note">Beim Laden der Karte wird eine Verbindung zu Google hergestellt.</p>
    </div>
  </section>
</div>
<dialog class="sheet" id="kontakt-wahl" aria-labelledby="kw-titel">
  <div class="sheet-in" tabindex="-1" autofocus>
    <div class="sheet-grip" aria-hidden="true"><span></span></div>
    <button class="sheet-x" type="button" data-sheet-close aria-label="Schließen">${X}</button>
    <h2 id="kw-titel">Termin anfragen</h2>
    <p class="sheet-lead">Das Erstgespräch ist kostenfrei und dauert etwa 30 Minuten. Wie möchten Sie sich melden?</p>
    <a class="pick is-main" data-sheet-form href="/termin/"><span><b>Kurz ausfüllen</b><small>Fünf Fragen, etwa eine Minute. Sie erhalten einen Terminvorschlag.</small></span></a>
    <a class="pick" href="/kontakt/#schreiben"><span><b>Nachricht schreiben</b><small>Direkt über das Formular</small></span></a>
  </div>
</dialog>`


const layout = p => `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.noindex ? '<meta name="robots" content="noindex, follow">' : `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<link rel="canonical" href="${ORIGIN}${p.path}">
<link rel="alternate" hreflang="de" href="${ORIGIN}${p.path}">
<link rel="alternate" hreflang="x-default" href="${ORIGIN}${p.path}">
<link rel="alternate" type="text/plain" href="/llms.txt" title="Kurzfassung für KI-Systeme">`}
<meta name="author" content="${P.name}">
<meta property="og:type" content="${p.ogType || 'website'}">
<meta property="og:locale" content="de_DE">
<meta property="og:site_name" content="${P.name}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${ORIGIN}${p.path}">
<meta property="og:image" content="${p.og || ORIGIN + '/img/og.jpg'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.title.split(' | ')[0])}: ${P.name}, ${P.city}">
${p.published ? `<meta property="article:published_time" content="${p.published}">\n` : ''}${p.modified && p.ogType === 'article' ? `<meta property="article:modified_time" content="${p.modified}">\n<meta property="article:author" content="${P.name}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${p.og || ORIGIN + '/img/og.jpg'}">
<meta name="geo.region" content="DE-BY">
<meta name="geo.placename" content="${P.city}">
<meta name="theme-color" content="#F6F6F2">
<meta name="color-scheme" content="light">
<link rel="icon" href="/favicon.ico?v=4" sizes="32x32">
<link rel="icon" href="/favicon.png?v=4" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/Geist-VF-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/GeistSerif-VF.woff2" as="font" type="font/woff2" crossorigin>
${p.path === '/' ? `<link rel="preload" as="image" type="image/webp" href="/img/hero-900.webp" media="(max-width: 960px)" fetchpriority="high">\n<link rel="preload" as="image" type="image/webp" href="/img/hero-1366.webp" media="(min-width: 961px)" fetchpriority="high">` : ''}
<link rel="stylesheet" href="${CSS_URL}">
<script>(function(d){d.classList.add('js');var t='light';try{t=localStorage.getItem('zt-theme')||'light'}catch(e){}d.dataset.themeChoice=t;d.dataset.theme=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';if(d.dataset.theme==='dark'){var m=document.querySelector('meta[name=theme-color]');if(m)m.content='#121814'}})(document.documentElement)</script>
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/downloads/*"}},{"not":{"href_matches":"/api/*"}}]},"eagerness":"moderate"}]}</script>
${(p.ld || []).map(ld).join('\n')}
</head>
<body${p.bodyClass ? ` class="${p.bodyClass}"` : ''}>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header class="top"><div class="wrap top-row">
  ${brand}
  <nav class="nav" aria-label="Hauptnavigation">${NAV.map(([h, t]) => `<a href="${h}"${current(p, h) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <a class="btn primary sm" href="/termin/">Termin anfragen</a>
  <a class="flow-close" href="/" aria-label="Anfrage schließen und zur Startseite"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menue" aria-label="Menü öffnen"><span></span><span></span></button>
</div>
<div class="drawer" id="menue"><div><nav class="wrap drawer-nav" aria-label="Menü">
  ${NAV.map(([h, t], i) => `<a class="drawer-link" style="--n:${i}" href="${h}"${current(p, h) ? ' aria-current="page"' : ''}><span>${t}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10h11M11 5.500l4.500 4.500L11 14.500"/></svg></a>`).join('')}
  <div class="drawer-acts" style="--n:${NAV.length}"><a class="btn primary" href="/termin/">Termin anfragen</a><a class="btn" href="/kontakt/#schreiben"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.500" y="4.500" width="15" height="11" rx="2"/><path d="M3 6l7 5.200L17 6"/></svg>E-Mail</a></div>
  <div class="drawer-foot" style="--n:${NAV.length + 1}">
    <a class="drawer-place" href="${GMAPS}" target="_blank" rel="noopener"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.800s5.600-4.900 5.600-9.300a5.600 5.600 0 0 0-11.200 0c0 4.400 5.600 9.300 5.600 9.300z"/><circle cx="10" cy="8.500" r="2"/></svg><span>${P.practice}<br>${P.street}, ${P.zip} ${P.city}</span></a>
    <div class="theme" role="group" aria-label="Darstellung">
      <button type="button" data-theme-set="light" aria-label="Hell"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.2"/><path d="M10 2.500v2M10 15.500v2M2.500 10h2M15.500 10h2M4.700 4.700l1.400 1.400M13.900 13.900l1.400 1.400M4.700 15.300l1.400-1.400M13.900 6.100l1.400-1.400"/></svg></button>
      <button type="button" data-theme-set="dark" aria-label="Dunkel"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 11.600A6.600 6.600 0 0 1 8.400 4a6.600 6.600 0 1 0 7.600 7.600z"/></svg></button>
    </div>
  </div>
</nav></div></div>
</header>
<button class="scrim" type="button" data-menu-close aria-label="Menü schließen" tabindex="-1"></button>
<main id="inhalt">${p.body}
</main>
<footer class="foot"><div class="wrap">
  ${brand}
  <p class="foot-lead">Systemische und traumasensible Begleitung für Einzelne, Paare, Eltern und Jugendliche: in Landsberg am Lech, online und als Walk and Talk.</p>
  <div class="cols">
    ${FOOT.map(([t, links]) => `<nav aria-label="${t}"><h3>${t}</h3><ul>${links.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></nav>`).join('')}
    <div><h3>Praxis</h3><ul><li>${P.practice}</li><li>${P.street}</li><li>${P.zip} ${P.city}</li><li><a href="${MAPS}" rel="noopener">Auf der Karte ansehen</a></li></ul></div>
    <div><h3>Kontakt</h3><ul><li><a href="mailto:${P.mail}">${P.mail}</a></li><li><a href="/termin/">Termin anfragen</a></li></ul></div>
  </div>
  <div class="fine">
    <p>Während der bayerischen Schulferien ist die Praxis nicht besetzt. Einzugsgebiet: ${P.areas.join(', ')} und Umgebung, online auch in Österreich und der Schweiz.</p>
    <p>Der Chat und die Inhalte dieser Website ersetzen keine ärztliche oder psychotherapeutische Behandlung.</p>
    <p>In akuten Krisen: Telefonseelsorge rund um die Uhr unter 0800 111 0 111, Notruf 112.</p>
  </div>
  <div class="foot-end">
    <p>© ${new Date().getFullYear()} ${P.name}</p>
    <div class="foot-legal"><a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></div>
    <div class="theme" role="group" aria-label="Darstellung">
      <button type="button" data-theme-set="light" aria-label="Hell"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.2"/><path d="M10 2.500v2M10 15.500v2M2.500 10h2M15.500 10h2M4.700 4.700l1.400 1.400M13.900 13.900l1.400 1.400M4.700 15.300l1.400-1.400M13.900 6.100l1.400-1.400"/></svg></button>
      <button type="button" data-theme-set="system" aria-label="Wie das Gerät"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="9.500" rx="1.500"/><path d="M7.500 16.500h5M10 13.500v3"/></svg></button>
      <button type="button" data-theme-set="dark" aria-label="Dunkel"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 11.600A6.600 6.600 0 0 1 8.400 4a6.600 6.600 0 1 0 7.600 7.600z"/></svg></button>
    </div>
  </div>
</div></footer>
${p.bodyClass ? '' : widgets}
<script src="${JS_URL}" defer></script>
</body>
</html>
`

const write = (rel, text) => { const f = join(OUT, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text) }
// ── Suchtreffer: Titel bis etwa 60 Zeichen, Beschreibung bis etwa 158 Zeichen, jeweils mit dem Ort und der Leistung
const SEO = {
  '/': ['Systemische und traumasensible Therapie in Landsberg am Lech', 'Systemische und traumasensible Therapie in Landsberg am Lech: Einzel- und Paartherapie bei Pamela Zurbuchen, in der Praxis, online oder im Gehen. Erstgespräch kostenfrei.'],
  '/angebot/': ['Therapie, Coaching, Beratung in Landsberg am Lech | Zurbuchen', 'Einzeltherapie, Paartherapie, Jugendcoaching, Erziehungsberatung, Kommunikationstraining und Vorträge in Landsberg am Lech und online.'],
  '/einzeltherapie/': ['Einzeltherapie in Landsberg am Lech | Pamela Zurbuchen', 'Systemische, traumasensible Einzeltherapie in Landsberg am Lech und online: Wege aus der Erschöpfung finden. 100 € für 60 Minuten, Erstgespräch kostenfrei.'],
  '/paartherapie/': ['Paartherapie in Landsberg am Lech | Pamela Zurbuchen', 'Paartherapie in Landsberg am Lech und online: Streit verstehen, wieder ins Gespräch kommen und Wege aus der Krise finden. 180 € für 90 Minuten.'],
  '/jugendcoaching/': ['Jugendcoaching in Landsberg am Lech | Pamela Zurbuchen', 'Jugendcoaching in Landsberg am Lech und online: Klarheit, Mut und neue Wege für Jugendliche. Dein Weg, Dein Tempo. 100 € für 60 Minuten.'],
  '/erziehungsberatung/': ['Erziehungsberatung in Landsberg am Lech | Pamela Zurbuchen', 'Erziehungsberatung für Eltern in Landsberg am Lech und online: Konflikte verstehen, Intuition stärken, Lösungen finden. 100 € für 60 Minuten.'],
  '/kommunikationstraining/': ['Kommunikationstraining für Teams | Pamela Zurbuchen', 'Kommunikationstraining für Teams und Organisationen in Landsberg am Lech, vor Ort oder online: Missverständnisse klären, Konflikte vermeiden.'],
  '/vortraege-und-schulungen/': ['Vorträge und Schulungen | Pamela Zurbuchen', 'Vorträge und Schulungen zu wertschätzender Kommunikation, Beziehung, Angst und Panik, Entwicklungstrauma und Erziehung in Landsberg am Lech und online.'],
  '/walk-and-talk/': ['Walk and Talk und Online-Beratung | Pamela Zurbuchen', 'Gespräche im Gehen in der Natur bei Landsberg am Lech oder online: Walk and Talk und Onlineberatung, deutschlandweit, Österreich und Schweiz.'],
  '/ueber-mich/': ['Über mich: Pamela Zurbuchen, Landsberg am Lech', 'Pamela Zurbuchen: Dipl. Sozialpädagogin (FH), Systemische Therapeutin (IFW), seit über 18 Jahren selbstständig. Haltung, Qualifikationen, Vorlieben.'],
  '/kurse/': ['Kurse und Seminare für Eltern und Paare | Zurbuchen', 'Kurse und Seminare in Landsberg am Lech: Eltern sein, Paar bleiben, Elterntraining vor Ort und online sowie eine Gruppe für Trennungskinder.'],
  '/preise/': ['Preise und Informationen | Pamela Zurbuchen', 'Erstgespräch kostenfrei, Einzelsitzung 100 €, Paargespräch 180 €. Absagen, Sonderregelungen, Selbstzahler und Steuer: alle Informationen.'],
  '/kontakt/': ['Kontakt und Erstgespräch in Landsberg am Lech | Zurbuchen', 'Kostenfreies Erstgespräch vereinbaren: Praxis ZeitRaum, Weilheimer Str. 9, 86899 Landsberg am Lech. Formular, E-Mail, Anfahrt und Standort.'],
  '/termin/': ['Termin anfragen | Pamela Zurbuchen, Landsberg am Lech', 'In fünf kurzen Fragen zum kostenfreien Erstgespräch: Anliegen, Ort, Wunschzeit und Kontakt. Sie erhalten einen Terminvorschlag.'],
  '/blog/elternsein-ist-oft-nicht-leicht/': [null, 'Elternsein ist oft nicht leicht: Gedanken von Pamela Zurbuchen zu Erwartungen, Gelassenheit und dem eigenen Weg als Mama oder Papa.'],
  '/blog/wenn-alles-zu-viel-wird/': ['Wenn alles zu viel wird | Pamela Zurbuchen', null],
  '/blog/immer-wieder-der-gleiche-streit/': ['Immer wieder derselbe Streit? | Pamela Zurbuchen', 'Warum Paare oft über dasselbe streiten, was dahintersteckt und wie Gespräche behutsam anders gelingen. Mit Impulsen aus der Paartherapie.'],
  '/blog/was-ist-systemische-therapie/': ['Was ist systemische Therapie? | Pamela Zurbuchen', null],
  '/blog/warum-gespraeche-im-gehen-leichter-fallen/': ['Gespräche im Gehen: Walk and Talk | Pamela Zurbuchen', null],
  '/blog/': ['Blog: Impulse zu Beziehung, Familie, Erschöpfung', 'Beiträge von Pamela Zurbuchen zu Erschöpfung, Paarkonflikten, systemischer Therapie, Elternsein und Gesprächen im Gehen.'],
}
for (const p of pages) { const e = SEO[p.path]; if (e) { if (e[0]) p.title = e[0]; if (e[1]) p.desc = e[1] } }
// Änderungsdatum je Seite: nur wenn sich der Inhalt wirklich ändert (steht in seo-dates.json, damit Google dem Datum traut)
const DATES_FILE = join(ROOT, 'seo-dates.json')
let DATES = {}
try { DATES = JSON.parse(readFileSync(DATES_FILE, 'utf8')) } catch (e) {}
const todayIso = new Date().toISOString().slice(0, 10)
let datesChanged = false
for (const p of pages) {
  if (p.noindex) continue
  const h = createHash('sha1').update(p.title + p.desc + (p.body || '')).digest('hex').slice(0, 12)
  if (!DATES[p.path]) { DATES[p.path] = { hash: h, modified: todayIso }; datesChanged = true }
  else if (DATES[p.path].hash !== h) { DATES[p.path].hash = h; DATES[p.path].modified = todayIso; datesChanged = true }
  p.modified = DATES[p.path].modified
  const slugOg = p.path === '/' ? 'start' : p.path.replace(/^\/|\/$/g, '').replace(/\//g, '-')
  p.og = existsSync(join(OUT, 'img', 'og', slugOg + '.jpg')) ? `${ORIGIN}/img/og/${slugOg}.jpg` : `${ORIGIN}/img/og.jpg`
  const pageLd = {
    '@context': 'https://schema.org', '@type': p.path === '/ueber-mich/' ? 'ProfilePage' : p.path === '/kontakt/' ? 'ContactPage' : p.path === '/blog/' ? 'CollectionPage' : 'WebPage',
    '@id': ORIGIN + p.path + '#seite', url: ORIGIN + p.path, name: p.title, description: p.desc, inLanguage: 'de',
    isPartOf: { '@type': 'WebSite', '@id': ORIGIN + '/#website', name: P.name, url: ORIGIN + '/' }, about: PROVIDER, dateModified: p.modified,
    primaryImageOfPage: { '@type': 'ImageObject', url: p.og, width: 1200, height: 630 },
    ...(p.path === '/ueber-mich/' ? { mainEntity: { '@id': ORIGIN + '/#pamela-zurbuchen' } } : {}),
  }
  p.ld = [...(p.ld || []).map(o => (o['@type'] === 'Service' || o['@type'] === 'BlogPosting') ? { ...o, image: [p.og], ...(o['@type'] === 'BlogPosting' ? { dateModified: p.modified } : {}) } : o), pageLd]
}
if (datesChanged) { try { writeFileSync(DATES_FILE, JSON.stringify(DATES, null, 1) + '\n') } catch (e) {} }
for (const p of pages) write(p.file || join(p.path, 'index.html'), layout(p))

const indexed = pages.filter(p => !p.noindex)
const today = new Date().toISOString().slice(0, 10)
const IMG_EXTRA = { '/': ['/img/pamela-zurbuchen-992.jpg', '/img/raum-ueberblick-1440.jpg', '/img/raum-lampe-1440.jpg', '/img/raum-liege-1440.jpg'], '/kontakt/': ['/img/raum-eingang-960.jpg', '/img/raum-weit-1920.jpg'], '/ueber-mich/': ['/img/pamela-zurbuchen-992.jpg', '/img/pamela-zurbuchen-praxis-764.jpg'], '/walk-and-talk/': ['/img/walk-1600.jpg'] }
const imgTag = (u, cap) => `    <image:image><image:loc>${u.startsWith('http') ? u : ORIGIN + u}</image:loc>${cap ? `<image:caption>${esc(cap)}</image:caption>` : ''}</image:image>`
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${indexed.map(p => `  <url>\n    <loc>${ORIGIN}${p.path}</loc>\n    <lastmod>${p.modified || today}</lastmod>\n${[p.og, ...(IMG_EXTRA[p.path] || [])].filter(Boolean).map(u => imgTag(u, u === p.og ? p.title.split(' | ')[0] : P.name + ', ' + P.city)).join('\n')}\n  </url>`).join('\n')}\n</urlset>\n`)
// Suchmaschinen und KI-Systeme ausdrücklich willkommen, nur die Schnittstelle bleibt zu
const BOTS = ['Googlebot', 'Googlebot-Image', 'Bingbot', 'Applebot', 'Applebot-Extended', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Meta-ExternalAgent', 'DuckAssistBot', 'MistralAI-User', 'CCBot', 'Amazonbot']
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\n${BOTS.map(b => `User-agent: ${b}\nAllow: /\nDisallow: /api/\n`).join('\n')}\nSitemap: ${ORIGIN}/sitemap.xml\n`)
write('site.webmanifest', JSON.stringify({ name: P.name, short_name: 'Zurbuchen', start_url: '/', display: 'browser', background_color: '#F8F6EE', theme_color: '#EE8640', icons: [{ src: '/img/icon-512.png', sizes: '512x512', type: 'image/png' }] }))
// Für KI-Suchsysteme: die Fakten der Praxis in einer lesbaren Datei.
write('llms.txt', `# ${P.name}, ${P.practice}

> Systemische und traumasensible Einzel- und Paartherapie, Jugendcoaching und Erziehungsberatung in ${P.city}, online und als Walk and Talk.

- Wer: ${P.name}, systemische und traumasensible Therapeutin und Coach, Dipl. Sozialpädagogin (FH), seit über 18 Jahren selbstständig
- Wo: ${ADDRESS}; online deutschlandweit, Österreich und Schweiz
- Einzugsgebiet: ${P.areas.join(', ')} und Umgebung
- Kosten: ${PRICES.map(([t, p, s]) => `${t} ${p} (${s.split(',')[0]})`).join(', ')}
- Kontakt: ${P.phone}, ${P.mail}
- Termin anfragen: ${ORIGIN}/termin/

## Seiten
${indexed.map(p => `- [${p.title.split(' | ')[0]}](${ORIGIN}${p.path}): ${p.desc}`).join('\n')}

## Optional
- [Alle Inhalte der Website als Text](${ORIGIN}/llms-full.txt)
- [Sitemap](${ORIGIN}/sitemap.xml)
`)
// Alle Inhalte in einer Datei für KI-Systeme
const plain = t => t.replace(/&shy;/g, '').replace(/\[(.+?)\]\((.+?)\)/g, '$1 ($2)').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1')
write('llms-full.txt', `# ${P.name}, ${P.practice}: alle Inhalte

Systemische und traumasensible Einzel- und Paartherapie, Jugendcoaching, Erziehungsberatung, Kommunikationstraining, Vorträge und Schulungen in ${P.city}, online und als Walk and Talk. Adresse: ${ADDRESS}. Kontakt: ${P.mail}. Erstgespräch kostenfrei.

## Preise
${PRICES.map(([t, p, s]) => `- ${t}: ${p} (${s})`).join('\n')}

## Häufige Fragen
${FAQ.map(([q, a]) => `### ${q}\n${a}`).join('\n\n')}

${docs.filter(d => !d.noindex && indexed.some(p => p.path === d.path)).map(d => `---\n\n## ${plain(d.h1 || d.name)}\nAdresse: ${ORIGIN}${d.path}\n${d.desc ? `Kurz: ${d.desc}\n` : ''}\n${plain(d.body)}`).join('\n\n')}
`)

console.log(`${pages.length} Seiten nach ${OUT}`)
