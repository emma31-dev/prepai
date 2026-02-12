import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAtom } from "jotai";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { authService } from "../services/authService";
import { setAuthAtom } from "../store/authAtoms";
import { ForgotPasswordModal } from "./auth/ForgotPasswordModal";
import { GoogleSignInButton } from "./auth/GoogleSignInButton";
import loginPromoImage from "/authImage.png";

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

const LoginModal = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [, updateAuth] = useAtom(setAuthAtom);
  const navigate = useNavigate();
  const location = useLocation();

  // Get the redirect path from location state, default to dashboard
  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await authService.login({ email, password });
      
      if (response.success && response.user && response.session) {
        // Update auth atom on successful login
        updateAuth({
          isAuthenticated: true,
          isLoading: false,
          user: response.user,
          accessToken: response.session.accessToken,
          refreshToken: response.session.refreshToken,
        });

        // Redirect to the intended page or dashboard on success
        navigate(from, { replace: true });
      } else {
        setError(response.message || "Login failed");
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4" style={{ backgroundColor: '#faf5ff4d' }}>
      <div className="w-full max-w-5xl rounded-2xl shadow-xl overflow-hidden flex flex-col lg:flex-row" style={{ backgroundColor: '#ffffff' }}>
        {/* Left Side - Form */}
        <div className="w-full lg:w-1/2 p-8 md:p-12 lg:p-16">
          <div className="max-w-md mx-auto">
            <h1 className="text-3xl md:text-4xl font-bold mb-3" style={{ color: '#171717' }}>
              Welcome back!
            </h1>
            <p className="mb-8" style={{ color: '#737373' }}>
              Sign in to access your AI test generator and saved question banks.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Display error messages */}
              {error && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="font-medium" style={{ color: '#171717' }}>
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 pr-12"
                  style={{ backgroundColor: '#ffffff', borderColor: '#e5e5e5' }}
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="font-medium" style={{ color: '#171717' }}>
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 pr-12"
                    style={{ backgroundColor: '#ffffff', borderColor: '#e5e5e5' }}
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: '#737373' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#171717'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#737373'}
                    disabled={isLoading}
                  >
                    {showPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
                  </button>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-sm transition-colors"
                    style={{ color: '#737373' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#fb923c'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#737373'}
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base font-semibold"
                style={{ backgroundColor: '#581c87', color: '#fafafa' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b21a8'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#581c87'}
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Login"}
              </Button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t" style={{ borderColor: '#e5e5e5' }}></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4" style={{ backgroundColor: '#ffffff', color: '#737373' }}>
                  or continue with
                </span>
              </div>
            </div>

            <div className="flex justify-center">
              <GoogleSignInButton 
                mode="signin"
                onLoading={setIsLoading}
                onError={setError}
              />
            </div>

            <p className="text-center mt-8" style={{ color: '#737373' }}>
              Not a member?{" "}
              <Link 
                to="/auth/signup"
                className="font-semibold hover:underline no-underline"
                style={{ color: '#581c87' }}
              >
                Register now
              </Link>
            </p>
          </div>
        </div>

        {/* Right Side - Image */}
        <div className="hidden lg:block w-1/2 relative">
          <img 
            src={loginPromoImage} 
            alt="Person working on laptop" 
            className="w-full h-full object-cover"
          />
          
        </div>
      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
        onBackToLogin={() => setShowForgotPassword(false)}
      />
    </div>
  );
};

export default LoginModal;
