import { useState } from "react";

// Step components (to be implemented)
import { EmailStep } from "./EmailStep";
import { SecurityQuestionStep } from "./SecurityQuestionStep";
import { PasswordResetStep } from "./PasswordResetStep";
import { SuccessStep } from "./SuccessStep";

export interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBackToLogin: () => void;
}

export interface ForgotPasswordState {
  step: 'email' | 'security' | 'reset' | 'success';
  email: string;
  question: string;
  questionType: string;
  sessionId: string;
  resetToken: string;
  loading: boolean;
  error: string;
}

export const ForgotPasswordModal = ({ isOpen, onClose, onBackToLogin }: ForgotPasswordModalProps) => {
  const [state, setState] = useState<ForgotPasswordState>({
    step: 'email',
    email: '',
    question: '',
    questionType: '',
    sessionId: '',
    resetToken: '',
    loading: false,
    error: '',
  });

  const updateState = (updates: Partial<ForgotPasswordState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  const handleClose = () => {
    // Reset state when closing
    setState({
      step: 'email',
      email: '',
      question: '',
      questionType: '',
      sessionId: '',
      resetToken: '',
      loading: false,
      error: '',
    });
    onClose();
  };

  const handleBackToLogin = () => {
    handleClose();
    onBackToLogin();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="w-full max-w-md rounded-2xl shadow-xl overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
        {/* Header */}
        <div className="p-6 border-b" style={{ borderColor: '#e5e5e5' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold" style={{ color: '#171717' }}>
              Reset Password
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Progress indicator */}
          <div className="mt-4">
            <div className="flex items-center space-x-2">
              {['email', 'security', 'reset', 'success'].map((stepName, index) => (
                <div key={stepName} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      state.step === stepName
                        ? 'text-white'
                        : ['email', 'security', 'reset', 'success'].indexOf(state.step) > index
                        ? 'text-white'
                        : 'text-gray-400'
                    }`}
                    style={{
                      backgroundColor: 
                        state.step === stepName
                          ? '#581c87'
                          : ['email', 'security', 'reset', 'success'].indexOf(state.step) > index
                          ? '#581c87'
                          : '#e5e5e5'
                    }}
                  >
                    {index + 1}
                  </div>
                  {index < 3 && (
                    <div
                      className="w-8 h-0.5 mx-1"
                      style={{
                        backgroundColor: ['email', 'security', 'reset', 'success'].indexOf(state.step) > index
                          ? '#581c87'
                          : '#e5e5e5'
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {state.step === 'email' && (
            <EmailStep
              email={state.email}
              loading={state.loading}
              error={state.error}
              onEmailChange={(email) => updateState({ email })}
              onSubmit={(email, question, questionType, sessionId) => {
                updateState({
                  email,
                  question,
                  questionType,
                  sessionId,
                  step: 'security',
                  error: '',
                });
              }}
              onError={(error) => updateState({ error, loading: false })}
              onLoadingChange={(loading) => updateState({ loading })}
              onBackToLogin={handleBackToLogin}
            />
          )}

          {state.step === 'security' && (
            <SecurityQuestionStep
              question={state.question}
              questionType={state.questionType}
              sessionId={state.sessionId}
              loading={state.loading}
              error={state.error}
              onSubmit={(resetToken) => {
                updateState({
                  resetToken,
                  step: 'reset',
                  error: '',
                });
              }}
              onError={(error) => updateState({ error, loading: false })}
              onLoadingChange={(loading) => updateState({ loading })}
              onBackToLogin={handleBackToLogin}
            />
          )}

          {state.step === 'reset' && (
            <PasswordResetStep
              resetToken={state.resetToken}
              loading={state.loading}
              error={state.error}
              onSubmit={() => {
                updateState({
                  step: 'success',
                  error: '',
                });
              }}
              onError={(error) => updateState({ error, loading: false })}
              onLoadingChange={(loading) => updateState({ loading })}
              onBackToLogin={handleBackToLogin}
            />
          )}

          {state.step === 'success' && (
            <SuccessStep
              onBackToLogin={handleBackToLogin}
            />
          )}
        </div>
      </div>
    </div>
  );
};