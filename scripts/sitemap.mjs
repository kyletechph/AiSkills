// Writes dist/sitemap.xml after `vite build`: the main pages plus every published
// skill/plugin and every AI's list, read from Supabase with the public anon key.
// It never fails the build: without Supabase it lists the main pages only.
import { writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'

const SITE = 'https://skill-check.online'
const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY

async function rows(path) {
  const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return res.json()
}

const pages = [
  { loc: '/', priority: '1.0', changefreq: 'daily' },
  { loc: '/ai', priority: '0.9', changefreq: 'weekly' },
  { loc: '/install', priority: '0.6', changefreq: 'monthly' },
  { loc: '/credits', priority: '0.3', changefreq: 'monthly' },
]

try {
  if (!url || !key) throw new Error('no Supabase keys')
  const [skills, ais] = await Promise.all([
    rows('skills?select=slug,type,updated_at&published=eq.true&order=updated_at.desc&limit=5000'),
    rows('ais?select=slug&enabled=eq.true&order=sort_order'),
  ])
  const hasPlugins = skills.some((s) => s.type === 'plugin')
  for (const a of ais) {
    pages.push({ loc: `/ai/${a.slug}`, priority: '0.8', changefreq: 'daily' })
    if (hasPlugins) pages.push({ loc: `/ai/${a.slug}/plugins`, priority: '0.6', changefreq: 'weekly' })
  }
  for (const s of skills) {
    pages.push({ loc: `/${s.type === 'plugin' ? 'plugins' : 'skills'}/${s.slug}`, priority: '0.7', changefreq: 'weekly', lastmod: s.updated_at?.slice(0, 10) })
  }
  console.log(`sitemap: ${skills.length} skills/plugins, ${ais.length} AIs`)
} catch (e) {
  console.warn(`sitemap: main pages only (${e instanceof Error ? e.message : e})`)
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages
    .map((p) => `  <url><loc>${esc(SITE + p.loc)}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}<changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`)
    .join('\n') +
  '\n</urlset>\n'
writeFileSync('dist/sitemap.xml', xml)
console.log(`sitemap: wrote ${pages.length} URLs to dist/sitemap.xml`)
