import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// On Cloudflare (or any CI) a build without the Supabase keys would quietly go live in
// demo mode, so stop with instructions instead. Local builds without keys still work.
function requireSupabaseKeysInCi(mode: string) {
  const ci = process.env.CI || process.env.WORKERS_CI || process.env.CF_PAGES
  if (!ci) return
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const missing = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'].filter((k) => !env[k])
  if (missing.length) {
    throw new Error(
      `Missing ${missing.join(' and ')}. In Cloudflare: Workers & Pages > your project > Settings > Build > ` +
        'Variables and secrets (build variables, not the runtime ones), add them, then deploy again.',
    )
  }
}

export default defineConfig(({ mode }) => {
  requireSupabaseKeysInCi(mode)
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  }
})
