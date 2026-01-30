import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { passwordResetService } from "../../services/passwordResetService";
import { SecurityAnswerValidator, ValidationDebouncer } from "../../utils/validation";
import { AccessibilityHelper, ScreenReaderAnnouncer } from "../../utils/accessibility";
import { FormStateManager, ErrorStateManager } from "../../utils/uiState";

interface SecurityQuestionStepProps {
  question: string;
  questionType: string;
  sessionId: string;
  loading: boolean;
  error: string;
  onSubmit: (resetToken: string) => void;
  onError: (error: string) => void;
  onLoadingChange: (loading: boolean) => void;
  onBackToLogin: () => void;
}

export const SecurityQuestionStep = ({
  question,
  questionType,
  sessionId,
  loading,
  error,
  onSubmit,
  onError,
  onLoadingChange,
  onBackToLogin,
}: SecurityQuestionStepProps) => {
  const [answer, setAnswer] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [formState] = useState(() => new FormStateManager());

  // Initialize screen reader announcer
  useEffect(() => {
    ScreenReaderAnnouncer.announceStepChange("Answer security question", 2, 4);
  }, []);

  // Announce errors to screen readers
  useEffect(() => {
    if (error) {
      ScreenReaderAnnouncer.announceValidationError("Security question step", error);
    }
  }, [error]);

  useEffect(() => {
    if (answerError) {
      ScreenReaderAnnouncer.announceValidationError("Security answer", answerError);
    }
  }, [answerError]);

  const validateAnswerRealTime = (answerValue: string) => {
    if (!answerValue.trim()) {
      setAnswerError("");
      return;
    }

    setIsValidating(true);
    
    ValidationDebouncer.debounce('answer-validation', () => {
      const validation = SecurityAnswerValidator.validate(answerValue, questionType);
      setAnswerError(validation.isValid ? "" : validation.error || "");
      setIsValidating(false);
    }, 300);
  };

  const handleAnswerChange = (value: string) => {
    const sanitizedValue = SecurityAnswerValidator.sanitize(value);
    setAnswer(sanitizedValue);
    
    // Clear previous errors
    if (answerError) {
      setAnswerError("");
    }
    
    // Real-time validation
    validateAnswerRealTime(sanitizedValue);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Final validation
    const validation = SecurityAnswerValidator.validate(answer, questionType);
    if (!validation.isValid) {
      setAnswerError(validation.error || "Invalid answer");
      ScreenReaderAnnouncer.announceValidationError("Security answer", validation.error || "Invalid answer");
      return;
    }

    onLoadingChange(true);
    onError("");
    formState.setLoading('validate');

    try {
      const result = await passwordResetService.validateAnswer({ 
        sessionId,
        answer: answer.trim()
      });

      if (result.success && result.resetToken) {
        ScreenReaderAnnouncer.announceSuccess("Security question answered correctly. Moving to password reset.");
        onSubmit(result.resetToken);
      } else {
        const errorMessage = result.message || "Incorrect answer. Please try again.";
        const errorType = ErrorStateManager.getErrorType(result);
        formState.setError(errorMessage, errorType);
        onError(errorMessage);
      }
    } catch (err) {
      const errorMessage = "Network error. Please check your connection and try again.";
      formState.setError(errorMessage, 'network');
      onError(errorMessage);
    } finally {
      onLoadingChange(false);
      formState.clearLoading();
    }
  };

  // Generate ARIA attributes
  const answerAriaAttributes = AccessibilityHelper.getFieldAriaAttributes(
    'security-answer',
    !!answerError,
    true,
    getAnswerHint(questionType)
  );

  const errorAriaAttributes = answerError 
    ? AccessibilityHelper.getErrorAriaAttributes('security-answer')
    : {};

  const loadingAriaAttributes = AccessibilityHelper.getLoadingAriaAttributes(
    loading,
    "Verifying your security answer"
  );

  function getAnswerHint(questionType: string): string {
    switch (questionType) {
      case 'age':
        return "Enter your age as a number";
      case 'quizCount':
        return "Enter the number of quizzes you have completed";
      case 'lastQuiz':
        return "Enter the exact name of your last completed quiz";
      default:
        return "Enter your answer exactly as you remember it";
    }
  }

  function getInputType(questionType: string): string {
    return (questionType === 'age' || questionType === 'quizCount') ? 'number' : 'text';
  }

  return (
    <div 
      className="space-y-6"
      {...AccessibilityHelper.getStepAriaAttributes(2, 4, "Answer security question")}
    >
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2" style={{ color: '#171717' }}>
          Security Question
        </h3>
        <p className="text-sm" style={{ color: '#737373' }}>
          Please answer the following question to verify your identity.
        </p>
      </div>

      <div 
        className="p-4 rounded-lg" 
        style={{ backgroundColor: '#faf5ff' }}
        role="region"
        aria-label="Security question"
      >
        <p className="text-base font-medium text-center" style={{ color: '#581c87' }}>
          {question}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Display API error messages */}
        {error && (
          <div 
            className="p-3 rounded-md bg-red-50 border border-red-200"
            role="alert"
            aria-live="polite"
          >
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="space-y-2">
          <Label 
            htmlFor="security-answer" 
            className="font-medium" 
            style={{ color: '#171717' }}
          >
            Your Answer *
          </Label>
          <div className="relative">
            <Input
              id="security-answer"
              type={getInputType(questionType)}
              placeholder="Enter your answer"
              value={answer}
              onChange={(e) => handleAnswerChange(e.target.value)}
              className="h-12"
              style={{ 
                backgroundColor: '#ffffff', 
                borderColor: answerError ? '#ef4444' : '#e5e5e5' 
              }}
              disabled={loading}
              autoComplete="off"
              {...answerAriaAttributes}
            />
            {isValidating && (
              <div 
                className="absolute right-3 top-1/2 -translate-y-1/2"
                aria-label="Validating answer"
              >
                <div className="animate-spin h-4 w-4 border-2 border-purple-600 border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>
          
          {answerError && (
            <p 
              className="text-sm text-red-600"
              {...errorAriaAttributes}
            >
              {answerError}
            </p>
          )}
          
          <p 
            className="text-xs" 
            style={{ color: '#737373' }}
            id="security-answer-description"
          >
            {getAnswerHint(questionType)}. Answers are case-insensitive for text questions.
          </p>
        </div>

        <div className="flex flex-col space-y-3">
          <Button
            type="submit"
            className="w-full h-12 text-base font-semibold"
            style={{ backgroundColor: '#581c87', color: '#fafafa' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b21a8'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#581c87'}
            disabled={loading || !!answerError || isValidating}
            {...AccessibilityHelper.getButtonAriaAttributes(
              loading, 
              "Verifying your security answer", 
              "Verify answer and continue"
            )}
            {...loadingAriaAttributes}
          >
            {loading ? "Verifying..." : "Verify Answer"}
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 text-base font-medium"
            style={{ borderColor: '#e5e5e5', color: '#737373' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#faf5ff';
              e.currentTarget.style.borderColor = '#581c87';
              e.currentTarget.style.color = '#581c87';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.borderColor = '#e5e5e5';
              e.currentTarget.style.color = '#737373';
            }}
            onClick={onBackToLogin}
            disabled={loading}
            aria-label="Return to login page"
          >
            Back to Login
          </Button>
        </div>
      </form>
    </div>
  );
};