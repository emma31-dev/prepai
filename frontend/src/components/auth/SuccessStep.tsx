import { useEffect, useState } from "react";
import { Button } from "../ui/button";

interface SuccessStepProps {
  onBackToLogin: () => void;
}

export const SuccessStep = ({ onBackToLogin }: SuccessStepProps) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    // Start countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onBackToLogin();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onBackToLogin]);

  const handleBackToLogin = () => {
    onBackToLogin();
  };

  return (
    <div className="space-y-6 text-center">
      {/* Success Icon */}
      <div className="flex justify-center">
        <div 
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ backgroundColor: '#dcfce7' }}
        >
          <svg 
            className="w-8 h-8" 
            fill="none" 
            stroke="#16a34a" 
            viewBox="0 0 24 24"
            strokeWidth="2"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              d="M5 13l4 4L19 7" 
            />
          </svg>
        </div>
      </div>

      <div>
        <h3 className="text-xl font-bold mb-2" style={{ color: '#171717' }}>
          Password Reset Successful!
        </h3>
        <p className="text-base mb-4" style={{ color: '#737373' }}>
          Your password has been successfully updated. You can now log in with your new password.
        </p>
        <p className="text-sm" style={{ color: '#737373' }}>
          Redirecting to login in {countdown} second{countdown !== 1 ? 's' : ''}...
        </p>
      </div>

      <div className="space-y-3">
        <Button
          onClick={handleBackToLogin}
          className="w-full h-12 text-base font-semibold"
          style={{ backgroundColor: '#581c87', color: '#fafafa' }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b21a8'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#581c87'}
        >
          Back to Login
        </Button>
      </div>

      {/* Additional success message */}
      <div className="p-4 rounded-lg" style={{ backgroundColor: '#dcfce7' }}>
        <div className="flex items-center justify-center space-x-2">
          <svg 
            className="w-5 h-5" 
            fill="none" 
            stroke="#16a34a" 
            viewBox="0 0 24 24"
            strokeWidth="2"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" 
            />
          </svg>
          <p className="text-sm font-medium" style={{ color: '#16a34a' }}>
            Your account is now secure with the new password
          </p>
        </div>
      </div>
    </div>
  );
};