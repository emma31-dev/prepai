import React from 'react';
import { useAtom } from 'jotai';
import { authService } from '../../services/authService';
import { accessTokenAtom, userAtom } from '../../store/authAtoms';

interface ProfileData {
  age: number | null;
  avatarUrl: string | null;
}

interface PlanStepProps {
  selectedPlan: 'free' | 'pro' | 'premium' | null;
  userId: string | null;
  profileData?: ProfileData;
  onSelectPlan: (plan: 'free' | 'pro' | 'premium') => void;
  onComplete: (user: any, session: any) => void;
  onError: (error: string) => void;
  onLoading: (loading: boolean) => void;
  isLoading: boolean;
  error: string | null;
}

export const PlanStep: React.FC<PlanStepProps> = ({
  selectedPlan,
  userId,
  profileData,
  onSelectPlan,
  onComplete,
  onError,
  onLoading,
  isLoading,
  error,
}) => {
  const [accessToken] = useAtom(accessTokenAtom);
  const [authUser] = useAtom(userAtom);
  
  // Use userId from props or fall back to auth state
  const effectiveUserId = userId || authUser?.id;

  // Auto-select free plan since it's the default
  React.useEffect(() => {
    if (!selectedPlan) {
      onSelectPlan('free');
    }
  }, [selectedPlan, onSelectPlan]);

  const handleSubmit = async () => {
    if (!effectiveUserId) {
      onError('User session not found. Please try logging in again.');
      return;
    }

    onLoading(true);
    onError('');

    try {
      // Build update payload with profile data
      const updatePayload: {
        userId: string;
        planType: 'free' | 'pro' | 'premium';
        age?: number;
        avatarUrl?: string;
      } = {
        userId: effectiveUserId,
        planType: selectedPlan || 'free',
      };

      // Include age if provided
      if (profileData?.age) {
        updatePayload.age = profileData.age;
      }

      // Include avatarUrl if provided
      if (profileData?.avatarUrl) {
        updatePayload.avatarUrl = profileData.avatarUrl;
      }

      const response = await authService.updateProfile(
        updatePayload,
        accessToken || ''
      );

      if (response.success && response.user) {
        const session = {
          accessToken: accessToken || '',
          refreshToken: '',
          expiresAt: Date.now() + 3600000,
        };
        onComplete(response.user, session);
      } else {
        onError(response.message || 'Failed to complete setup');
      }
    } catch (err) {
      onError('An unexpected error occurred. Please try again.');
    } finally {
      onLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold" style={{ color: '#171717' }}>Welcome to QuizApp!</h2>
        <p className="mt-2 text-sm" style={{ color: '#737373' }}>
          Your account is ready to use with all core features included
        </p>
      </div>

      <div className="mb-6">
        <div
          className="relative rounded-lg border-2 p-6 text-center"
          style={{
            borderColor: '#22c55e',
            backgroundColor: '#f0fdf4',
            boxShadow: '0 0 0 2px rgba(34, 197, 94, 0.2)'
          }}
        >
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
            <span className="inline-flex items-center px-4 py-1 rounded-full text-sm font-medium text-white" style={{ backgroundColor: '#22c55e' }}>
              Free Forever
            </span>
          </div>

          <div className="mt-4">
            <h3 className="text-xl font-bold" style={{ color: '#171717' }}>Standard Account</h3>
            <p className="text-lg font-semibold mt-2" style={{ color: '#22c55e' }}>$0 - Always Free</p>
            <p className="text-sm mt-2" style={{ color: '#737373' }}>
              Everything you need to create and manage quizzes
            </p>

            <div className="mt-6 space-y-3">
              {[
                'Unlimited quiz creation',
                'AI-powered question generation',
                'PDF export functionality',
                'Progress tracking and analytics',
                'Secure proctoring system',
                'Community support'
              ].map((feature, index) => (
                <div key={index} className="flex items-center justify-center text-sm" style={{ color: '#374151' }}>
                  <svg className="h-4 w-4 mr-2 flex-shrink-0" style={{ color: '#22c55e' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-md p-4 mb-6" style={{ backgroundColor: '#eff6ff', border: '1px solid #93c5fd' }}>
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5" style={{ color: '#2563eb' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm" style={{ color: '#2563eb' }}>
              <strong>Premium Integrations Available:</strong> Connect your Google Drive or Notion account 
              for enhanced features like cloud storage, automatic backup, and workspace organization.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4 mb-6">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#22c55e' }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#16a34a'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#22c55e'}
        >
          {isLoading ? (
            <div className="flex items-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Setting up your account...
            </div>
          ) : (
            'Complete Account Setup'
          )}
        </button>
      </div>

      <div className="mt-4 text-center">
        <p className="text-xs" style={{ color: '#737373' }}>
          No payment required • Start using immediately
        </p>
      </div>
    </div>
  );
};
