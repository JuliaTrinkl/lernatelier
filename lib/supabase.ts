import { createClient, SupabaseClient } from '@supabase/supabase-js';

let _supabase: SupabaseClient | null = null;

function isConfigured(): boolean {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    return url.startsWith('http://') || url.startsWith('https://');
}

export function getSupabase(): SupabaseClient {
    if (_supabase) return _supabase;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    if (isConfigured()) {
        _supabase = createClient(supabaseUrl, supabaseAnonKey);
    } else {
        // Placeholder — Supabase is not configured yet
        _supabase = createClient('https://placeholder.supabase.co', 'placeholder-key');
    }

    return _supabase;
}

export const supabaseConfigured = isConfigured();

// Lazy proxy so importing `supabase` doesn't immediately crash
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabase: SupabaseClient = new Proxy({} as any, {
    get(_target, prop) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (getSupabase() as any)[prop];
    },
});
