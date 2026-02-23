'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import styles from './page.module.css';

type LoginMode = 'select' | 'student' | 'teacher' | 'parent' | 'signup';

export default function LoginPage() {
  const [mode, setMode] = useState<LoginMode>('select');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { signInAsStudent, signInWithEmail, signUpWithEmail } = useAuth();

  const handleStudentLogin = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    const result = await signInAsStudent(name);
    if (result.error) {
      setError(result.error);
    } else {
      router.push('/student/dashboard');
    }
    setLoading(false);
  };

  const handleTeacherLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    setError('');
    const result = await signInWithEmail(email, password);
    if (result.error) {
      setError(result.error);
    } else {
      router.push('/teacher/dashboard');
    }
    setLoading(false);
  };

  const handleParentLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    setError('');
    const result = await signInWithEmail(email, password);
    if (result.error) {
      setError(result.error);
    } else {
      router.push('/parent/dashboard');
    }
    setLoading(false);
  };

  const handleSignup = async () => {
    if (!email || !password || !fullName) return;
    setLoading(true);
    setError('');
    const result = await signUpWithEmail(email, password, fullName, 'TEACHER');
    if (result.error) {
      setError(result.error);
    } else {
      router.push('/teacher/dashboard');
    }
    setLoading(false);
  };

  return (
    <div className={styles.container}>
      <div className={styles.hero}>
        <div className={styles.logoMark}>🎓</div>
        <h1 className={styles.title}>
          <span className={styles.titleGradient}>Lern</span>Atelier
        </h1>
        <p className={styles.subtitle}>Deine adaptive Lernplattform</p>
      </div>

      <div className={styles.loginCard}>
        {mode === 'select' && (
          <>
            <h2 className={styles.cardTitle}>Willkommen!</h2>
            <p className={styles.cardSubtitle}>Wähle deine Rolle, um fortzufahren.</p>
            <div className={styles.roleGrid}>
              <button className={styles.roleButton} onClick={() => setMode('student')}>
                <span className={styles.roleIcon}>📚</span>
                <span className={styles.roleLabel}>Schüler/in</span>
                <span className={styles.roleDesc}>Mit deinem Namen anmelden</span>
              </button>
              <button className={styles.roleButton} onClick={() => setMode('teacher')}>
                <span className={styles.roleIcon}>🎯</span>
                <span className={styles.roleLabel}>Lehrperson</span>
                <span className={styles.roleDesc}>Mit E-Mail anmelden</span>
              </button>
              <button className={styles.roleButton} onClick={() => setMode('parent')}>
                <span className={styles.roleIcon}>👨‍👩‍👧</span>
                <span className={styles.roleLabel}>Eltern</span>
                <span className={styles.roleDesc}>Portfolio einsehen</span>
              </button>
            </div>
          </>
        )}

        {mode === 'student' && (
          <>
            <button className={styles.backBtn} onClick={() => { setMode('select'); setError(''); }}>← Zurück</button>
            <h2 className={styles.cardTitle}>📚 Schüler-Login</h2>
            <p className={styles.cardSubtitle}>Gib deinen Namen ein, um dich anzumelden.</p>
            <div className={styles.form}>
              <input
                className="input"
                placeholder="Dein Name (z.B. Max Muster)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleStudentLogin()}
                autoFocus
              />
              {error && <p className={styles.error}>{error}</p>}
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleStudentLogin} disabled={loading}>
                {loading ? 'Wird gesucht...' : 'Anmelden'}
              </button>
            </div>
          </>
        )}

        {mode === 'teacher' && (
          <>
            <button className={styles.backBtn} onClick={() => { setMode('select'); setError(''); }}>← Zurück</button>
            <h2 className={styles.cardTitle}>🎯 Lehrperson-Login</h2>
            <div className={styles.form}>
              <input className="input" type="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
              <input className="input" type="password" placeholder="Passwort" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleTeacherLogin()} />
              {error && <p className={styles.error}>{error}</p>}
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleTeacherLogin} disabled={loading}>
                {loading ? 'Anmeldung...' : 'Anmelden'}
              </button>
              <button className={styles.linkBtn} onClick={() => { setMode('signup'); setError(''); }}>
                Noch kein Konto? Registrieren
              </button>
            </div>
          </>
        )}

        {mode === 'parent' && (
          <>
            <button className={styles.backBtn} onClick={() => { setMode('select'); setError(''); }}>← Zurück</button>
            <h2 className={styles.cardTitle}>👨‍👩‍👧 Eltern-Login</h2>
            <div className={styles.form}>
              <input className="input" type="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
              <input className="input" type="password" placeholder="Passwort" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleParentLogin()} />
              {error && <p className={styles.error}>{error}</p>}
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleParentLogin} disabled={loading}>
                {loading ? 'Anmeldung...' : 'Anmelden'}
              </button>
            </div>
          </>
        )}

        {mode === 'signup' && (
          <>
            <button className={styles.backBtn} onClick={() => { setMode('teacher'); setError(''); }}>← Zurück</button>
            <h2 className={styles.cardTitle}>Neues Konto erstellen</h2>
            <div className={styles.form}>
              <input className="input" placeholder="Vollständiger Name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoFocus />
              <input className="input" type="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input className="input" type="password" placeholder="Passwort (min. 6 Zeichen)" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSignup()} />
              {error && <p className={styles.error}>{error}</p>}
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleSignup} disabled={loading}>
                {loading ? 'Registrierung...' : 'Registrieren'}
              </button>
            </div>
          </>
        )}
      </div>

      <p className={styles.footer}>LernAtelier © 2026 · Adaptive Learning Platform</p>
    </div>
  );
}
