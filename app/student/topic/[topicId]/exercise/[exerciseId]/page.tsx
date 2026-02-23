'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { DataService } from '@/lib/data-service';

interface Question {
    prompt: string;
    options: string[];
    correct: string;
    explanation: string;
}

export default function ExerciseRunner({ params }: { params: Promise<{ topicId: string; exerciseId: string }> }) {
    const resolvedParams = use(params);
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [showFeedback, setShowFeedback] = useState(false);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [exerciseTitle, setExerciseTitle] = useState('');

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        async function load() {
            try {
                const exercise = await DataService.getExerciseById(resolvedParams.exerciseId);
                if (exercise) {
                    setQuestions(exercise.questions_json as Question[]);
                    setExerciseTitle(exercise.chapters?.title || 'Übung');
                }
            } catch (err) {
                console.error(err);
                setError('Übung konnte nicht geladen werden.');
            }
            setLoading(false);
        }
        if (user) load();
    }, [user, resolvedParams.exerciseId]);

    const handleAnswer = (option: string) => {
        if (showFeedback) return;
        setSelectedAnswer(option);
        setShowFeedback(true);
        if (option === questions[currentIndex].correct) {
            setScore((s) => s + 1);
        }
    };

    const nextQuestion = async () => {
        if (currentIndex < questions.length - 1) {
            setCurrentIndex((i) => i + 1);
            setSelectedAnswer(null);
            setShowFeedback(false);
        } else {
            // Finished — save the attempt
            setFinished(true);
            if (user) {
                try {
                    await DataService.recordExerciseAttempt(
                        user.id,
                        resolvedParams.exerciseId,
                        score + (selectedAnswer === questions[currentIndex].correct ? 1 : 0),
                        questions.length
                    );
                } catch (err) {
                    console.error('Failed to save:', err);
                    setSaveError('Ergebnis konnte nicht gespeichert werden. Bitte versuche es erneut.');
                }
            }
        }
    };

    const finalScore = score + (finished && selectedAnswer === questions[questions.length - 1]?.correct ? 0 : 0);
    const percent = questions.length > 0 ? Math.round((finalScore / questions.length) * 100) : 0;
    const swissGrade = questions.length > 0 ? (1 + (percent / 100) * 5).toFixed(1) : '—';

    if (authLoading || loading) {
        return <div className="page-loading"><div className="spinner" /><p>Übung wird geladen...</p></div>;
    }

    if (error) {
        return (
            <div className="page-loading">
                <p style={{ color: 'var(--accent-rose)' }}>{error}</p>
                <button className="btn btn-secondary" onClick={() => router.back()}>Zurück</button>
            </div>
        );
    }

    if (questions.length === 0) {
        return (
            <div className="page-loading">
                <div className="empty-state-icon">📝</div>
                <p>Keine Fragen in dieser Übung.</p>
                <button className="btn btn-secondary" onClick={() => router.back()}>Zurück</button>
            </div>
        );
    }

    if (finished) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                <div className="card" style={{ maxWidth: '500px', width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{percent >= 80 ? '🎉' : percent >= 50 ? '👍' : '💪'}</div>
                    <h1 style={{ marginBottom: '0.5rem' }}>
                        {percent >= 80 ? 'Ausgezeichnet!' : percent >= 50 ? 'Gut gemacht!' : 'Weiter üben!'}
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                        Du hast {finalScore} von {questions.length} Fragen richtig beantwortet.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '2rem' }}>
                        <div>
                            <div className="stat-value" style={{ color: 'var(--accent-blue)' }}>{percent}%</div>
                            <div className="stat-label">Ergebnis</div>
                        </div>
                        <div>
                            <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>{swissGrade}</div>
                            <div className="stat-label">Note (Mock)</div>
                        </div>
                    </div>
                    <div className="progress-bar" style={{ marginBottom: '1.5rem' }}>
                        <div className="progress-bar-fill" style={{ width: `${percent}%`, background: percent >= 80 ? 'var(--gradient-success)' : percent >= 50 ? 'var(--gradient-primary)' : 'var(--gradient-warm)' }} />
                    </div>
                    {saveError && (
                        <p style={{ color: 'var(--accent-rose)', fontSize: '0.8125rem', marginBottom: '1rem', background: 'rgba(244,63,94,0.1)', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
                            {saveError}
                        </p>
                    )}
                    <button className="btn btn-primary btn-lg" onClick={() => router.push('/student/dashboard')}>
                        Zum Dashboard →
                    </button>
                </div>
            </div>
        );
    }

    const q = questions[currentIndex];

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Header */}
            <div style={{ padding: '1rem 2rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => router.back()}>← Zurück</button>
                    <span style={{ fontWeight: 600 }}>📖 {exerciseTitle}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        Frage {currentIndex + 1} / {questions.length}
                    </span>
                    <div className="progress-bar" style={{ width: '120px' }}>
                        <div className="progress-bar-fill" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
                    </div>
                </div>
            </div>

            {/* Question */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                <div style={{ maxWidth: '600px', width: '100%' }}>
                    <h2 style={{ marginBottom: '2rem', textAlign: 'center', fontSize: '1.375rem' }}>{q.prompt}</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {q.options.map((opt, i) => {
                            let borderColor = 'var(--border-color)';
                            let bg = 'var(--bg-glass)';
                            if (showFeedback) {
                                if (opt === q.correct) {
                                    borderColor = 'var(--accent-emerald)';
                                    bg = 'rgba(16,185,129,0.1)';
                                } else if (opt === selectedAnswer && opt !== q.correct) {
                                    borderColor = 'var(--accent-rose)';
                                    bg = 'rgba(244,63,94,0.1)';
                                }
                            } else if (opt === selectedAnswer) {
                                borderColor = 'var(--accent-blue)';
                                bg = 'rgba(59,130,246,0.1)';
                            }

                            return (
                                <button
                                    key={i}
                                    onClick={() => handleAnswer(opt)}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: '1rem',
                                        padding: '1rem 1.25rem', background: bg,
                                        border: `2px solid ${borderColor}`,
                                        borderRadius: 'var(--radius-md)', cursor: showFeedback ? 'default' : 'pointer',
                                        textAlign: 'left', color: 'var(--text-primary)',
                                        fontFamily: 'var(--font-sans)', fontSize: '0.9375rem',
                                        transition: 'all var(--transition-fast)',
                                    }}
                                >
                                    <span style={{ width: '2rem', height: '2rem', borderRadius: 'var(--radius-full)', background: 'var(--bg-glass)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '0.8125rem', flexShrink: 0 }}>
                                        {String.fromCharCode(65 + i)}
                                    </span>
                                    {opt}
                                </button>
                            );
                        })}
                    </div>

                    {showFeedback && (
                        <div style={{ marginTop: '1.5rem', animation: 'slideUp 0.3s ease' }}>
                            <div className="card" style={{ background: selectedAnswer === q.correct ? 'rgba(16,185,129,0.08)' : 'rgba(244,63,94,0.08)', border: `1px solid ${selectedAnswer === q.correct ? 'rgba(16,185,129,0.3)' : 'rgba(244,63,94,0.3)'}` }}>
                                <p style={{ fontWeight: 600, marginBottom: '0.25rem', color: selectedAnswer === q.correct ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                                    {selectedAnswer === q.correct ? '✅ Richtig!' : '❌ Leider falsch.'}
                                </p>
                                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{q.explanation}</p>
                            </div>
                            <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '1rem' }} onClick={nextQuestion}>
                                {currentIndex < questions.length - 1 ? 'Nächste Frage →' : 'Ergebnis anzeigen →'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
