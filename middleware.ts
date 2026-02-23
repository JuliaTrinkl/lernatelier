import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseMiddlewareClient } from '@/lib/supabase-server';

/**
 * Next.js Middleware — runs on every matched route BEFORE the page renders.
 * Enforces authentication and role-based access control server-side.
 */
export async function middleware(req: NextRequest) {
    const res = NextResponse.next();
    const { pathname } = req.nextUrl;

    // Check if Supabase is configured
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    if (!supabaseUrl.startsWith('http')) {
        // Supabase not configured — allow through (dev/setup mode)
        return res;
    }

    const supabase = createSupabaseMiddlewareClient(req, res);

    // Get the authenticated session
    const { data: { user } } = await supabase.auth.getUser();

    // ── Teacher routes ──────────────────────────────────────────
    if (pathname.startsWith('/teacher')) {
        if (!user) {
            return NextResponse.redirect(new URL('/', req.url));
        }
        // Check role from profiles table
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profile || profile.role !== 'TEACHER') {
            return NextResponse.redirect(new URL('/', req.url));
        }
        return res;
    }

    // ── Parent routes ───────────────────────────────────────────
    if (pathname.startsWith('/parent')) {
        if (!user) {
            return NextResponse.redirect(new URL('/', req.url));
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profile || profile.role !== 'PARENT') {
            return NextResponse.redirect(new URL('/', req.url));
        }
        return res;
    }

    // ── API generate route ──────────────────────────────────────
    if (pathname.startsWith('/api/generate')) {
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (!profile || profile.role !== 'TEACHER') {
            return NextResponse.json({ error: 'Nur Lehrpersonen dürfen Inhalte generieren.' }, { status: 403 });
        }
        return res;
    }

    // ── Student routes ──────────────────────────────────────────
    // Students use localStorage (no Supabase Auth), so we can't fully
    // verify server-side. We allow these through — the client-side
    // auth-context handles the redirect if no student is in localStorage.
    // This is an acceptable trade-off since student data is already
    // scoped by student_id in RLS policies.

    return res;
}

export const config = {
    matcher: [
        '/teacher/:path*',
        '/parent/:path*',
        '/student/:path*',
        '/api/generate',
    ],
};
