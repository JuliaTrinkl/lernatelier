'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import type { User, Session } from '@supabase/supabase-js';

export type UserRole = 'STUDENT' | 'TEACHER' | 'PARENT' | 'ADMIN';

export interface AppUser {
    id: string;
    email?: string;
    role: UserRole;
    fullName: string;
    avatarUrl?: string;
}

interface AuthContextType {
    user: AppUser | null;
    session: Session | null;
    loading: boolean;
    configured: boolean;
    signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
    signUpWithEmail: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
    signInAsStudent: (name: string) => Promise<{ error?: string }>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    session: null,
    loading: true,
    configured: false,
    signInWithEmail: async () => ({}),
    signUpWithEmail: async () => ({}),
    signInAsStudent: async () => ({}),
    signOut: async () => { },
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<AppUser | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    // Load profile for an authenticated (Supabase Auth) user
    const loadProfile = useCallback(async (authUser: User) => {
        if (!supabaseConfigured) return;
        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authUser.id)
            .single();

        if (profile) {
            setUser({
                id: profile.id,
                email: authUser.email,
                role: profile.role,
                fullName: profile.full_name,
                avatarUrl: profile.avatar_url,
            });
        }
    }, []);

    // Check for student in localStorage on mount
    useEffect(() => {
        const storedStudent = localStorage.getItem('lernatelier_student');
        if (storedStudent) {
            try {
                const student = JSON.parse(storedStudent) as AppUser;
                setUser(student);
            } catch {
                localStorage.removeItem('lernatelier_student');
            }
        }

        if (!supabaseConfigured) {
            setLoading(false);
            return;
        }

        // Check for Supabase auth session
        supabase.auth.getSession().then(({ data: { session: s } }) => {
            setSession(s);
            if (s?.user) {
                loadProfile(s.user);
            }
            setLoading(false);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
            setSession(s);
            if (s?.user) {
                loadProfile(s.user);
            } else {
                const storedStudent = localStorage.getItem('lernatelier_student');
                if (!storedStudent) {
                    setUser(null);
                }
            }
        });

        return () => subscription.unsubscribe();
    }, [loadProfile]);

    const signInWithEmail = async (email: string, password: string) => {
        if (!supabaseConfigured) return { error: 'Supabase ist nicht konfiguriert. Bitte .env.local Datei prüfen.' };
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error: error.message };
        return {};
    };

    const signUpWithEmail = async (email: string, password: string, fullName: string) => {
        if (!supabaseConfigured) return { error: 'Supabase ist nicht konfiguriert. Bitte .env.local Datei prüfen.' };
        const trimmedName = fullName.trim();
        if (trimmedName.length < 2) return { error: 'Name muss mindestens 2 Zeichen lang sein.' };
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) return { error: error.message };
        if (data.user) {
            // Always create as STUDENT — teachers/parents are created via Supabase dashboard
            const { error: profileError } = await supabase.from('profiles').insert({
                id: data.user.id,
                full_name: trimmedName,
                role: 'STUDENT',
            });
            if (profileError) return { error: profileError.message };
        }
        return {};
    };

    const signInAsStudent = async (name: string) => {
        if (!supabaseConfigured) return { error: 'Supabase ist nicht konfiguriert. Bitte .env.local Datei prüfen.' };
        const trimmedName = name.trim();
        if (trimmedName.length < 2 || trimmedName.length > 100) {
            return { error: 'Name muss zwischen 2 und 100 Zeichen lang sein.' };
        }
        const { data: profiles, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'STUDENT')
            .ilike('full_name', trimmedName);

        if (error) return { error: error.message };
        if (!profiles || profiles.length === 0) {
            return { error: 'Kein Schüler mit diesem Namen gefunden.' };
        }

        const profile = profiles[0];
        const student: AppUser = {
            id: profile.id,
            role: 'STUDENT',
            fullName: profile.full_name,
            avatarUrl: profile.avatar_url,
        };

        localStorage.setItem('lernatelier_student', JSON.stringify(student));
        setUser(student);
        return {};
    };

    const signOut = async () => {
        localStorage.removeItem('lernatelier_student');
        if (supabaseConfigured) {
            await supabase.auth.signOut();
        }
        setUser(null);
        setSession(null);
    };

    return (
        <AuthContext.Provider value={{ user, session, loading, configured: supabaseConfigured, signInWithEmail, signUpWithEmail, signInAsStudent, signOut }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
