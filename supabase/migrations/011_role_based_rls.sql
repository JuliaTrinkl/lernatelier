-- ============================================================
-- Migration 011: Role-based RLS policies
-- Replaces blanket "authenticated = full access" with scoped policies.
-- Apply in Supabase SQL Editor.
-- ============================================================

-- ─── Drop old blanket policies ──────────────────────────────
DO $$ 
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN 
        SELECT policyname, tablename 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND policyname LIKE 'auth_full_%'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I', pol.policyname, pol.tablename);
    END LOOP;
END $$;

-- Also drop the old auth_read_all_profiles policy
DROP POLICY IF EXISTS "auth_read_all_profiles" ON profiles;

-- ─── Helper: get the role of the current authenticated user ─
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- ============================================================
-- PROFILES
-- ============================================================
-- Everyone authenticated can read profiles (needed for class lists, etc.)
CREATE POLICY "auth_read_profiles" ON profiles
  FOR SELECT USING (auth.role() = 'authenticated');

-- Users can update their own profile
CREATE POLICY "auth_update_own_profile" ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Users can insert their own profile (signup)
CREATE POLICY "auth_insert_own_profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================================
-- SUBJECTS (read-only for all, write for teachers)
-- ============================================================
CREATE POLICY "auth_read_subjects" ON subjects
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_subjects" ON subjects
  FOR ALL USING (public.current_user_role() = 'TEACHER');

-- ============================================================
-- CLASSES (teachers manage, others read)
-- ============================================================
CREATE POLICY "auth_read_classes" ON classes
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_classes" ON classes
  FOR INSERT WITH CHECK (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_update_own_classes" ON classes
  FOR UPDATE USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "teacher_delete_own_classes" ON classes
  FOR DELETE USING (teacher_id = auth.uid());

-- ============================================================
-- CLASS ENROLLMENTS (teachers manage, students read own)
-- ============================================================
CREATE POLICY "auth_read_enrollments" ON class_enrollments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_enrollments" ON class_enrollments
  FOR INSERT WITH CHECK (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_delete_enrollments" ON class_enrollments
  FOR DELETE USING (public.current_user_role() = 'TEACHER');

-- ============================================================
-- DOSSIERS (teachers manage, others read active)
-- ============================================================
CREATE POLICY "auth_read_dossiers" ON dossiers
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_dossiers" ON dossiers
  FOR INSERT WITH CHECK (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_update_dossiers" ON dossiers
  FOR UPDATE USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_delete_dossiers" ON dossiers
  FOR DELETE USING (public.current_user_role() = 'TEACHER');

-- ============================================================
-- CHAPTERS (teachers manage, others read)
-- ============================================================
CREATE POLICY "auth_read_chapters" ON chapters
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_chapters" ON chapters
  FOR INSERT WITH CHECK (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_update_chapters" ON chapters
  FOR UPDATE USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_delete_chapters" ON chapters
  FOR DELETE USING (public.current_user_role() = 'TEACHER');

-- ============================================================
-- EXERCISES (teachers manage, others read)
-- ============================================================
CREATE POLICY "auth_read_exercises" ON exercises
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_exercises" ON exercises
  FOR INSERT WITH CHECK (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_update_exercises" ON exercises
  FOR UPDATE USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_delete_exercises" ON exercises
  FOR DELETE USING (public.current_user_role() = 'TEACHER');

-- ============================================================
-- TESTS (teachers manage, others read)
-- ============================================================
CREATE POLICY "auth_read_tests" ON tests
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "teacher_manage_tests" ON tests
  FOR INSERT WITH CHECK (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_update_tests" ON tests
  FOR UPDATE USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "teacher_delete_tests" ON tests
  FOR DELETE USING (public.current_user_role() = 'TEACHER');

-- ============================================================
-- ASSIGNMENTS (teachers create, students read/update own)
-- ============================================================
CREATE POLICY "teacher_manage_assignments" ON assignments
  FOR ALL USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "student_read_own_assignments" ON assignments
  FOR SELECT USING (student_id = auth.uid());

CREATE POLICY "student_update_own_assignments" ON assignments
  FOR UPDATE USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

-- ============================================================
-- EXERCISE ATTEMPTS (students insert own, teachers read all)
-- ============================================================
CREATE POLICY "teacher_read_attempts" ON exercise_attempts
  FOR SELECT USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "student_insert_own_attempts" ON exercise_attempts
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "student_read_own_attempts" ON exercise_attempts
  FOR SELECT USING (student_id = auth.uid());

-- ============================================================
-- TEST RESULTS (teachers manage, students/parents read own)
-- ============================================================
CREATE POLICY "teacher_manage_results" ON test_results
  FOR ALL USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "student_read_own_results" ON test_results
  FOR SELECT USING (student_id = auth.uid());

CREATE POLICY "parent_read_child_results" ON test_results
  FOR SELECT USING (
    student_id IN (
      SELECT student_id FROM parents_children WHERE parent_id = auth.uid()
    )
  );

-- ============================================================
-- NOTES (teachers manage)
-- ============================================================
CREATE POLICY "teacher_manage_notes" ON notes
  FOR ALL USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "student_read_own_notes" ON notes
  FOR SELECT USING (target_student_id = auth.uid());

-- ============================================================
-- PARENTS_CHILDREN (parent reads own links, teachers manage)
-- ============================================================
CREATE POLICY "teacher_manage_parent_links" ON parents_children
  FOR ALL USING (public.current_user_role() = 'TEACHER');

CREATE POLICY "parent_read_own_links" ON parents_children
  FOR SELECT USING (parent_id = auth.uid());
