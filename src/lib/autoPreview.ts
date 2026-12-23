/**
 * Auto preview: a mockup drawn from a skill's own text, shown when it has no
 * preview image. Same look as the preview.jpg files packed into skill zips.
 */

export type FrameStyle = 'center' | 'graphite' | 'paper' | 'float' | 'window'
export type ArtKind = 'motion' | 'video' | 'graphic' | 'ui' | 'research' | 'system' | 'critique' | 'code' | 'writing' | 'data' | 'security' | 'growth'

export type Theme = {
  bg: string
  glow: string
  glowOpacity: number
  win: string
  bar: string
  urlBg: string
  urlFg: string
  fg: string
  sec: string
  border: string
  art: string
  line: string
  tilt: number
  scale: number
  shadow: string
}

export const THEMES: Record<FrameStyle, Theme> = {
  center: { bg: '#09090B', glow: '#8B5CF6', glowOpacity: 0.55, win: '#111113', bar: '#18181B', urlBg: '#232327', urlFg: '#A1A1AA', fg: '#FAFAFA', sec: '#A1A1AA', border: '#27272A', art: '#18181B', line: '#2E2E33', tilt: 0, scale: 1, shadow: 'rgba(0,0,0,.55)' },
  graphite: { bg: '#111113', glow: '#FF9FFC', glowOpacity: 0.25, win: '#0B0B0C', bar: '#151518', urlBg: '#1F1F23', urlFg: '#8A8A93', fg: '#FAFAFA', sec: '#9F9FA8', border: '#26262B', art: '#151518', line: '#2B2B31', tilt: 10, scale: 0.94, shadow: 'rgba(0,0,0,.55)' },
  paper: { bg: '#F4F4F5', glow: '#C4B5FD', glowOpacity: 0.55, win: '#FFFFFF', bar: '#F7F7F8', urlBg: '#ECECEE', urlFg: '#71717A', fg: '#0B0B0C', sec: '#52525B', border: '#E4E4E7', art: '#F4F4F5', line: '#E2E2E6', tilt: 0, scale: 1, shadow: 'rgba(0,0,0,.18)' },
  float: { bg: '#EDEBF5', glow: '#8B5CF6', glowOpacity: 0.35, win: '#FFFFFF', bar: '#F7F7F8', urlBg: '#ECECEE', urlFg: '#71717A', fg: '#0B0B0C', sec: '#52525B', border: '#E4E4E7', art: '#F4F2FA', line: '#E2E0EA', tilt: -12, scale: 0.93, shadow: 'rgba(0,0,0,.18)' },
  window: { bg: 'linear-gradient(135deg,#1E1B4B,#581C87 55%,#BE185D)', glow: '#FF9FFC', glowOpacity: 0.25, win: '#FFFFFF', bar: '#F7F7F8', urlBg: '#ECECEE', urlFg: '#71717A', fg: '#0B0B0C', sec: '#52525B', border: '#E4E4E7', art: '#F4F4F5', line: '#E2E2E6', tilt: 0, scale: 0.96, shadow: 'rgba(0,0,0,.18)' },
}

const STYLES: FrameStyle[] = ['center', 'paper', 'window', 'graphite', 'float']
const ACCENTS = ['#8B5CF6', '#EC4899', '#3B82F6', '#10B981', '#F59E0B', '#06B6D4']

/** Small stable hash, so a skill always gets the same frame and colour. */
export function hashOf(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

export function pickLook(slug: string) {
  const h = hashOf(slug)
  return { style: STYLES[h % STYLES.length], accent: ACCENTS[Math.floor(h / 7) % ACCENTS.length], seed: (h % 997) + 1 }
}

const RULES: [ArtKind, RegExp][] = [
  ['security', /secur|threat|semgrep|supply.chain|vulnerab|guardrail|pentest/],
  ['video', /video|remotion|film|reel|explainer|b-roll|lower.third|showreel|storyboard|slides|presentation|script.pacer/],
  ['motion', /anim|motion|gsap|transition|easing|micro.?interaction|lottie|kinetic|after.effects|gesture/],
  ['graphic', /logo|\bbrand|illustration|poster|banner|social.post|screenshot|figure|thumbnail|graphic/],
  ['growth', /\bseo\b|marketing|\bcro\b|copywrit|pricing|\blaunch\b|cold.email|\bemails?\b|newsletter|ads?\b|conversion/],
  ['data', /\bdata\b|statist|chart|spreadsheet|polars|matplotlib|scikit|notebook|jupyter|\bsql\b|postgres|dashboard|machine.learning|\bml\b/],
  ['critique', /critique|review|audit|heuristic|accessib|wcag|\bqa\b|unslop/],
  ['research', /research|interview|persona|survey|journey|empathy|jobs.to|affinity|card.sort|usability|stakeholder/],
  ['system', /design.system|token|theming|tailwind|component.spec|pattern.library|icon.system|spacing|typography|color.system/],
  ['writing', /writ|\bdocs?\b|documentation|blog|article|citation|essay|notes|meeting|\bteach|study|outline|prompt/],
  ['ui', /\bui\b|\bux\b|interface|wireframe|prototype|frontend|layout|landing|website|app\b/],
]

const BY_CATEGORY: Record<string, ArtKind> = {
  'video-animation': 'motion',
  coding: 'code',
  'ui-ux': 'ui',
  'graphic-design': 'graphic',
  writing: 'writing',
  productivity: 'data',
}

/** Chooses the illustration: the skill's name first, then its category, then its description. */
export function pickKind(slug: string, title: string, category: string, description: string): ArtKind {
  const name = `${slug} ${title}`.toLowerCase()
  for (const [kind, rx] of RULES) if (rx.test(name)) return kind
  if (BY_CATEGORY[category]) return BY_CATEGORY[category]
  const text = description.toLowerCase()
  for (const [kind, rx] of RULES) if (rx.test(text)) return kind
  return 'code'
}

/** The illustration on the right of the mockup, as SVG markup. Built only from fixed shapes and theme colours. */
export function artSvg(kind: ArtKind, t: Theme, a: string, seed: number) {
  let s0 = seed
  const r = (n: number) => {
    s0 = (s0 * 9301 + 49297) % 233280
    return (s0 / 233280) * n
  }
  const W = 520
  const H = 470
  const L = t.line
  const F = t.fg
  const S2 = t.sec
  const sans = "font-family=\"Geist, sans-serif\""
  const mono = "font-family=\"'Geist Mono', monospace\""
  let s = `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`
  s += `<defs><radialGradient id="ag${seed}" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="${a}" stop-opacity=".35"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#ag${seed})"/>`
  if (kind === 'motion') {
    s += `<path d="M60 380 C 200 380, 260 100, 460 90" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>`
    s += `<line x1="60" y1="380" x2="170" y2="380" stroke="${S2}" stroke-dasharray="5 6" stroke-width="2"/><line x1="460" y1="90" x2="330" y2="90" stroke="${S2}" stroke-dasharray="5 6" stroke-width="2"/>`
    s += `<circle cx="60" cy="380" r="9" fill="${F}"/><circle cx="170" cy="380" r="7" fill="${F}"/><circle cx="460" cy="90" r="11" fill="${F}"/><circle cx="330" cy="90" r="7" fill="${F}"/>`
    for (let i = 0; i < 7; i++) {
      const k = i / 6
      const x = 90 + k * 330
      const y = 340 - Math.pow(k, 0.7) * 250
      s += `<rect x="${x}" y="${y}" width="${18 + k * 18}" height="${18 + k * 18}" rx="6" fill="${a}" opacity="${0.25 + k * 0.7}" transform="rotate(${k * 45} ${x + 15} ${y + 15})"/>`
    }
  } else if (kind === 'video') {
    s += `<rect x="40" y="40" width="440" height="230" rx="16" fill="${t.win}" stroke="${L}"/><circle cx="260" cy="155" r="38" fill="${a}"/><path d="M250 136 L278 155 L250 174 Z" fill="#fff"/>`
    const tracks: [string, number][] = [[a, 0.9], ['#F472B6', 0.7], [S2, 0.45]]
    tracks.forEach(([c, o], i) => {
      let x = 40
      while (x < 470) {
        const w = 50 + r(90)
        s += `<rect x="${x}" y="${300 + i * 44}" width="${Math.min(w, 480 - x)}" height="32" rx="8" fill="${c}" opacity="${o}"/>`
        x += w + 8
      }
    })
    s += `<rect x="${160 + r(160)}" y="290" width="3" height="146" fill="${F}"/>`
  } else if (kind === 'graphic') {
    ;[a, '#F472B6', '#FBBF24', '#34D399', F].forEach((c, i) => (s += `<rect x="${40 + i * 92}" y="360" width="80" height="80" rx="14" fill="${c}"/>`))
    s += `<circle cx="150" cy="170" r="100" fill="${a}" opacity=".9"/><rect x="230" y="90" width="170" height="170" rx="36" fill="#F472B6" opacity=".85" transform="rotate(12 315 175)"/><path d="M300 300 L420 300 L360 200 Z" fill="#FBBF24" opacity=".9"/>`
    s += `<text x="150" y="190" ${sans} font-weight="600" font-size="64" fill="#fff" text-anchor="middle">Aa</text>`
  } else if (kind === 'ui') {
    s += `<rect x="30" y="30" width="460" height="410" rx="16" fill="${t.win}" stroke="${L}"/><rect x="30" y="30" width="460" height="46" rx="16" fill="${t.bar}"/>`
    s += `<rect x="54" y="96" width="220" height="22" rx="6" fill="${F}" opacity=".85"/><rect x="54" y="128" width="320" height="12" rx="6" fill="${S2}" opacity=".5"/><rect x="54" y="148" width="260" height="12" rx="6" fill="${S2}" opacity=".5"/>`
    s += `<rect x="54" y="176" width="120" height="36" rx="18" fill="${a}"/><rect x="186" y="176" width="110" height="36" rx="18" fill="none" stroke="${L}" stroke-width="2"/>`
    for (let i = 0; i < 3; i++) {
      const x = 54 + i * 142
      s += `<rect x="${x}" y="240" width="128" height="176" rx="12" fill="${t.art}" stroke="${L}"/><rect x="${x + 12}" y="252" width="104" height="70" rx="8" fill="${a}" opacity="${0.25 + i * 0.2}"/><rect x="${x + 12}" y="336" width="80" height="10" rx="5" fill="${F}" opacity=".7"/><rect x="${x + 12}" y="354" width="100" height="8" rx="4" fill="${S2}" opacity=".45"/>`
    }
  } else if (kind === 'research') {
    const notes = ['#FDE68A', '#FBCFE8', '#C7D2FE', '#BBF7D0', '#FED7AA', '#DDD6FE']
    for (let i = 0; i < 6; i++) {
      const x = 50 + (i % 3) * 145
      const y = 60 + Math.floor(i / 3) * 190
      const rot = r(10) - 5
      s += `<g transform="rotate(${rot} ${x + 60} ${y + 70})"><rect x="${x}" y="${y}" width="125" height="140" rx="6" fill="${notes[i]}"/><rect x="${x + 14}" y="${y + 22}" width="90" height="9" rx="4" fill="#0B0B0C" opacity=".55"/><rect x="${x + 14}" y="${y + 40}" width="70" height="8" rx="4" fill="#0B0B0C" opacity=".3"/><rect x="${x + 14}" y="${y + 56}" width="82" height="8" rx="4" fill="#0B0B0C" opacity=".3"/></g>`
    }
    s += `<circle cx="440" cy="420" r="26" fill="${a}"/><path d="M430 420 l7 7 l14 -15" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`
  } else if (kind === 'system') {
    ;[a, '#A78BFA', '#C4B5FD', '#EDE9FE'].forEach(
      (c, i) => (s += `<rect x="${40 + i * 112}" y="50" width="100" height="100" rx="14" fill="${c}"/><text x="${44 + i * 112}" y="172" ${mono} font-size="13" fill="${S2}">${['600', '400', '300', '100'][i]}</text>`),
    )
    const buttons: [string, string, string][] = [['Button', a, '#fff'], ['Secondary', 'none', F], ['Ghost', 'none', S2]]
    buttons.forEach(([n, bg, fg], i) => {
      s += `<rect x="40" y="${210 + i * 66}" width="200" height="48" rx="24" fill="${bg}" stroke="${bg === 'none' ? L : 'none'}" stroke-width="2"/><text x="140" y="${240 + i * 66}" ${sans} font-weight="500" font-size="17" fill="${fg}" text-anchor="middle">${n}</text>`
    })
    for (let i = 0; i < 4; i++) s += `<rect x="280" y="${210 + i * 52}" width="${200 - i * 28}" height="${14 + (3 - i) * 6}" rx="5" fill="${F}" opacity="${0.85 - i * 0.17}"/>`
    s += `<text x="280" y="440" ${mono} font-size="14" fill="${S2}">--space-4: 16px</text>`
  } else if (kind === 'code') {
    s += `<rect x="30" y="40" width="460" height="390" rx="16" fill="#0D0D10" stroke="${L}"/><circle cx="56" cy="64" r="6" fill="#FF5F57"/><circle cx="76" cy="64" r="6" fill="#FEBC2E"/><circle cx="96" cy="64" r="6" fill="#28C840"/>`
    const rows: [string, number, string, number][] = [[a, 60, '#E4E4E7', 140], ['#F472B6', 90, '#A1A1AA', 110], ['#60A5FA', 50, '#E4E4E7', 180], ['#A1A1AA', 0, '#71717A', 220], [a, 70, '#E4E4E7', 120], ['#34D399', 110, '#A1A1AA', 90], ['#F472B6', 40, '#E4E4E7', 200], ['#60A5FA', 80, '#A1A1AA', 130], [a, 50, '#E4E4E7', 160]]
    rows.forEach(([c, w1, c2, w2], i) => {
      const y = 104 + i * 34
      const ind = (i % 3) * 22
      s += `<text x="52" y="${y + 9}" ${mono} font-size="13" fill="#52525B">${i + 1}</text>`
      if (w1) s += `<rect x="${84 + ind}" y="${y}" width="${w1}" height="12" rx="4" fill="${c}"/>`
      s += `<rect x="${92 + ind + w1}" y="${y}" width="${w2}" height="12" rx="4" fill="${c2}" opacity=".7"/>`
    })
    s += `<rect x="300" y="392" width="160" height="26" rx="13" fill="${a}"/><text x="380" y="410" ${mono} font-size="13" fill="#fff" text-anchor="middle">✓ tests pass</text>`
  } else if (kind === 'writing') {
    s += `<rect x="90" y="30" width="340" height="410" rx="12" fill="${t.win}" stroke="${L}"/><rect x="124" y="70" width="200" height="22" rx="6" fill="${F}" opacity=".85"/>`
    for (let i = 0; i < 11; i++) {
      const y = 116 + i * 26 + (i > 4 ? 18 : 0)
      s += `<rect x="124" y="${y}" width="${i === 4 || i === 10 ? 160 : 272 - r(40)}" height="10" rx="5" fill="${S2}" opacity=".45"/>`
    }
    s += `<rect x="124" y="244" width="140" height="12" rx="6" fill="${a}" opacity=".85"/>`
    s += `<g transform="rotate(-30 420 380)"><rect x="330" y="368" width="150" height="22" rx="4" fill="${a}"/><path d="M480 368 l26 11 l-26 11 z" fill="${F}"/></g>`
  } else if (kind === 'data') {
    s += `<rect x="30" y="40" width="460" height="390" rx="16" fill="${t.win}" stroke="${L}"/>`
    ;[120, 180, 140, 230, 200, 280, 250].forEach((h, i) => (s += `<rect x="${70 + i * 56}" y="${390 - h}" width="36" height="${h}" rx="8" fill="${a}" opacity="${0.35 + i * 0.09}"/>`))
    const pts = [[88, 300], [144, 250], [200, 270], [256, 190], [312, 210], [368, 140], [424, 160]]
    s += `<path d="M${pts.map((p) => p.join(' ')).join(' L')}" stroke="#F472B6" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    pts.forEach(([x, y]) => (s += `<circle cx="${x}" cy="${y}" r="6" fill="${t.win}" stroke="#F472B6" stroke-width="3"/>`))
    s += `<line x1="60" y1="392" x2="460" y2="392" stroke="${L}" stroke-width="2"/>`
  } else if (kind === 'security') {
    s += `<path d="M260 50 L400 100 V220 C400 320 330 390 260 420 C190 390 120 320 120 220 V100 Z" fill="${a}" opacity=".9"/>`
    s += `<path d="M260 80 L375 120 V220 C375 302 318 362 260 388 C202 362 145 302 145 220 V120 Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>`
    s += `<path d="M205 235 l40 40 l75 -85" stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  } else if (kind === 'growth') {
    s += `<rect x="30" y="40" width="460" height="390" rx="16" fill="${t.win}" stroke="${L}"/><rect x="60" y="70" width="400" height="44" rx="22" fill="${t.art}" stroke="${L}"/><circle cx="88" cy="92" r="9" fill="none" stroke="${S2}" stroke-width="3"/><rect x="110" y="86" width="190" height="12" rx="6" fill="${S2}" opacity=".5"/>`
    s += `<path d="M70 380 C 150 370, 200 330, 260 290 S 380 170, 450 140" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M70 380 C 150 370, 200 330, 260 290 S 380 170, 450 140 V400 H70 Z" fill="${a}" opacity=".15"/>`
    s += `<rect x="330" y="160" width="110" height="40" rx="20" fill="${a}"/><text x="385" y="186" ${sans} font-weight="600" font-size="18" fill="#fff" text-anchor="middle">+128%</text>`
  } else {
    s += `<rect x="40" y="40" width="440" height="390" rx="16" fill="${t.win}" stroke="${L}"/><rect x="70" y="80" width="230" height="26" rx="6" fill="${F}" opacity=".85"/><rect x="70" y="120" width="340" height="12" rx="6" fill="${S2}" opacity=".45"/><rect x="70" y="142" width="300" height="12" rx="6" fill="${S2}" opacity=".45"/><rect x="70" y="180" width="380" height="150" rx="12" fill="${a}" opacity=".22"/><rect x="70" y="350" width="140" height="44" rx="22" fill="${a}"/>`
    ;[[300, 92], [450, 250], [210, 372]].forEach(
      ([x, y], i) => (s += `<circle cx="${x}" cy="${y}" r="20" fill="#F43F5E"/><text x="${x}" y="${y + 6}" ${sans} font-weight="600" font-size="17" fill="#fff" text-anchor="middle">${i + 1}</text>`),
    )
  }
  return s + '</svg>'
}
