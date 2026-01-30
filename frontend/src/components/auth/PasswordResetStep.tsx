import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { passwordResetService } from "../../services/passwordResetService";
import { PasswordValidator, ValidationDebouncer } from "../../utils/validation";
import { AccessibilityHelper, ScreenReaderAnnouncer } from "../../utils/accessibility";
import { FormStateManager, ErrorStateManager } from "../../utils/uiState";

// Manual Eye icons
const EyeIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const EyeOffIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

interface PasswordResetStepProps {
  resetToken: string;
  loading: boolean;
  error: string;
  onSubmit: () => void;
  onError: (error: string) => void;
  onLoadingChange: (loading: boolean) => void;
  onBackToLogin: () => void;
}

export const PasswordResetStep = ({
  resetToken,
  loading,
  error,
  onSubmit,
  onError,
  onLoadingChange,
  onBackToLogin,
}: PasswordResetStepProps) => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [passwordStrength, setPasswordStrength] = useState<{ score: number; feedback: string[]; isValid: boolean }>({ score: 0, feedback: [], isValid: false });
  const [isValidatingPassword, setIsValidatingPassword] = useState(false);
  const [isValidatingConfirm, setIsValidatingConfirm] = useState(false);
  const [formState] = useState(() => new FormStateManager());

  // Initialize screen reader announcer
  useEffect(() => {
    ScreenReaderAnnouncer.announceStepChange("Create new password", 3, 4);
  }, []);

  // Announce errors to screen readers
  useEffect(() => {
    if (error) {
      ScreenReaderAnnouncer.announceValidationError("Password reset step", error);
    }
  }, [error]);

  useEffect(() => {
    if (passwordError) {
      ScreenReaderAnnouncer.announceValidationError("Password", passwordError);
    }
  }, [passwordError]);

  useEffect(() => {
    if (confirmPasswordError) {
      ScreenReaderAnnouncer.announceValidationError("Confirm password", confirmPasswordError);
    }
  }, [confirmPasswordError]);

  const validatePasswordRealTime = (passwordValue: string) => {
    if (!passwordValue) {
      setPasswordError("");
      setPasswordStrength({ score: 0, feedback: [], isValid: false });
      return;
    }

    setIsValidatingPassword(true);
    
    ValidationDebouncer.debounce('password-validation', () => {
      const validation = PasswordValidator.validate(passwordValue);
      const strength = PasswordValidator.checkStrength(passwordValue);
      
      setPasswordError(validation.isValid ? "" : validation.error || "");
      setPasswordStrength(strength);
      setIsValidatingPassword(false);
    }, 300);
  };

  const validateConfirmPasswordRealTime = (confirmValue: string) => {
    if (!confirmValue) {
      setConfirmPasswordError("");
      return;
    }

    setIsValidatingConfirm(true);
    
    ValidationDebouncer.debounce('confirm-password-validation', () => {
      const validation = PasswordValidator.validateConfirmation(password, confirmValue);
      setConfirmPasswordError(validation.isValid ? "" : validation.error || "");
      setIsValidatingConfirm(false);
    }, 300);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    
    // Clear previous errors
    if (passwordError) {
      setPasswordError("");
    }
    
    // Real-time validation
    validatePasswordRealTime(value);
    
    // Re-validate confirm password if it's already filled
    if (confirmPassword) {
      validateConfirmPasswordRealTime(confirmPassword);
    }
  };

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
    
    // Clear previous errors
    if (confirmPasswordError) {
      setConfirmPasswordError("");
    }
    
    // Real-time validation
    validateConfirmPasswordRealTime(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Final validation
    const passwordValidation = PasswordValidator.validate(password);
    if (!passwordValidation.isValid) {
      setPasswordError(passwordValidation.error || "Invalid password");
      ScreenReaderAnnouncer.announceValidationError("Password", passwordValidation.error || "Invalid password");
      return;
    }
    
    const confirmValidation = PasswordValidator.validateConfirmation(password, confirmPassword);
    if (!confirmValidation.isValid) {
      setConfirmPasswordError(confirmValidation.error || "Passwords do not match");
      ScreenReaderAnnouncer.announceValidationError("Confirm password", confirmValidation.error || "Passwords do not match");
      return;
    }

    onLoadingChange(true);
    onError("");
    formState.setLoading('reset');

    try {
      const result = await passwordResetService.resetPassword({ 
        resetToken,
        newPassword: password
      });

      if (result.success) {
        ScreenReaderAnnouncer.announceSuccess("Password reset successfully. Redirecting to success page.");
        onSubmit();
      } else {
        const errorMessage = result.message || "Failed to reset password. Please try again.";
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
  const passwordAriaAttributes = AccessibilityHelper.getFieldAriaAttributes(
    'new-password',
    !!passwordError,
    true,
    "Enter a strong password with at least 8 characters"
  );

  const confirmPasswordAriaAttributes = AccessibilityHelper.getFieldAriaAttributes(
    'confirm-password',
    !!confirmPasswordError,
    true,
    "Re-enter your password to confirm"
  );

  const passwordErrorAriaAttributes = passwordError 
    ? AccessibilityHelper.getErrorAriaAttributes('new-password')
    : {};

  const confirmErrorAriaAttributes = confirmPasswordError 
    ? AccessibilityHelper.getErrorAriaAttributes('confirm-password')
    : {};

  const strengthAriaAttributes = AccessibilityHelper.getPasswordStrengthAriaAttributes(
    passwordStrength.score,
    passwordStrength.feedback
  );

  const loadingAriaAttributes = AccessibilityHelper.getLoadingAriaAttributes(
    loading,
    "Resetting your password"
  );

  const getStrengthColor = (score: number): string => {
    switch (score) {
      case 0:
      case 1:
        return '#ef4444'; // red
      case 2:
        return '#f59e0b'; // amber
      case 3:
        return '#10b981'; // emerald
      case 4:
        return '#059669'; // emerald-600
      default:
        return '#6b7280'; // gray
    }
  };

  const getStrengthLabel = (score: number): string => {
    const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return labels[Math.min(score, 4)];
  };

  return (
    <div 
      className="space-y-6"
      {...AccessibilityHelper.getStepAriaAttributes(3, 4, "Create new password")}
    >
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2" style={{ color: '#171717' }}>
          Create New Password
        </h3>
        <p className="text-sm" style={{ color: '#737373' }}>
          Enter a strong password for your account.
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
            htmlFor="new-password" 
            className="font-medium" 
            style={{ color: '#171717' }}
          >
            New Password *
          </Label>
          <div className="relative">
            <Input
              id="new-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your new password"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              className="h-12 pr-12"
              style={{ 
                backgroundColor: '#ffffff', 
                borderColor: passwordError ? '#ef4444' : '#e5e5e5' 
              }}
              disabled={loading}
              autoComplete="new-password"
              {...passwordAriaAttributes}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
              style={{ color: '#737373' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#171717'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#737373'}
              disabled={loading}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
            </button>
            {isValidatingPassword && (
              <div 
                className="absolute right-12 top-1/2 -translate-y-1/2"
                aria-label="Validating password"
              >
                <div className="animate-spin h-4 w-4 border-2 border-purple-600 border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>
          
          {passwordError && (
            <p 
              className="text-sm text-red-600"
              {...passwordErrorAriaAttributes}
            >
              {passwordError}
            </p>
          )}

          {/* Password strength indicator */}
          {password && !passwordError && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: '#737373' }}>
                  Password strength:
                </span>
                <span 
                  className="text-xs font-medium"
                  style={{ color: getStrengthColor(passwordStrength.score) }}
                  {...strengthAriaAttributes}
                >
                  {getStrengthLabel(passwordStrength.score)}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${(passwordStrength.score / 4) * 100}%`,
                    backgroundColor: getStrengthColor(passwordStrength.score)
                  }}
                />
              </div>
              {passwordStrength.feedback.length > 0 && (
                <ul className="text-xs space-y-1" style={{ color: '#737373' }}>
                  {passwordStrength.feedback.slice(0, 2).map((feedback, index) => (
                    <li key={index}>• {feedback}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label 
            htmlFor="confirm-password" 
            className="font-medium" 
            style={{ color: '#171717' }}
          >
            Confirm Password *
          </Label>
          <div className="relative">
            <Input
              id="confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your new password"
              value={confirmPassword}
              onChange={(e) => handleConfirmPasswordChange(e.target.value)}
              className="h-12 pr-12"
              style={{ 
                backgroundColor: '#ffffff', 
                borderColor: confirmPasswordError ? '#ef4444' : '#e5e5e5' 
              }}
              disabled={loading}
              autoComplete="new-password"
              {...confirmPasswordAriaAttributes}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
              style={{ color: '#737373' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#171717'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#737373'}
              disabled={loading}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
            >
              {showConfirmPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
            </button>
            {isValidatingConfirm && (
              <div 
                className="absolute right-12 top-1/2 -translate-y-1/2"
                aria-label="Validating password confirmation"
              >
                <div className="animate-spin h-4 w-4 border-2 border-purple-600 border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>
          
          {confirmPasswordError && (
            <p 
              className="text-sm text-red-600"
              {...confirmErrorAriaAttributes}
            >
              {confirmPasswordError}
            </p>
          )}
        </div>

        {/* Password requirements */}
        <div 
          className="p-3 rounded-md" 
          style={{ backgroundColor: '#faf5ff' }}
          role="region"
          aria-label="Password requirements"
        >
          <p className="text-sm font-medium mb-2" style={{ color: '#581c87' }}>
            Password Requirements:
          </p>
          <ul className="text-xs space-y-1" style={{ color: '#737373' }}>
            <li>• At least 8 characters long</li>
            <li>• Contains uppercase and lowercase letters</li>
            <li>• Contains at least one number</li>
            <li>• Special characters recommended for better security</li>
          </ul>
        </div>

        <div className="flex flex-col space-y-3">
          <Button
            type="submit"
            className="w-full h-12 text-base font-semibold"
            style={{ backgroundColor: '#581c87', color: '#fafafa' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b21a8'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#581c87'}
            disabled={loading || !!passwordError || !!confirmPasswordError || isValidatingPassword || isValidatingConfirm}
            {...AccessibilityHelper.getButtonAriaAttributes(
              loading, 
              "Resetting your password", 
              "Reset password and complete process"
            )}
            {...loadingAriaAttributes}
          >
            {loading ? "Resetting Password..." : "Reset Password"}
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