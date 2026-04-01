'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { authUtils } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);


  // Redirect if already authenticated
  useEffect(() => {
    const checkAuthStatus = async () => {
      // 1. Initial check: Local Storage (Client-side fast path)
      if (authUtils.isAuthenticated()) {
        const user = authUtils.getUser();
        console.log('[LoginPage] Already authenticated via localStorage, redirecting...', user?.role);
        redirectBasedOnRole(user?.role);
        return;
      }

      // 2. Secondary check: Backend Session (Cookie-based sync)
      // This handles cases where cookies exist but localStorage was cleared or not synced.
      try {
        console.log('[LoginPage] No local storage, checking backend session...');
        const response = await authApi.me();
        if (response.user) {
          console.log('[LoginPage] Backend session confirmed, redirecting...', response.user.role);
          authUtils.setUser(response.user);
          redirectBasedOnRole(response.user.role);
          return;
        }
      } catch (err) {
        console.log('[LoginPage] No valid session on backend, showing login form.');
      }

      setIsCheckingAuth(false);
    };

    const redirectBasedOnRole = (role?: string) => {
      if (role === 'admin') {
        router.replace('/dashboard/admin');
      } else if (role === 'manager') {
        router.replace('/dashboard/manager/select-project');
      } else if (role === 'user') {
        // Users go to select-project page which will auto-redirect if single assignment
        router.replace('/dashboard/user/select-project');
      }
    };

    checkAuthStatus();
  }, [router]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    console.log('[LoginPage] ========== LOGIN ATTEMPT START =========');
    console.log('[LoginPage] Form submission:', { email: formData.email, passwordLength: formData.password.length });
    console.log('[LoginPage] Raw email value:', JSON.stringify(formData.email));
    console.log('[LoginPage] Raw password value:', JSON.stringify(formData.password.substring(0, 1) + '[...]'));

    try {
      const response = await authApi.login(formData.email, formData.password);
      console.log('[LoginPage] Login response:', response);

      if (response.user && response.role) {
        authUtils.setUser(response.user);
        
        // Redirect based on role returned from backend
        if (response.role === 'admin') {
          router.replace('/dashboard/admin');
        } else if (response.role === 'manager') {
          router.replace('/dashboard/manager/select-project');
        } else if (response.role === 'user') {
          // Users go to select-project page
          // The page will auto-redirect if they have only one assignment
          router.replace('/dashboard/user/select-project');
        }
      } else {
        console.warn('[LoginPage] Missing user or role in response');
        setError('Login failed. Please try again.');
      }
    } catch (err: any) {
      console.error('[LoginPage] ========== LOGIN ERROR DETAILS =========');
      console.error('[LoginPage] Error type:', err?.constructor?.name || typeof err);
      console.error('[LoginPage] HTTP Status:', err.response?.status);
      console.error('[LoginPage] Response data:', JSON.stringify(err.response?.data, null, 2));
      console.error('[LoginPage] Response headers:', err.response?.headers);
      console.error('[LoginPage] Request content-type:', err.config?.headers?.['Content-Type']);
      console.error('[LoginPage] Request data:', JSON.stringify(err.config?.data, null, 2));
      
      // Try to extract meaningful error message
      let errorMessage = 'An error occurred during login';
      
      if (err.response?.status === 400 && err.response?.data?.errors) {
        console.error('[LoginPage] VALIDATION ERROR - Backend rejected the request:');
        err.response.data.errors.forEach((e: any, idx: number) => {
          console.error(`  [${idx}] Code: ${e.code}, Message: ${e.message}, Path: ${e.path}`);
        });
        errorMessage = 'Validation error: ' + err.response.data.errors
          .map((e: any) => `${e.path}: ${e.message}`)
          .join('; ');
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
        console.log('[LoginPage] Message from backend:', errorMessage);
      } else if (err.response?.status === 401) {
        errorMessage = 'Invalid email or password';
      } else if (err.response?.status === 403) {
        errorMessage = 'Account is inactive. Contact admin.';
      } else {
        errorMessage = `Server error (${err.response?.status || 'unknown'}): ${err.message}`;
      }
      
      console.error('[LoginPage] Final error message:', errorMessage);
      console.error('[LoginPage] ========== LOGIN ERROR END =========');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-lg shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-linear-to-r from-blue-600 to-blue-700 px-6 py-8">
            <h1 className="text-3xl font-bold text-white text-center">
              System Login
            </h1>
            <p className="text-blue-100 text-center mt-2">Construction Inspection System</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={loading}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition disabled:bg-gray-50 disabled:cursor-not-allowed text-gray-900 font-medium placeholder:text-gray-500"
                placeholder="name@example.com"
              />
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition disabled:bg-gray-50 disabled:cursor-not-allowed text-gray-900 font-medium placeholder:text-gray-500 pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7 1.274-4.057 5.064-7 9.542-7 1.225 0 2.395.27 3.441.754M15 12a3 3 0 11-6 0 3 3 0 016 0zm-3-9V3m-3.5 1.5L7 3m10 1.5L17 3M3 21l18-18" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-linear-to-r from-blue-600 to-blue-700 text-white font-semibold py-2 rounded-lg hover:from-blue-700 hover:to-blue-800 transition disabled:opacity-50 disabled:cursor-not-allowed mt-6"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or</span>
              </div>
            </div>

            {/* Signup Link */}
            <p className="text-center text-gray-600 text-sm">
              Don't have an admin account?{' '}
              <Link href="/auth/signup" className="text-blue-600 hover:text-blue-700 font-semibold">
                Sign up admin
              </Link>
            </p>
          </form>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <p className="text-center text-xs text-gray-500">
              Authorized access only. System activity is logged.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
