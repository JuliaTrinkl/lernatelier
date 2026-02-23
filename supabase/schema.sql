-- ============================================================
-- LernAtelier – Full Database Schema
-- Apply this in your Supabase SQL Editor.
-- ============================================================

-- ─── 1. Extensions ──────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── 2. Profiles ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('STUDENT','TEACHER','PARENT','ADMIN')),
  avatar_url TEXT,
  sek_start_year INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 3. Subjects ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subjects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  icon TEXT DEFAULT '📚',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 4. Classes ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  teacher_id UUID REFERENCES profiles(id),
  subject_id UUID REFERENCES subjects(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 5. Class Enrollments ───────────────────────────────────
CREATE TABLE IF NOT EXISTS class_enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_id, student_id)
);

-- ─── 6. Dossiers (Topics / Units) ──────────────────────────
CREATE TABLE IF NOT EXISTS dossiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES subjects(id),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  level INT DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 7. Chapters (Sub-topics) ──────────────────────────────
CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dossier_id UUID REFERENCES dossiers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_index INT DEFAULT 0,
  content_markdown TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 8. Exercises ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
  difficulty INT DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
  questions_json JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 9. Tests ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dossier_id UUID REFERENCES dossiers(id),
  chapter_id UUID REFERENCES chapters(id),
  title TEXT NOT NULL,
  type TEXT DEFAULT 'PRACTICE' CHECK (type IN ('OFFICIAL','PRACTICE')),
  questions_json JSONB NOT NULL DEFAULT '[]',
  is_generated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 10. Assignments ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES profiles(id),
  dossier_id UUID REFERENCES dossiers(id),
  status TEXT DEFAULT 'ASSIGNED' CHECK (status IN ('ASSIGNED','IN_PROGRESS','COMPLETED')),
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 11. Exercise Attempts ──────────────────────────────────
CREATE TABLE IF NOT EXISTS exercise_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES profiles(id),
  exercise_id UUID REFERENCES exercises(id),
  score_raw INT NOT NULL,
  score_max INT NOT NULL,
  feedback_json JSONB,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 12. Test Results ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS test_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES profiles(id),
  test_id UUID REFERENCES tests(id),
  grade FLOAT CHECK (grade >= 1.0 AND grade <= 6.0),
  status TEXT DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED','INVALIDATED')),
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  teacher_notes TEXT
);

-- ─── 13. Notes ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  author_id UUID REFERENCES profiles(id),
  target_student_id UUID REFERENCES profiles(id),
  content TEXT NOT NULL,
  referencing_item_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 14. Parents-Children ───────────────────────────────────
CREATE TABLE IF NOT EXISTS parents_children (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID REFERENCES profiles(id),
  student_id UUID REFERENCES profiles(id),
  UNIQUE(parent_id, student_id)
);

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE parents_children ENABLE ROW LEVEL SECURITY;

-- ─── Authenticated users: full access ───────────────────────
CREATE POLICY "auth_full_profiles" ON profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "auth_read_all_profiles" ON profiles FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_subjects" ON subjects FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_classes" ON classes FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_enrollments" ON class_enrollments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_dossiers" ON dossiers FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_chapters" ON chapters FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_exercises" ON exercises FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_tests" ON tests FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_assignments" ON assignments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_attempts" ON exercise_attempts FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_results" ON test_results FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_notes" ON notes FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth_full_parents" ON parents_children FOR ALL USING (auth.role() = 'authenticated');

-- ─── Anon (student) policies ────────────────────────────────
-- Students don't use Supabase Auth, so they access via the anon role.
-- Tightened per migration 010.

-- Profiles: anon can only look up STUDENT profiles
CREATE POLICY "anon_read_student_profiles" ON profiles FOR SELECT TO anon USING (role = 'STUDENT');

-- Subjects: public content
CREATE POLICY "anon_read_subjects" ON subjects FOR SELECT TO anon USING (true);

-- Dossiers: only active ones
CREATE POLICY "anon_read_dossiers" ON dossiers FOR SELECT TO anon USING (is_active = true);

-- Chapters: public content
CREATE POLICY "anon_read_chapters" ON chapters FOR SELECT TO anon USING (true);

-- Exercises: public content
CREATE POLICY "anon_read_exercises" ON exercises FOR SELECT TO anon USING (true);

-- Assignments: must have a student_id
CREATE POLICY "anon_read_assignments" ON assignments FOR SELECT TO anon USING (student_id IS NOT NULL);
CREATE POLICY "anon_update_assignments" ON assignments FOR UPDATE TO anon
  USING (student_id IS NOT NULL) WITH CHECK (student_id IS NOT NULL);

-- Exercise attempts: must provide student_id
CREATE POLICY "anon_insert_attempts" ON exercise_attempts FOR INSERT TO anon
  WITH CHECK (student_id IS NOT NULL);
CREATE POLICY "anon_read_attempts" ON exercise_attempts FOR SELECT TO anon USING (true);

-- Test results: must have student_id
CREATE POLICY "anon_read_results" ON test_results FOR SELECT TO anon USING (student_id IS NOT NULL);

-- ============================================================
-- Seed: Default subjects
-- ============================================================
INSERT INTO subjects (name, icon) VALUES
  ('English', '🇬🇧'),
  ('Mathematik', '🔢'),
  ('Français', '🇫🇷'),
  ('Deutsch', '📝'),
  ('Natur & Technik', '🔬')
ON CONFLICT DO NOTHING;
