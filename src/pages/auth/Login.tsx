import React, { useState, FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/context/AuthContext';
import { authHelpers, withErrorHandling } from '../../helper/backend_helper';


const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading: authLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpRequestTime, setOtpRequestTime] = useState<number | null>(null);
  // const [user, setUser] = useState<{email: string} | undefined>(undefined);
  const { setUser } = useAuth();

  const handleRequestOTP = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFormLoading(true);

    try {
      const result = await withErrorHandling(authHelpers.requestOtp(email));
      if (result.success) {
        setOtpSent(true);
        setOtpRequestTime(Date.now());
        setError(null);
      } else {
        throw new Error('Failed to send OTP');
      }
    } catch (e) {
      setError((e instanceof Error ? e.message : String(e)) || 'Unexpected error');
    } finally {
      setFormLoading(false);
    }
  };

  const handleVerifyOTP = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFormLoading(true);

    try {
      const result = await withErrorHandling(authHelpers.verifyOtp(email, otpToken));
      if (result.accessToken && result.user) {
        // Store accessToken and user in localStorage
        localStorage.setItem('access_token', result.accessToken);
        localStorage.setItem('user', JSON.stringify(result.user));

        // Update AuthContext if applicable
        // setUser({ email }); // Optionally enrich with profile data
        setUser(result.user);

        // Redirect to previous page if available, else dashboard
        // const from = location.state && location.state.from && location.state.from.pathname ? location.state.from.pathname : '/dashboard';
        // navigate(from, { replace: true });
        const fromPath = (location.state as { from?: Location })?.from?.pathname;
        const redirectTo = fromPath && fromPath !== '/' ? fromPath : '/my-docs';
        navigate(redirectTo, { replace: true });
      } else {
        throw new Error('Login failed, invalid response');
      }
    } catch (e) {
      setError((e instanceof Error ? e.message : String(e)) || 'Unexpected error');
    } finally {
      setFormLoading(false);
    }
  };

  const canResendOTP = !otpRequestTime || (Date.now() - otpRequestTime) > 60000;

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <img src="/Sensecure_Horizontal Logo_SVG.svg" alt="Sensecure Logo" className="mx-auto h-16 mb-4" />
        {error && <p className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</p>}

        {!otpSent ? (
          <form onSubmit={handleRequestOTP}>
            <h1 className="text-2xl font-bold mb-6 text-center text-indigo-600">Login</h1>
            <label htmlFor="email" className="block text-lg font-medium text-gray-700 mb-2 text-center">
              Enter your Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="example@example.com"
              className="w-full px-4 py-2 border rounded-lg bg-gray-100 mb-4 focus:outline-none"
            />
            <button
              type="submit"
              disabled={formLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
            >
              {formLoading ? 'Sending...' : 'Send Login Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP}>
            <label htmlFor="otp" className="block text-lg font-medium text-gray-700 mb-2 text-center mt-4">
              Enter Login Code
            </label>
            <input
              type="text"
              id="otp"
              value={otpToken}
              onChange={(e) => setOtpToken(e.target.value)}
              required
              maxLength={6}
              placeholder="6-digit code"
              className="w-full px-4 py-2 border rounded-lg bg-gray-100 mb-4 focus:outline-none"
            />
            <p className="text-sm text-gray-500 mb-4 text-center">
              Check your email for the login code. {!canResendOTP && 'You can request a new code in 1 minute.'}
            </p>
            <button
              type="submit"
              disabled={formLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50 mb-2"
            >
              {formLoading ? 'Verifying...' : 'Verify Code'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpToken('');
                setError(null);
              }}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded"
            >
              Use Different Email
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          ** A login code will be sent to your email address. **
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
