'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { DataService } from '@/lib/data-service';

interface TestResult {
    id: string;
    grade: number;
    status: string;
    completed_at: string;
    tests: { title: string; type: string } | null;
}

interface Attempt {
    id: string;
    score_raw: number;
    score_max: number;
    completed_at: string;
    exercises: {
        chapters: { title: string; dossier_id: string } | null;
    } | null;
}

export default function ParentDashboard() {
    const { user, signOut, loading: authLoading } = useAuth();
    const router = useRouter();
    const [childName, setChildName] = useState('');
    const [testResults, setTestResults] = useState<TestResult[]>([]);
    const [attempts, setAttempts] = useState<Attempt[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    const load = useCallback(async () => {
        if (!user) return;
        try {
            const link = await DataService.getChildForParent(user.id);
            if (link?.profiles) {
                const child = link.profiles as { id: string; full_name: string };
                setChildName(child.full_name);
                const [tr, att] = await Promise.all([
                    DataService.getTestResultsForStudent(child.id),
                    DataService.getExerciseAttemptsForStudent(child.id),
                ]);
                setTestResults(tr || []);
                setAttempts(att || []);
            }
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    }, [user]);

    useEffect(() => { load(); }, [load]);

    const avgPercent = attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + (a.score_raw / a.score_max) * 100, 0) / attempts.length)
        : 0;

    const avgGrade = attempts.length > 0
        ? (1 + (avgPercent / 100) * 5).toFixed(1)
        : '—';

    if (authLoading || loading) {
        return <div className="page-loading"><div className="spinner" /><p>Wird geladen...</p></div>;
    }

    return (
        <div className="page-container">
            <aside className="sidebar">
                <div className="sidebar-logo"><span>🎓</span><span>LernAtelier</span></div>
                <nav className="sidebar-nav">
                    <button className="sidebar-link active">📊 Portfolio</button>
                </nav>
                <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <div className="avatar">{user?.fullName?.charAt(0) || 'E'}</div>
                        <div>
                            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.fullName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Elternteil</div>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={() => { signOut(); router.push('/'); }}>Abmelden</button>
                </div>
            </aside>

            <main className="main-content">
                <div className="page-header">
                    <h1>Portfolio von {childName || '...'}</h1>
                    <p>Lernfortschritt und Noten im Überblick.</p>
                </div>

                <div className="grid-3" style={{ marginBottom: '2rem' }}>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)', color: 'var(--accent-blue)' }}>📝</div>
                        <div>
                            <div className="stat-value">{attempts.length}</div>
                            <div className="stat-label">Übungen</div>
                        </div>
                    </div>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-emerald)' }}>📊</div>
                        <div>
                            <div className="stat-value">{avgPercent}%</div>
                            <div className="stat-label">Durchschnitt</div>
                        </div>
                    </div>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.15)', color: 'var(--accent-purple)' }}>⭐</div>
                        <div>
                            <div className="stat-value">{avgGrade}</div>
                            <div className="stat-label">Note</div>
                        </div>
                    </div>
                </div>

                {avgPercent > 0 && (
                    <div className="card" style={{ marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>Gesamtfortschritt</span>
                            <span style={{ fontSize: '0.875rem', color: 'var(--accent-blue)', fontWeight: 600 }}>{avgPercent}%</span>
                        </div>
                        <div className="progress-bar">
                            <div className="progress-bar-fill" style={{ width: `${avgPercent}%` }} />
                        </div>
                    </div>
                )}

                {testResults.length > 0 && (
                    <>
                        <h2 style={{ marginBottom: '1rem' }}>Testnoten</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
                            {testResults.map((tr) => (
                                <div className="card" key={tr.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <h3 style={{ fontSize: '1rem' }}>{tr.tests?.title || 'Test'}</h3>
                                        <span className={`badge ${tr.tests?.type === 'OFFICIAL' ? 'badge-blue' : 'badge-amber'}`}>
                                            {tr.tests?.type === 'OFFICIAL' ? 'Offiziell' : 'Übung'}
                                        </span>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div className="stat-value" style={{ fontSize: '1.5rem' }}>{tr.grade.toFixed(1)}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            {new Date(tr.completed_at).toLocaleDateString('de-CH')}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                <h2 style={{ marginBottom: '1rem' }}>Letzte Übungen</h2>
                {attempts.length === 0 ? (
                    <div className="card empty-state">
                        <div className="empty-state-icon">📊</div>
                        <p>Noch keine Übungen abgeschlossen.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {attempts.slice(0, 10).map((a) => {
                            const pct = Math.round((a.score_raw / a.score_max) * 100);
                            return (
                                <div className="card" key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <h3 style={{ fontSize: '0.9375rem' }}>{a.exercises?.chapters?.title || 'Übung'}</h3>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            {new Date(a.completed_at).toLocaleDateString('de-CH')}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <div className="progress-bar" style={{ width: '80px' }}>
                                            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                                        </div>
                                        <span style={{ fontWeight: 600, fontSize: '0.875rem', minWidth: '3rem', textAlign: 'right' }}>{a.score_raw}/{a.score_max}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
