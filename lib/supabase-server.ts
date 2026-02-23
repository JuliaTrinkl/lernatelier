import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Create a Supabase client that works in Next.js middleware (edge runtime).
 * It reads/writes auth tokens from/to cookies on the request/response.
 */
export function createSupabaseMiddlewareClient(req: NextRequest, res: NextResponse) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    return createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
            getAll() {
                return req.cookies.getAll();
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value, options }) => {
                    req.cookies.set(name, value);
                    res.cookies.set(name, value, options);
                });
            },
        },
    });
}
