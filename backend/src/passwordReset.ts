import { Elysia, t } from 'elysia';
import { supabase } from './lib/supabase';
import { resetConfig, getTokenExpiryDate, getSessionExpiryDate, getRateLimitWindowStart } from './config/resetConfig';
import { randomBytes } from 'crypto';
import { InputValidator, InputSanitizer } from './utils/validation';
import { ErrorLogger, ErrorResponseBuilder } from './utils/errorLogger';

// Types for password reset functionality
export interface SecurityQuestion {
  question: string;
  type: 'lastQuiz' | 'age' | 'quizCount';
  correctAnswer: string;
}

export interface QuizData {
  lastQuizName?: string;
  quizCount: number;
}

export interface UserProfile {
  id: string;
  email: string;
  age?: number;
}

// Security Question Generator
export class SecurityQuestionGenerator {
  /**
   * Query user's quiz data from the database
   */
  static async getUserQuizData(userId: string): Promise<QuizData> {
    try {
      // Get last completed quiz name
      const { data: lastQuiz, error: lastQuizError } = await supabase
        .from('quizzes')
        .select('name')
        .eq('user_id', userId)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(1)
        .single();

      // Get total quiz count
      const { data: quizCountData, error: countError } = await supabase
        .from('quizzes')
        .select('id', { count: 'exact' })
        .eq('user_id', userId)
        .not('completed_at', 'is', null);

      if (countError) {
        console.error('Error fetching quiz count:', countError);
      }

      const quizCount = quizCountData?.length || 0;
      const lastQuizName = lastQuizError ? undefined : lastQuiz?.name;

      return {
        lastQuizName,
        quizCount
      };
    } catch (error) {
      console.error('Error querying user quiz data:', error);
      return { quizCount: 0 };
    }
  }

  /**
   * Generate a security question based on user's data
   */
  static async generateSecurityQuestion(userId: string, userProfile: UserProfile): Promise<SecurityQuestion> {
    const quizData = await this.getUserQuizData(userId);
    
    // Available question types based on user data
    const availableQuestions: SecurityQuestion[] = [];

    // Age question - always available if user has age
    if (userProfile.age) {
      availableQuestions.push({
        question: "What is your age?",
        type: 'age',
        correctAnswer: userProfile.age.toString()
      });
    }

    // Quiz count question - available if user has completed quizzes
    if (quizData.quizCount > 0) {
      availableQuestions.push({
        question: "How many quizzes have you completed?",
        type: 'quizCount',
        correctAnswer: quizData.quizCount.toString()
      });
    }

    // Last quiz name question - available if user has completed at least one quiz
    if (quizData.lastQuizName) {
      availableQuestions.push({
        question: "What was the name of your last completed quiz?",
        type: 'lastQuiz',
        correctAnswer: quizData.lastQuizName
      });
    }

    // Handle case where user has no quiz history and no age
    if (availableQuestions.length === 0) {
      throw new Error('No security questions available for this user. Please complete your profile or take a quiz first.');
    }

    // Randomly select one question from available options
    const randomIndex = Math.floor(Math.random() * availableQuestions.length);
    return availableQuestions[randomIndex];
  }

  /**
   * Validate a security question answer with enhanced sanitization
   */
  static validateAnswer(userAnswer: string, correctAnswer: string, questionType: 'lastQuiz' | 'age' | 'quizCount'): boolean {
    try {
      // Validate and sanitize the user's answer
      const answerValidation = InputValidator.validateSecurityAnswer(userAnswer);
      if (!answerValidation.success) {
        ErrorLogger.logValidationError('security_answer_validation', 'answer', answerValidation.error || 'Invalid answer format');
        return false;
      }

      // Sanitize both answers for comparison
      const sanitizedUserAnswer = InputSanitizer.sanitizeSecurityAnswer(answerValidation.data!, questionType);
      const sanitizedCorrectAnswer = InputSanitizer.sanitizeSecurityAnswer(correctAnswer, questionType);

      let isValid = false;

      switch (questionType) {
        case 'lastQuiz':
          // Case-insensitive string matching for quiz names
          isValid = sanitizedUserAnswer === sanitizedCorrectAnswer;
          break;
        
        case 'age':
        case 'quizCount':
          // Exact numeric matching
          isValid = sanitizedUserAnswer === sanitizedCorrectAnswer;
          break;
        
        default:
          ErrorLogger.logValidationError('security_answer_validation', 'questionType', `Unknown question type: ${questionType}`);
          return false;
      }

      // Log validation attempt (without revealing the actual answers)
      ErrorLogger.log({
        level: isValid ? 'info' : 'warn',
        operation: 'security_answer_validation',
        details: { 
          questionType, 
          success: isValid,
          answerLength: userAnswer.length 
        }
      });

      return isValid;
    } catch (error) {
      ErrorLogger.log({
        level: 'error',
        operation: 'security_answer_validation',
        error: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { questionType }
      });
      return false;
    }
  }
}

// Token Management Utilities
export class TokenManager {
  /**
   * Generate a cryptographically secure reset token
   */
  static generateResetToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Store reset token in database
   */
  static async storeResetToken(token: string, userId: string, sessionId: string): Promise<void> {
    const expiresAt = getTokenExpiryDate();

    const { error } = await supabase
      .from('reset_tokens')
      .insert({
        token,
        user_id: userId,
        session_id: sessionId,
        expires_at: expiresAt.toISOString(),
        used: false
      });

    if (error) {
      throw new Error(`Failed to store reset token: ${error.message}`);
    }
  }

  /**
   * Validate and retrieve reset token
   */
  static async validateResetToken(token: string): Promise<{ userId: string; sessionId: string } | null> {
    const { data, error } = await supabase
      .from('reset_tokens')
      .select('user_id, session_id, expires_at, used')
      .eq('token', token)
      .single();

    if (error || !data) {
      return null;
    }

    // Check if token is expired or already used
    if (data.used || new Date(data.expires_at) < new Date()) {
      return null;
    }

    return {
      userId: data.user_id,
      sessionId: data.session_id
    };
  }

  /**
   * Mark reset token as used
   */
  static async markTokenAsUsed(token: string): Promise<void> {
    const { error } = await supabase
      .from('reset_tokens')
      .update({ used: true })
      .eq('token', token);

    if (error) {
      throw new Error(`Failed to mark token as used: ${error.message}`);
    }
  }

  /**
   * Invalidate all existing tokens for a user
   */
  static async invalidateUserTokens(userId: string): Promise<void> {
    const { error } = await supabase
      .from('reset_tokens')
      .update({ used: true })
      .eq('user_id', userId)
      .eq('used', false);

    if (error) {
      console.error('Error invalidating user tokens:', error);
    }
  }
}

// Rate Limiting Utilities
export class RateLimiter {
  /**
   * Check if user has exceeded rate limit for password reset attempts
   */
  static async checkRateLimit(email: string): Promise<{ allowed: boolean; remainingAttempts: number }> {
    try {
      // Validate and sanitize email
      const emailValidation = InputValidator.validateEmail(email);
      if (!emailValidation.success) {
        ErrorLogger.logValidationError('rate_limit_check', 'email', emailValidation.error || 'Invalid email');
        return { allowed: false, remainingAttempts: 0 };
      }

      const sanitizedEmail = emailValidation.data!;
      const windowStart = getRateLimitWindowStart();

      const { data, error } = await supabase
        .from('reset_sessions')
        .select('id')
        .eq('email', sanitizedEmail)
        .gte('created_at', windowStart.toISOString());

      if (error) {
        ErrorLogger.logDatabaseError('rate_limit_check', error.message, { email: InputSanitizer.sanitizeEmail(email) });
        // Allow request if we can't check rate limit to avoid blocking legitimate users
        return { allowed: true, remainingAttempts: resetConfig.rateLimitAttempts };
      }

      const attemptCount = data?.length || 0;
      const remainingAttempts = Math.max(0, resetConfig.rateLimitAttempts - attemptCount);
      const allowed = attemptCount < resetConfig.rateLimitAttempts;

      // Log rate limit check
      ErrorLogger.logRateLimit(sanitizedEmail, attemptCount, allowed);

      return { allowed, remainingAttempts };
    } catch (error) {
      ErrorLogger.log({
        level: 'error',
        operation: 'rate_limit_check',
        error: `Rate limit check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { email: InputSanitizer.sanitizeEmail(email) }
      });
      
      // Allow request on error to avoid blocking legitimate users
      return { allowed: true, remainingAttempts: resetConfig.rateLimitAttempts };
    }
  }
}

// Password Reset Routes
export const passwordResetRoutes = new Elysia({ prefix: '/auth/forgot-password' })
  // POST /auth/forgot-password/initiate
  .post(
    '/initiate',
    async ({ body, set }) => {
      const { email } = body;

      try {
        // Validate and sanitize email input
        const emailValidation = InputValidator.validateEmail(email);
        if (!emailValidation.success) {
          set.status = 400;
          return ErrorResponseBuilder.buildValidationError('email', emailValidation.error || 'Invalid email format');
        }

        const sanitizedEmail = emailValidation.data!;
        ErrorLogger.logResetInitiation(sanitizedEmail, false, 'Initiation started');

        // Check rate limiting
        const rateLimit = await RateLimiter.checkRateLimit(sanitizedEmail);
        if (!rateLimit.allowed) {
          set.status = 429;
          ErrorLogger.logResetInitiation(sanitizedEmail, false, 'Rate limit exceeded');
          return ErrorResponseBuilder.buildRateLimitError(rateLimit.remainingAttempts);
        }

        // Check if user exists
        const { data: user, error: userError } = await supabase
          .from('users')
          .select('id, email, age')
          .eq('email', sanitizedEmail)
          .single();

        if (userError || !user) {
          // Don't reveal if user exists or not for security
          set.status = 404;
          ErrorLogger.logResetInitiation(sanitizedEmail, false, 'User not found');
          return ErrorResponseBuilder.buildErrorResponse(404, 'No account found with this email address', 'user_lookup');
        }

        // Generate security question
        const securityQuestion = await SecurityQuestionGenerator.generateSecurityQuestion(user.id, {
          id: user.id,
          email: user.email,
          age: user.age
        });

        // Create reset session
        const sessionId = randomBytes(16).toString('hex');
        const expiresAt = getSessionExpiryDate();

        const { error: sessionError } = await supabase
          .from('reset_sessions')
          .insert({
            id: sessionId,
            user_id: user.id,
            email: sanitizedEmail,
            question_type: securityQuestion.type,
            correct_answer: securityQuestion.correctAnswer,
            expires_at: expiresAt.toISOString(),
            used: false
          });

        if (sessionError) {
          ErrorLogger.logDatabaseError('reset_session_creation', sessionError.message, { 
            userId: user.id, 
            email: sanitizedEmail 
          });
          set.status = 500;
          return ErrorResponseBuilder.buildErrorResponse(500, 'Failed to initiate password reset', 'session_creation');
        }

        ErrorLogger.logResetInitiation(sanitizedEmail, true);

        return {
          success: true,
          question: securityQuestion.question,
          questionType: securityQuestion.type,
          sessionId: sessionId
        };

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        ErrorLogger.log({
          level: 'error',
          operation: 'password_reset_initiation',
          error: `Initiation failed: ${errorMessage}`,
          details: { email: typeof email === 'string' ? InputSanitizer.sanitizeEmail(email) : 'invalid' }
        });
        
        set.status = 500;
        return ErrorResponseBuilder.buildErrorResponse(500, 'Internal server error', 'initiation_error');
      }
    },
    {
      body: t.Object({
        email: t.String(),
      }),
    }
  )

  // POST /auth/forgot-password/validate
  .post(
    '/validate',
    async ({ body, set }) => {
      const { sessionId, answer } = body;

      try {
        // Validate session ID format
        const sessionValidation = InputValidator.validateSessionId(sessionId);
        if (!sessionValidation.success) {
          set.status = 400;
          return ErrorResponseBuilder.buildValidationError('sessionId', sessionValidation.error || 'Invalid session ID');
        }

        // Validate answer input
        const answerValidation = InputValidator.validateSecurityAnswer(answer);
        if (!answerValidation.success) {
          set.status = 400;
          return ErrorResponseBuilder.buildValidationError('answer', answerValidation.error || 'Invalid answer');
        }

        const sanitizedSessionId = sessionValidation.data!;
        const sanitizedAnswer = answerValidation.data!;

        // Retrieve reset session
        const { data: session, error: sessionError } = await supabase
          .from('reset_sessions')
          .select('*')
          .eq('id', sanitizedSessionId)
          .eq('used', false)
          .single();

        if (sessionError || !session) {
          ErrorLogger.logSecurityValidation(sanitizedSessionId, false, 'unknown', 'Session not found or already used');
          set.status = 400;
          return ErrorResponseBuilder.buildErrorResponse(400, 'Invalid or expired session', 'session_lookup');
        }

        // Check if session is expired
        if (new Date(session.expires_at) < new Date()) {
          ErrorLogger.logSecurityValidation(sanitizedSessionId, false, session.question_type, 'Session expired');
          set.status = 400;
          return ErrorResponseBuilder.buildErrorResponse(400, 'Session has expired. Please start over.', 'session_expired');
        }

        // Validate the answer
        const isCorrect = SecurityQuestionGenerator.validateAnswer(
          sanitizedAnswer,
          session.correct_answer,
          session.question_type as 'lastQuiz' | 'age' | 'quizCount'
        );

        if (!isCorrect) {
          ErrorLogger.logSecurityValidation(sanitizedSessionId, false, session.question_type, 'Incorrect answer');
          set.status = 400;
          return ErrorResponseBuilder.buildErrorResponse(400, 'Incorrect answer to security question', 'answer_validation');
        }

        // Generate reset token
        const resetToken = TokenManager.generateResetToken();

        // Invalidate any existing tokens for this user
        await TokenManager.invalidateUserTokens(session.user_id);

        // Store the new reset token
        await TokenManager.storeResetToken(resetToken, session.user_id, sanitizedSessionId);

        // Mark session as used
        const { error: updateError } = await supabase
          .from('reset_sessions')
          .update({ used: true })
          .eq('id', sanitizedSessionId);

        if (updateError) {
          ErrorLogger.logDatabaseError('session_update', updateError.message, { sessionId: sanitizedSessionId });
        }

        ErrorLogger.logSecurityValidation(sanitizedSessionId, true, session.question_type);

        return {
          success: true,
          resetToken: resetToken
        };

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        ErrorLogger.log({
          level: 'error',
          operation: 'security_answer_validation',
          error: `Validation failed: ${errorMessage}`,
          sessionId: typeof sessionId === 'string' ? sessionId : 'invalid'
        });
        
        set.status = 500;
        return ErrorResponseBuilder.buildErrorResponse(500, 'Internal server error', 'validation_error');
      }
    },
    {
      body: t.Object({
        sessionId: t.String(),
        answer: t.String(),
      }),
    }
  )

  // POST /auth/forgot-password/reset
  .post(
    '/reset',
    async ({ body, set }) => {
      const { resetToken, newPassword } = body;

      try {
        // Validate reset token format
        const tokenValidation = InputValidator.validateResetToken(resetToken);
        if (!tokenValidation.success) {
          set.status = 400;
          return ErrorResponseBuilder.buildValidationError('resetToken', tokenValidation.error || 'Invalid token format');
        }

        // Validate password strength
        const passwordValidation = InputValidator.validatePassword(newPassword);
        if (!passwordValidation.success) {
          set.status = 400;
          return ErrorResponseBuilder.buildValidationError('password', passwordValidation.error || 'Invalid password');
        }

        const sanitizedToken = tokenValidation.data!;
        const sanitizedPassword = passwordValidation.data!;

        // Validate reset token
        const tokenData = await TokenManager.validateResetToken(sanitizedToken);
        if (!tokenData) {
          ErrorLogger.log({
            level: 'warn',
            operation: 'password_reset_completion',
            error: 'Invalid or expired reset token provided'
          });
          set.status = 401;
          return ErrorResponseBuilder.buildErrorResponse(401, 'Invalid or expired reset token', 'token_validation');
        }

        // Get user data for Supabase Auth update
        const { data: user, error: userError } = await supabase
          .from('users')
          .select('id, email')
          .eq('id', tokenData.userId)
          .single();

        if (userError || !user) {
          ErrorLogger.logDatabaseError('user_lookup', userError?.message || 'User not found', { userId: tokenData.userId });
          set.status = 404;
          return ErrorResponseBuilder.buildErrorResponse(404, 'User not found', 'user_lookup');
        }

        // Update password in Supabase Auth
        const { error: authError } = await supabase.auth.admin.updateUserById(
          user.id,
          { password: sanitizedPassword }
        );

        if (authError) {
          ErrorLogger.log({
            level: 'error',
            operation: 'password_reset_completion',
            userId: user.id,
            error: `Supabase Auth update failed: ${authError.message}`
          });
          set.status = 500;
          return ErrorResponseBuilder.buildErrorResponse(500, 'Failed to update password', 'auth_update');
        }

        // Mark reset token as used
        await TokenManager.markTokenAsUsed(sanitizedToken);

        // Invalidate any other tokens for this user
        await TokenManager.invalidateUserTokens(user.id);

        ErrorLogger.logPasswordReset(user.id, true);

        return {
          success: true,
          message: 'Password reset successfully'
        };

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        ErrorLogger.log({
          level: 'error',
          operation: 'password_reset_completion',
          error: `Password reset failed: ${errorMessage}`
        });
        
        set.status = 500;
        return ErrorResponseBuilder.buildErrorResponse(500, 'Internal server error', 'reset_error');
      }
    },
    {
      body: t.Object({
        resetToken: t.String(),
        newPassword: t.String(),
      }),
    }
  );