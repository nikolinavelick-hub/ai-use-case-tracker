import { createClient } from '@supabase/supabase-js'

// These values come from the .env file (locally) or from Netlify's
// environment variables (in production). Vite only exposes variables
// that start with VITE_ to the browser.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in the values.'
  )
}

// One shared client for the whole app. Import it wherever you need Supabase:
//   import { supabase } from './lib/supabaseClient'
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
