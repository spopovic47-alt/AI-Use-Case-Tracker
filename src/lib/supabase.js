import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Reserved for the auth phase. Nothing imports this yet: every data access in
 * the UI goes through src/lib/api.js, which is the single seam to replace.
 *
 * Only the publishable (anon) key is ever used here. The service_role key must
 * never reach the frontend.
 */
export const supabase = url && anonKey ? createClient(url, anonKey) : null
