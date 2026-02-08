import { Elysia, t } from 'elysia';
import { supabase } from './lib/supabase';
import { generateQuizQuestions } from './lib/gemini';

// Helper to validate auth token (reused pattern from resources.ts)
const validateAuth = async (authHeader: string | undefined) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false, userId: null, error: 'No access token provided' };
  }

  const accessToken = authHeader.replace('Bearer ', '');
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data.user) {
    return { valid: false, userId: null, error: 'Invalid or expired session' };
  }

  return { valid: true, userId: data.user.id, error: null };
};

// Time limit based on question count (1.5 minutes per question)
const calculateTimeLimit = (questionCount: number): number => {
  return Math.ceil(questionCount * 1.5);
};

// Determine academic level based on difficulty and subject category
const determineAcademicLevel = (difficulty: string, category: string): 'beginner' | 'intermediate' | 'advanced' | 'expert' => {
  // Map difficulty to base academic level
  const baseLevel = {
    'easy': 'beginner',
    'medium': 'intermediate', 
    'hard': 'advanced'
  }[difficulty] as 'beginner' | 'intermediate' | 'advanced';

  // Adjust level based on subject complexity
  const complexSubjects = ['math', 'science'];
  const isComplexSubject = complexSubjects.includes(category);

  // For complex subjects, elevate the level for medium and hard difficulties
  if (isComplexSubject && difficulty === 'medium') {
    return 'advanced';
  }
  if (isComplexSubject && difficulty === 'hard') {
    return 'expert';
  }

  return baseLevel;
};

export const quizRoutes = new Elysia({ prefix: '/quizzes' })
  // POST /quizzes/generate - Generate quiz from resource
  .post(
    '/generate',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { resourceId, title, questionCount, difficulty } = body;

      // Validate question count
      if (![5, 10, 15, 20].includes(questionCount)) {
        set.status = 400;
        return { success: false, message: 'Question count must be 5, 10, 15, or 20' };
      }

      // Validate difficulty
      if (!['easy', 'medium', 'hard'].includes(difficulty)) {
        set.status = 400;
        return { success: false, message: 'Difficulty must be easy, medium, or hard' };
      }

      // Fetch resource and validate ownership
      const { data: resource, error: resourceError } = await supabase
        .from('resources')
        .select('*')
        .eq('id', resourceId)
        .eq('user_id', auth.userId)
        .single();

      if (resourceError || !resource) {
        set.status = 404;
        return { success: false, message: 'Resource not found or access denied' };
      }

      // Check if resource has images
      if (!resource.images || resource.images.length === 0) {
        set.status = 400;
        return { success: false, message: 'Resource has no images for quiz generation' };
      }

      // Prepare images for Gemini with enhanced context
      const resourceImages = resource.images.map((img: { url: string; mimeType?: string }) => ({
        url: img.url,
        mimeType: img.mimeType || 'image/jpeg',
      }));

      // Determine academic level based on difficulty and resource category
      const academicLevel = determineAcademicLevel(difficulty, resource.category);

      // Generate questions using Gemini with enhanced context
      const generationResult = await generateQuizQuestions({
        questionCount,
        difficulty: difficulty as 'easy' | 'medium' | 'hard',
        resourceImages,
        subject: resource.category,
        topic: resource.topic,
        level: academicLevel,
      });

      if (!generationResult.success || !generationResult.questions) {
        set.status = 500;
        return { 
          success: false, 
          message: generationResult.error || 'Failed to generate quiz questions' 
        };
      }

      // Add IDs to questions
      const questionsWithIds = generationResult.questions.map((q, index) => ({
        id: index,
        ...q,
      }));

      // Store quiz in tests table
      const { data: quiz, error: insertError } = await supabase
        .from('tests')
        .insert({
          resource_id: resourceId,
          title: title.trim(),
          description: `Quiz generated from ${resource.title}`,
          difficulty,
          total_questions: questionCount,
          time_limit_minutes: calculateTimeLimit(questionCount),
          questions: questionsWithIds,
          is_public: false,
          tags: [resource.category, resource.topic],
        })
        .select()
        .single();

      if (insertError) {
        console.error('Failed to save quiz:', insertError);
        set.status = 500;
        return { success: false, message: 'Failed to save generated quiz' };
      }

      return { success: true, quiz };
    },
    {
      body: t.Object({
        resourceId: t.String(),
        title: t.String(),
        questionCount: t.Number(),
        difficulty: t.String(),
      }),
    }
  )

  // GET /quizzes - List user's quizzes
  .get(
    '/',
    async ({ headers, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      // Fetch quizzes via resource ownership with resource details
      const { data: quizzes, error } = await supabase
        .from('tests')
        .select(`
          *,
          resources!inner (
            id,
            title,
            category,
            topic,
            user_id
          )
        `)
        .eq('resources.user_id', auth.userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to fetch quizzes:', error);
        set.status = 500;
        return { success: false, message: 'Failed to fetch quizzes' };
      }

      // Transform response to include resource info at top level
      const transformedQuizzes = (quizzes || []).map((quiz) => ({
        ...quiz,
        resource_title: quiz.resources?.title,
        resource_category: quiz.resources?.category,
        resource_topic: quiz.resources?.topic,
      }));

      return { success: true, quizzes: transformedQuizzes };
    }
  )

  // GET /quizzes/:id - Get single quiz by ID
  .get(
    '/:id',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      // Fetch quiz with resource ownership validation
      const { data: quiz, error } = await supabase
        .from('tests')
        .select(`
          *,
          resources!inner (
            id,
            title,
            category,
            topic,
            user_id
          )
        `)
        .eq('id', params.id)
        .eq('resources.user_id', auth.userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          set.status = 404;
          return { success: false, message: 'Quiz not found' };
        }
        set.status = 500;
        return { success: false, message: 'Failed to fetch quiz' };
      }

      return { 
        success: true, 
        quiz: {
          ...quiz,
          resource_title: quiz.resources?.title,
          resource_category: quiz.resources?.category,
          resource_topic: quiz.resources?.topic,
        }
      };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  )

  // POST /quizzes/:id/start - Start a quiz session
  .post(
    '/:id/start',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      // Fetch quiz with ownership validation
      const { data: quiz, error } = await supabase
        .from('tests')
        .select(`
          *,
          resources!inner (
            user_id
          )
        `)
        .eq('id', params.id)
        .eq('resources.user_id', auth.userId)
        .single();

      if (error || !quiz) {
        set.status = 404;
        return { success: false, message: 'Quiz not found' };
      }

      // Get questions from pool
      const questionPool = quiz.questions || [];
      const requestedCount = quiz.total_questions;

      // Randomly select questions from pool
      const shuffledPool = [...questionPool].sort(() => Math.random() - 0.5);
      const selectedQuestions = shuffledPool.slice(0, requestedCount);

      // Randomize order of selected questions
      const randomizedQuestions = selectedQuestions.sort(() => Math.random() - 0.5);

      // Generate session ID
      const sessionId = crypto.randomUUID();

      return {
        success: true,
        session: {
          sessionId,
          quizId: quiz.id,
          questions: randomizedQuestions,
          timeLimit: quiz.time_limit_minutes,
          startedAt: new Date().toISOString(),
        },
      };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  )

  // POST /quizzes/:id/submit - Submit quiz answers
  .post(
    '/:id/submit',
    async ({ headers, params, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { sessionId, answers, timeTaken } = body;

      // Fetch quiz with ownership validation
      const { data: quiz, error } = await supabase
        .from('tests')
        .select(`
          *,
          resources!inner (
            user_id
          )
        `)
        .eq('id', params.id)
        .eq('resources.user_id', auth.userId)
        .single();

      if (error || !quiz) {
        set.status = 404;
        return { success: false, message: 'Quiz not found' };
      }

      // Calculate score
      const questionMap = new Map(
        (quiz.questions || []).map((q: { id: number; correctAnswer: number }) => [q.id, q.correctAnswer])
      );

      let correctCount = 0;
      const processedAnswers = answers.map((answer: { questionId: number; selectedAnswer: number | null }) => {
        const correctAnswer = questionMap.get(answer.questionId);
        const isCorrect = answer.selectedAnswer === correctAnswer;
        if (isCorrect) correctCount++;
        
        return {
          question_id: answer.questionId,
          selected_answer: answer.selectedAnswer,
          is_correct: isCorrect,
          time_spent_seconds: 0, // Not tracked per question
        };
      });

      const totalQuestions = answers.length;
      const score = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;

      // Save result to test_results table
      const { data: result, error: insertError } = await supabase
        .from('test_results')
        .insert({
          user_id: auth.userId,
          test_id: params.id,
          score: Math.round(score * 100) / 100,
          correct_answers: correctCount,
          total_questions: totalQuestions,
          time_taken_seconds: timeTaken,
          answers: processedAnswers,
          started_at: new Date(Date.now() - timeTaken * 1000).toISOString(),
          completed_at: new Date().toISOString(),
          status: 'completed',
        })
        .select()
        .single();

      if (insertError) {
        console.error('Failed to save quiz result:', insertError);
        set.status = 500;
        return { success: false, message: 'Failed to save quiz result' };
      }

      return {
        success: true,
        result: {
          ...result,
          questions: quiz.questions, // Include questions for solutions view
        },
      };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        sessionId: t.String(),
        answers: t.Array(
          t.Object({
            questionId: t.Number(),
            selectedAnswer: t.Union([t.Number(), t.Null()]),
          })
        ),
        timeTaken: t.Number(),
      }),
    }
  )

  // DELETE /quizzes/:id - Delete a quiz
  .delete(
    '/:id',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      // Verify ownership before deletion
      const { data: quiz, error: fetchError } = await supabase
        .from('tests')
        .select(`
          id,
          resources!inner (
            user_id
          )
        `)
        .eq('id', params.id)
        .eq('resources.user_id', auth.userId)
        .single();

      if (fetchError || !quiz) {
        set.status = 404;
        return { success: false, message: 'Quiz not found' };
      }

      // Delete the quiz
      const { error: deleteError } = await supabase
        .from('tests')
        .delete()
        .eq('id', params.id);

      if (deleteError) {
        console.error('Failed to delete quiz:', deleteError);
        set.status = 500;
        return { success: false, message: 'Failed to delete quiz' };
      }

      return { success: true, message: 'Quiz deleted successfully' };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  );
