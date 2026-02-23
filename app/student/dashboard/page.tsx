'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { DataService } from '@/lib/data-service';

interface Assignment {
    id: string;
    status: string;
    due_date: string | null;
    dossier_id: string;
    dossiers: {
        id: string;
        title: string;
        description: string;
        subjects: { name: string; icon: string } | null;
    } | null;
}

interface Attempt {
    id: string;
    score_raw: number;
    score_max: number;
    completed_at: string;
}

export default function StudentDashboard() {
    const { user, signOut, loading: authLoading } = useAuth();
    const router = useRouter();
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [attempts, setAttempts] = useState<Attempt[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    const load = useCallback(async () => {
        if (!user) return;
        try {
            const [a, att] = await Promise.all([
                DataService.getAssignmentsForStudent(user.id),
                DataService.getExerciseAttemptsForStudent(user.id),
            ]);
            setAssignments(a || []);
            setAttempts(att || []);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    }, [user]);

    useEffect(() => { load(); }, [load]);

    const avgScore = attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + (a.score_raw / a.score_max) * 100, 0) / attempts.length)
        : 0;

    const swissGrade = attempts.length > 0
        ? (1 + (avgScore / 100) * 5).toFixed(1)
        : '—';

    const startExercise = async (assignment: Assignment) => {
        if (!assignment.dossiers) return;
        try {
            const exercises = await DataService.getExercisesForDossier(assignment.dossiers.id);
            if (exercises && exercises.length > 0) {
                router.push(`/student/topic/${assignment.dossiers.id}/exercise/${exercises[0].id}`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    if (authLoading || loading) {
        return <div className="page-loading"><div className="spinner" /><p>Wird geladen...</p></div>;
    }

    return (
        <div className="page-container">
            <aside className="sidebar">
                <div className="sidebar-logo"><span>🎓</span><span>LernAtelier</span></div>
                <nav className="sidebar-nav">
                    <button className="sidebar-link active">📊 Mein Dashboard</button>
                </nav>
                <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <div className="avatar">{user?.fullName?.charAt(0) || 'S'}</div>
                        <div>
                            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.fullName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Schüler/in</div>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={() => { signOut(); router.push('/'); }}>Abmelden</button>
                </div>
            </aside>

            <main className="main-content">
                <div className="page-header">
                    <h1>Hallo, {user?.fullName?.split(' ')[0]}! 👋</h1>
                    <p>Hier ist dein Lernüberblick.</p>
                </div>

                <div className="grid-3" style={{ marginBottom: '2rem' }}>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)', color: 'var(--accent-blue)' }}>📝</div>
                        <div>
                            <div className="stat-value">{assignments.length}</div>
                            <div className="stat-label">Aufgaben</div>
                        </div>
                    </div>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-emerald)' }}>✅</div>
                        <div>
                            <div className="stat-value">{attempts.length}</div>
                            <div className="stat-label">Übungen gelöst</div>
                        </div>
                    </div>
                    <div className="card stat-card">
                        <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.15)', color: 'var(--accent-purple)' }}>⭐</div>
                        <div>
                            <div className="stat-value">{swissGrade}</div>
                            <div className="stat-label">Durchschnittsnote</div>
                        </div>
                    </div>
                </div>

                {avgScore > 0 && (
                    <div className="card" style={{ marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>Gesamtfortschritt</span>
                            <span style={{ fontSize: '0.875rem', color: 'var(--accent-blue)', fontWeight: 600 }}>{avgScore}%</span>
                        </div>
                        <div className="progress-bar">
                            <div className="progress-bar-fill" style={{ width: `${avgScore}%` }} />
                        </div>
                    </div>
                )}

                <h2 style={{ marginBottom: '1rem' }}>Meine Aufgaben</h2>
                {assignments.length === 0 ? (
                    <div className="card empty-state">
                        <div className="empty-state-icon">📚</div>
                        <p>Noch keine Aufgaben zugewiesen.</p>
                        <p style={{ fontSize: '0.8125rem', marginTop: '0.5rem' }}>Deine Lehrperson wird dir bald Themen zuweisen.</p>
                    </div>
                ) : (
                    <div className="grid-2">
                        {assignments.map((a) => (
                            <div className="card" key={a.id}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                                    <span style={{ fontSize: '1.5rem' }}>{a.dossiers?.subjects?.icon || '📚'}</span>
                                    <div style={{ flex: 1 }}>
                                        <h3 style={{ fontSize: '1rem' }}>{a.dossiers?.title || 'Thema'}</h3>
                                        <span className={`badge ${a.status === 'COMPLETED' ? 'badge-green' : a.status === 'IN_PROGRESS' ? 'badge-amber' : 'badge-blue'}`}>
                                            {a.status === 'COMPLETED' ? 'Erledigt' : a.status === 'IN_PROGRESS' ? 'In Bearbeitung' : 'Neu'}
                                        </span>
                                    </div>
                                </div>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', marginBottom: '0.75rem' }}>
                                    {a.dossiers?.description || ''}
                                </p>
                                {a.due_date && (
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                                        Fällig: {new Date(a.due_date).toLocaleDateString('de-CH')}
                                    </p>
                                )}
                                {a.status !== 'COMPLETED' && (
                                    <button className="btn btn-primary btn-sm" onClick={() => startExercise(a)}>
                                        {a.status === 'IN_PROGRESS' ? 'Weiterarbeiten →' : 'Starten →'}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
