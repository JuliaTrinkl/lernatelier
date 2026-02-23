import { supabase } from './supabase';

// ─── Dossiers (Topics) ───────────────────────────────────────────────
export const DataService = {
    // ─── Subjects ───
    async getSubjects() {
        const { data, error } = await supabase.from('subjects').select('*').order('name');
        if (error) throw error;
        return data;
    },

    async createSubject(name: string, icon: string) {
        const { data, error } = await supabase.from('subjects').insert({ name, icon }).select().single();
        if (error) throw error;
        return data;
    },

    // ─── Dossiers ───
    async getDossiers(subjectId?: string) {
        let query = supabase.from('dossiers').select('*, subjects(name, icon)').order('title');
        if (subjectId) query = query.eq('subject_id', subjectId);
        const { data, error } = await query;
        if (error) throw error;
        return data;
    },

    async getDossierById(id: string) {
        const { data, error } = await supabase
            .from('dossiers')
            .select('*, subjects(name, icon), chapters(*, exercises(*))')
            .eq('id', id)
            .single();
        if (error) throw error;
        return data;
    },

    async createDossier(subjectId: string, title: string, description: string, level: number = 1) {
        const { data, error } = await supabase
            .from('dossiers')
            .insert({ subject_id: subjectId, title, description, level, is_active: true })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    // ─── Chapters ───
    async getChapters(dossierId: string) {
        const { data, error } = await supabase
            .from('chapters')
            .select('*, exercises(*)')
            .eq('dossier_id', dossierId)
            .order('order_index');
        if (error) throw error;
        return data;
    },

    async createChapter(dossierId: string, title: string, orderIndex: number, contentMarkdown: string = '') {
        const { data, error } = await supabase
            .from('chapters')
            .insert({ dossier_id: dossierId, title, order_index: orderIndex, content_markdown: contentMarkdown })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    // ─── Exercises ───
    async getExerciseById(id: string) {
        const { data, error } = await supabase.from('exercises').select('*, chapters(title, dossier_id)').eq('id', id).single();
        if (error) throw error;
        return data;
    },

    async getExercisesForDossier(dossierId: string) {
        const { data, error } = await supabase
            .from('exercises')
            .select('*, chapters!inner(dossier_id, title, order_index)')
            .eq('chapters.dossier_id', dossierId)
            .order('difficulty');
        if (error) throw error;
        return data;
    },

    async createExercise(
        chapterId: string,
        difficulty: number,
        questionsJson: Array<{ prompt: string; options: string[]; correct: string; explanation: string }>
    ) {
        const { data, error } = await supabase
            .from('exercises')
            .insert({ chapter_id: chapterId, difficulty, questions_json: questionsJson })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    // ─── Assignments ───
    async getAssignmentsForStudent(studentId: string) {
        const { data, error } = await supabase
            .from('assignments')
            .select('*, dossiers(*, subjects(name, icon))')
            .eq('student_id', studentId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    async getAssignmentsForDossier(dossierId: string) {
        const { data, error } = await supabase
            .from('assignments')
            .select('*, profiles!assignments_student_id_fkey(full_name)')
            .eq('dossier_id', dossierId);
        if (error) throw error;
        return data;
    },

    async createAssignment(studentId: string, dossierId: string, dueDate?: string) {
        const { data, error } = await supabase
            .from('assignments')
            .insert({
                student_id: studentId,
                dossier_id: dossierId,
                status: 'ASSIGNED',
                due_date: dueDate || null,
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async updateAssignmentStatus(id: string, status: string) {
        const { error } = await supabase.from('assignments').update({ status }).eq('id', id);
        if (error) throw error;
    },

    // ─── Exercise Attempts ───
    async recordExerciseAttempt(studentId: string, exerciseId: string, scoreRaw: number, scoreMax: number, feedbackJson?: unknown) {
        const { data, error } = await supabase
            .from('exercise_attempts')
            .insert({
                student_id: studentId,
                exercise_id: exerciseId,
                score_raw: scoreRaw,
                score_max: scoreMax,
                feedback_json: feedbackJson || null,
                completed_at: new Date().toISOString(),
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async getExerciseAttemptsForStudent(studentId: string) {
        const { data, error } = await supabase
            .from('exercise_attempts')
            .select('*, exercises(*, chapters(title, dossier_id))')
            .eq('student_id', studentId)
            .order('completed_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    // ─── Test Results ───
    async getTestResultsForStudent(studentId: string) {
        const { data, error } = await supabase
            .from('test_results')
            .select('*, tests(title, type)')
            .eq('student_id', studentId)
            .order('completed_at', { ascending: false });
        if (error) throw error;
        return data;
    },

    // ─── Classes ───
    async getClassesForTeacher(teacherId: string) {
        const { data, error } = await supabase
            .from('classes')
            .select('*, subjects(name, icon)')
            .eq('teacher_id', teacherId)
            .eq('is_active', true);
        if (error) throw error;
        return data;
    },

    async createClass(name: string, teacherId: string, subjectId: string) {
        const { data, error } = await supabase
            .from('classes')
            .insert({ name, teacher_id: teacherId, subject_id: subjectId })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async getStudentsInClass(classId: string) {
        const { data, error } = await supabase
            .from('class_enrollments')
            .select('*, profiles!class_enrollments_student_id_fkey(id, full_name, avatar_url)')
            .eq('class_id', classId);
        if (error) throw error;
        return data;
    },

    async enrollStudentInClass(classId: string, studentId: string) {
        const { error } = await supabase.from('class_enrollments').insert({ class_id: classId, student_id: studentId });
        if (error) throw error;
    },

    // ─── Profiles ───
    async getAllStudents() {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'STUDENT')
            .order('full_name');
        if (error) throw error;
        return data;
    },

    async getStudentProfile(studentId: string) {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', studentId).single();
        if (error) throw error;
        return data;
    },

    async createStudentProfile(fullName: string) {
        const { data, error } = await supabase
            .from('profiles')
            .insert({ full_name: fullName, role: 'STUDENT' })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    // ─── Parent ───
    async getChildForParent(parentId: string) {
        const { data, error } = await supabase
            .from('parents_children')
            .select('*, profiles!parents_children_student_id_fkey(id, full_name, avatar_url)')
            .eq('parent_id', parentId)
            .single();
        if (error) throw error;
        return data;
    },
};
