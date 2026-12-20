import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null until VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set; the app then runs on placeholder data. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null
export const isSupabaseConfigured = supabase !== null
export const PREVIEW_BUCKET = 'previews'
export const SKILL_FILES_BUCKET = 'skill-files'
