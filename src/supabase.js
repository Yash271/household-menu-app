import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// The anon key is designed for browser use. Database access is intentionally
// public for this no-login household app; keep only household menu data here.
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
