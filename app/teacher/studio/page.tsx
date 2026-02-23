'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { DataService } from '@/lib/data-service';

interface Subject { id: string; name: string; icon: string }
interface Dossier {
    id: string; title: string; description: string; level: number;
    subject_id: string;
    subjects: { name: string; icon: string } | null;
    chapters: Array<{ id: string; title: string; order_index: number; exercises: Array<{ id: string }> }>;
}

export default function TeacherStudio() {
    const { user, signOut, loading: authLoading } = useAuth();
    const router = useRouter();
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [dossiers, setDossiers] = useState<Dossier[]>([]);
    const [selectedDossier, setSelectedDossier] = useState<Dossier | null>(null);
    const [showNewTopic, setShowNewTopic] = useState(false);
    const [showNewChapter, setShowNewChapter] = useState(false);
    const [showAiModal, setShowAiModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [loading, setLoading] = useState(true);

    // New topic form
    const [newTitle, setNewTitle] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newSubjectId, setNewSubjectId] = useState('');

    // New chapter form
    const [chapterTitle, setChapterTitle] = useState('');

    // AI modal
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiResult, setAiResult] = useState('');
    const [aiLoading, setAiLoading] = useState(false);

    // Assign modal
    const [students, setStudents] = useState<Array<{ id: string; full_name: string }>>([]);
    const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
    const [assignLoading, setAssignLoading] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        async function load() {
            try {
                const [s, d] = await Promise.all([DataService.getSubjects(), DataService.getDossiers()]);
                setSubjects(s || []);
                setDossiers(d || []);
                if (s?.length) setNewSubjectId(s[0].id);
            } catch (err) {
                console.error(err);
            }
            setLoading(false);
        }
        if (user) load();
    }, [user]);

    const createTopic = async () => {
        if (!newTitle.trim() || !newSubjectId) return;
        try {
            const d = await DataService.createDossier(newSubjectId, newTitle, newDesc);
            const full = await DataService.getDossierById(d.id);
            setDossiers((prev) => [...prev, full]);
            setSelectedDossier(full);
            setShowNewTopic(false);
            setNewTitle('');
            setNewDesc('');
        } catch (err) {
            console.error(err);
        }
    };

    const addChapter = async () => {
        if (!chapterTitle.trim() || !selectedDossier) return;
        try {
            const orderIndex = selectedDossier.chapters?.length || 0;
            await DataService.createChapter(selectedDossier.id, chapterTitle, orderIndex);
            const updated = await DataService.getDossierById(selectedDossier.id);
            setSelectedDossier(updated);
            setShowNewChapter(false);
            setChapterTitle('');
        } catch (err) {
            console.error(err);
        }
    };

    const generateAi = async () => {
        if (!aiPrompt.trim()) return;
        setAiLoading(true);
        try {
            const res = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: aiPrompt }) });
            const json = await res.json();
            setAiResult(json.content || json.error || 'No result');
        } catch {
            setAiResult('Fehler bei der Generierung.');
        }
        setAiLoading(false);
    };

    const openAssignModal = async () => {
        try {
            const s = await DataService.getAllStudents();
            setStudents(s || []);
        } catch (err) {
            console.error(err);
        }
        setShowAssignModal(true);
    };

    const toggleStudent = (id: string) => {
        setSelectedStudents((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);
    };

    const assignTopic = async () => {
        if (!selectedDossier || selectedStudents.length === 0) return;
        setAssignLoading(true);
        try {
            await Promise.all(selectedStudents.map((sid) => DataService.createAssignment(sid, selectedDossier.id)));
            setShowAssignModal(false);
            setSelectedStudents([]);
        } catch (err) {
            console.error(err);
        }
        setAssignLoading(false);
    };

    if (authLoading || loading) {
        return <div className="page-loading"><div className="spinner" /><p>Wird geladen...</p></div>;
    }

    return (
        <div className="page-container">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-logo"><span>🎓</span><span>LernAtelier</span></div>
                <nav className="sidebar-nav">
                    <button className="sidebar-link" onClick={() => router.push('/teacher/dashboard')}>📊 Dashboard</button>
                    <button className="sidebar-link active">🎨 Studio</button>
                </nav>
                <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <div className="avatar">{user?.fullName?.charAt(0) || 'T'}</div>
                        <div>
                            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.fullName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Lehrperson</div>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={() => { signOut(); router.push('/'); }}>Abmelden</button>
                </div>
            </aside>

            <main className="main-content">
                <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>🎨 Studio</h1>
                        <p>Themen, Kapitel und Übungen erstellen und verwalten.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary" onClick={() => setShowAiModal(true)}>✨ AI Generator</button>
                        <button className="btn btn-primary" onClick={() => setShowNewTopic(true)}>+ Neues Thema</button>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '1.5rem' }}>
                    {/* Topic list */}
                    <div style={{ width: '280px', flexShrink: 0 }}>
                        <h3 style={{ marginBottom: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Themen</h3>
                        {dossiers.length === 0 ? (
                            <div className="card empty-state" style={{ padding: '1.5rem' }}>
                                <p style={{ fontSize: '0.8125rem' }}>Noch keine Themen.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {dossiers.map((d) => (
                                    <button
                                        key={d.id}
                                        className="card"
                                        onClick={() => setSelectedDossier(d)}
                                        style={{
                                            cursor: 'pointer',
                                            textAlign: 'left',
                                            border: selectedDossier?.id === d.id ? '1px solid var(--accent-blue)' : undefined,
                                            padding: '1rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <span>{d.subjects?.icon || '📚'}</span>
                                            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{d.title}</span>
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                            {d.chapters?.length || 0} Kapitel
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Topic detail */}
                    <div style={{ flex: 1 }}>
                        {selectedDossier ? (
                            <>
                                <div className="card" style={{ marginBottom: '1.25rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <h2>{selectedDossier.subjects?.icon} {selectedDossier.title}</h2>
                                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                                                {selectedDossier.description || 'Keine Beschreibung'}
                                            </p>
                                        </div>
                                        <button className="btn btn-success" onClick={openAssignModal}>📤 Zuweisen</button>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                    <h3>Kapitel</h3>
                                    <button className="btn btn-secondary btn-sm" onClick={() => setShowNewChapter(true)}>+ Kapitel</button>
                                </div>

                                {(!selectedDossier.chapters || selectedDossier.chapters.length === 0) ? (
                                    <div className="card empty-state" style={{ padding: '2rem' }}>
                                        <div className="empty-state-icon">📖</div>
                                        <p>Noch keine Kapitel. Füge ein Kapitel hinzu, um Übungen zu erstellen.</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                        {selectedDossier.chapters.sort((a, b) => a.order_index - b.order_index).map((ch) => (
                                            <div className="card" key={ch.id}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <div>
                                                        <h3 style={{ fontSize: '1rem' }}>📖 {ch.title}</h3>
                                                        <span className="badge badge-blue" style={{ marginTop: '0.375rem' }}>
                                                            {ch.exercises?.length || 0} Übungen
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="card empty-state" style={{ padding: '4rem' }}>
                                <div className="empty-state-icon">👈</div>
                                <p>Wähle ein Thema aus der Liste, oder erstelle ein neues.</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* NEW TOPIC MODAL */}
            {showNewTopic && (
                <div className="modal-overlay" onClick={() => setShowNewTopic(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Neues Thema erstellen</h2>
                            <button className="btn btn-icon btn-secondary" onClick={() => setShowNewTopic(false)}>✕</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label className="label">Fach</label>
                                <select className="select" value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)}>
                                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="label">Titel</label>
                                <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="z.B. The Simple Past" autoFocus />
                            </div>
                            <div>
                                <label className="label">Beschreibung</label>
                                <input className="input" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Kurze Beschreibung des Themas" />
                            </div>
                            <button className="btn btn-primary" onClick={createTopic}>Thema erstellen</button>
                        </div>
                    </div>
                </div>
            )}

            {/* NEW CHAPTER MODAL */}
            {showNewChapter && (
                <div className="modal-overlay" onClick={() => setShowNewChapter(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Neues Kapitel</h2>
                            <button className="btn btn-icon btn-secondary" onClick={() => setShowNewChapter(false)}>✕</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label className="label">Titel</label>
                                <input className="input" value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} placeholder="z.B. Irregular Verbs" autoFocus />
                            </div>
                            <button className="btn btn-primary" onClick={addChapter}>Kapitel erstellen</button>
                        </div>
                    </div>
                </div>
            )}

            {/* AI GENERATOR MODAL */}
            {showAiModal && (
                <div className="modal-overlay" onClick={() => setShowAiModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>✨ AI Content Generator</h2>
                            <button className="btn btn-icon btn-secondary" onClick={() => setShowAiModal(false)}>✕</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label className="label">Prompt</label>
                                <textarea className="input" rows={3} value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="z.B. Erstelle 10 Multiple-Choice-Fragen zu Simple Past Irregular Verbs" style={{ resize: 'vertical' }} />
                            </div>
                            <button className="btn btn-primary" onClick={generateAi} disabled={aiLoading}>
                                {aiLoading ? 'Generiere...' : 'Generieren'}
                            </button>
                            {aiResult && (
                                <div style={{ background: 'var(--bg-glass)', padding: '1rem', borderRadius: 'var(--radius-md)', maxHeight: '300px', overflow: 'auto', fontSize: '0.8125rem', whiteSpace: 'pre-wrap' }}>
                                    {aiResult}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ASSIGN MODAL */}
            {showAssignModal && (
                <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>📤 Thema zuweisen</h2>
                            <button className="btn btn-icon btn-secondary" onClick={() => setShowAssignModal(false)}>✕</button>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                            Wähle Schüler, die &ldquo;{selectedDossier?.title}&rdquo; erhalten sollen.
                        </p>
                        {students.length === 0 ? (
                            <div className="empty-state" style={{ padding: '1.5rem' }}>
                                <p>Keine Schüler vorhanden.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto', marginBottom: '1rem' }}>
                                {students.map((s) => (
                                    <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.625rem 0.75rem', background: selectedStudents.includes(s.id) ? 'rgba(59,130,246,0.1)' : 'var(--bg-glass)', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: selectedStudents.includes(s.id) ? '1px solid var(--accent-blue)' : '1px solid transparent' }}>
                                        <input type="checkbox" checked={selectedStudents.includes(s.id)} onChange={() => toggleStudent(s.id)} />
                                        <div className="avatar" style={{ width: '2rem', height: '2rem', fontSize: '0.75rem' }}>{s.full_name.charAt(0)}</div>
                                        <span style={{ fontSize: '0.875rem' }}>{s.full_name}</span>
                                    </label>
                                ))}
                            </div>
                        )}
                        <button className="btn btn-primary" style={{ width: '100%' }} onClick={assignTopic} disabled={assignLoading || selectedStudents.length === 0}>
                            {assignLoading ? 'Wird zugewiesen...' : `${selectedStudents.length} Schüler zuweisen`}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
