'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { DataService } from '@/lib/data-service';

interface DossierRow {
    id: string;
    title: string;
    description: string;
    level: number;
    subjects: { name: string; icon: string } | null;
}

interface ClassRow {
    id: string;
    name: string;
    subjects: { name: string; icon: string } | null;
}

export default function TeacherDashboard() {
    const { user, signOut, loading: authLoading } = useAuth();
    const router = useRouter();
    const [dossiers, setDossiers] = useState<DossierRow[]>([]);
    const [classes, setClasses] = useState<ClassRow[]>([]);
    const [studentCount, setStudentCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        async function load() {
            try {
                const [d, c, s] = await Promise.all([
                    DataService.getDossiers(),
                    user ? DataService.getClassesForTeacher(user.id) : [],
                    DataService.getAllStudents(),
                ]);
                setDossiers(d || []);
                setClasses(c || []);
                setStudentCount(s?.length || 0);
            } catch (err) {
                console.error('Failed to load dashboard:', err);
            }
            setLoading(false);
        }
        if (user) load();
    }, [user]);

    if (authLoading || loading) {
        return <div className="page-loading"><div className="spinner" /><p>Wird geladen...</p></div>;
    }

    return (
        <div className="page-container">
            <aside className="sidebar">
                <div className="sidebar-logo">
                    <span>🎓</span>
                    <span>LernAtelier</span>
                </div>
                <nav className="sidebar-nav">
                    <button className="sidebar-link active">📊 Dashboard</button>
                    <button className="sidebar-link" onClick={() => router.push('/teacher/studio')}>🎨 Studio</button>
                </nav>
                <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <div className="avatar">{user?.fullName?.charAt(0) || 'T'}</div>
                        <div>
                            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.fullName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Lehrperson</div>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={() => { signOut(); router.push('/'); }}>
                        Abmelden
                    </button>
                </div>
            </aside>

            <main className="main-content">
                <div className="page-header">
                    <h1>Dashboard</h1>
                    <p>Willkommen zurück, {user?.fullName?.split(' ')[0]}!</p>
                </div>

                <div className="grid-3" style={{ marginBottom: '2rem' }}>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)', color: 'var(--accent-blue)' }}>📚</div>
                        <div>
                            <div className="stat-value">{dossiers.length}</div>
                            <div className="stat-label">Themen</div>
                        </div>
                    </div>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-emerald)' }}>🏫</div>
                        <div>
                            <div className="stat-value">{classes.length}</div>
                            <div className="stat-label">Klassen</div>
                        </div>
                    </div>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.15)', color: 'var(--accent-purple)' }}>👩‍🎓</div>
                        <div>
                            <div className="stat-value">{studentCount}</div>
                            <div className="stat-label">Schüler</div>
                        </div>
                    </div>
                </div>

                <h2 style={{ marginBottom: '1rem' }}>Meine Themen</h2>
                {dossiers.length === 0 ? (
                    <div className="card empty-state">
                        <div className="empty-state-icon">📚</div>
                        <p>Noch keine Themen erstellt.</p>
                        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => router.push('/teacher/studio')}>
                            Zum Studio →
                        </button>
                    </div>
                ) : (
                    <div className="grid-2">
                        {dossiers.map((d) => (
                            <div className="card" key={d.id} style={{ cursor: 'pointer' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                                    <span style={{ fontSize: '1.5rem' }}>{d.subjects?.icon || '📚'}</span>
                                    <div>
                                        <h3>{d.title}</h3>
                                        <span className="badge badge-blue">{d.subjects?.name}</span>
                                    </div>
                                </div>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{d.description || 'Keine Beschreibung'}</p>
                            </div>
                        ))}
                    </div>
                )}

                {classes.length > 0 && (
                    <>
                        <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Meine Klassen</h2>
                        <div className="grid-3">
                            {classes.map((c) => (
                                <div className="card" key={c.id}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span>{c.subjects?.icon || '📚'}</span>
                                        <h3>{c.name}</h3>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
