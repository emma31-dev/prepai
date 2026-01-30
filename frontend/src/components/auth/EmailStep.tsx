import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { passwordResetService } from "../../services/passwordResetService";
import { EmailValidator, ValidationDebouncer } from "../../utils/validation";
import { AccessibilityHelper, ScreenReaderAnnouncer } from "../../utils/accessibility";
import { FormStateManager, ErrorStateManager } from "../../utils/uiState";

interface EmailStepProps {
  email: string;
  loading: boolean;
  error: string;
  onEmailChange: (email: string) => void;
  onSubmit: (email: string, question: string, questionType: string, sessionId: string) => void;
  onError: (error: string) => void;
  onLoadingChange: (loading: boolean) => void;
  onBackToLogin: () => void;
}

export const EmailStep = ({
  email,
  loading,
  error,
  onEmailChange,
  onSubmit,
  onError,
  onLoadingChange,
  onBackToLogin,
}: EmailStepProps) => {
  const [localEmail, setLocalEmail] = useState(email);
  const [emailError, setEmailError] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [formState] = useState(() => new FormStateManager());

  // Initialize screen reader announcer
  useEffect(() => {
    ScreenReaderAnnouncer.initialize();
    ScreenReaderAnnouncer.announceStepChange("Enter email address", 1, 4);
  }, []);

  // Announce errors to screen readers
  useEffect(() => {
    if (error) {
      ScreenReaderAnnouncer.announceValidationError("Email step", error);
    }
  }, [error]);

  useEffect(() => {
    if (emailError) {
      ScreenReaderAnnouncer.announceValidationError("Email", emailError);
    }
  }, [emailError]);

  const validateEmailRealTime = (emailValue: string) => {
    if (!emailValue.trim()) {
      setEmailError("");
      return;
    }

    setIsValidating(true);
    
    ValidationDebouncer.debounce('email-validation', () => {
      const validation = EmailValidator.validate(emailValue);
      setEmailError(validation.isValid ? "" : validation.error || "");
      setIsValidating(false);
    }, 500);
  };

  const handleEmailChange = (value: string) => {
    const sanitizedValue = EmailValidator.sanitize(value);
    setLocalEmail(sanitizedValue);
    onEmailChange(sanitizedValue);
    
    // Clear previous errors
    if (emailError) {
      setEmailError("");
    }
    
    // Real-time validation
    validateEmailRealTime(sanitizedValue);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Final validation
    const validation = EmailValidator.validate(localEmail);
    if (!validation.isValid) {
      setEmailError(validation.error || "Invalid email");
      ScreenReaderAnnouncer.announceValidationError("Email", validation.error || "Invalid email");
      return;
    }

    onLoadingChange(true);
    onError("");
    formState.setLoading('initiate');

    try {
      const result = await passwordResetService.initiateReset({ email: localEmail });

      if (result.success && result.question && result.questionType && result.sessionId) {
        ScreenReaderAnnouncer.announceSuccess("Email verified. Moving to security question.");
        onSubmit(localEmail, result.question, result.questionType, result.sessionId);
      } else {
        const errorMessage = result.message || "Failed to initiate password reset. Please try again.";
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
  const emailAriaAttributes = AccessibilityHelper.getFieldAriaAttributes(
    'reset-email',
    !!emailError,
    true,
    "Enter the email address associated with your account"
  );

  const errorAriaAttributes = emailError 
    ? AccessibilityHelper.getErrorAriaAttributes('reset-email')
    : {};

  const loadingAriaAttributes = AccessibilityHelper.getLoadingAriaAttributes(
    loading,
    "Sending password reset request"
  );

  return (
    <div 
      className="space-y-6"
      {...AccessibilityHelper.getStepAriaAttributes(1, 4, "Enter email address")}
    >
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2" style={{ color: '#171717' }}>
          Enter your email address
        </h3>
        <p className="text-sm" style={{ color: '#737373' }}>
          We'll ask you a security question to verify your identity.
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
            htmlFor="reset-email" 
            className="font-medium" 
            style={{ color: '#171717' }}
          >
            Email Address *
          </Label>
          <div className="relative">
            <Input
              id="reset-email"
              type="email"
              placeholder="Enter your email address"
              value={localEmail}
              onChange={(e) => handleEmailChange(e.target.value)}
              className="h-12"
              style={{ 
                backgroundColor: '#ffffff', 
                borderColor: emailError ? '#ef4444' : '#e5e5e5' 
              }}
              disabled={loading}
              autoComplete="email"
              {...emailAriaAttributes}
            />
            {isValidating && (
              <div 
                className="absolute right-3 top-1/2 -translate-y-1/2"
                aria-label="Validating email"
              >
                <div className="animate-spin h-4 w-4 border-2 border-purple-600 border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>
          
          {emailError && (
            <p 
              className="text-sm text-red-600"
              {...errorAriaAttributes}
            >
              {emailError}
            </p>
          )}
          
          <p 
            className="text-xs" 
            style={{ color: '#737373' }}
            id="reset-email-description"
          >
            Enter the email address you used to create your account
          </p>
        </div>

        <div className="flex flex-col space-y-3">
          <Button
            type="submit"
            className="w-full h-12 text-base font-semibold"
            style={{ backgroundColor: '#581c87', color: '#fafafa' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b21a8'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#581c87'}
            disabled={loading || !!emailError || isValidating}
            {...AccessibilityHelper.getButtonAriaAttributes(
              loading, 
              "Sending password reset request", 
              "Continue to security question"
            )}
            {...loadingAriaAttributes}
          >
            {loading ? "Sending..." : "Continue"}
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