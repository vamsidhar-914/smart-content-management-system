"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "~/trpc/react";
import { setCookie } from 'cookies-next';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Get the login mutation from tRPC
  const loginMutation = api.auth.login.useMutation({
    onSuccess: (data: any) => {
      // Store tokens in both localStorage and cookies
      // localStorage for API calls via tRPC
      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      
      // cookies for middleware authentication
      setCookie('accessToken', data.accessToken, {
        maxAge: 60 * 60 * 24 * 7, // 1 week
        path: '/'
      });
      setCookie('refreshToken', data.refreshToken, {
        maxAge: 60 * 60 * 24 * 30, // 30 days
        path: '/'
      });
      
      // Redirect to dashboard
      router.push("/dashboard");
    },
    onError: (error: any) => {
      setError(error.message);
      setIsLoading(false);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      loginMutation.mutate({
        email,
        password,
      });
    } catch (err) {
      setIsLoading(false);
      setError("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-8 glass rounded-xl shadow-lg border border-gray-800 backdrop-blur-sm">
      <h2 className="text-2xl font-semibold mb-6 text-center gradient-text">Login</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-900/20 border border-red-800 text-red-400 rounded-md">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="your@email.com"
          />
        </div>
        
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="password" className="block text-sm font-medium text-gray-300">
              Password
            </label>
            <Link href="/auth/forgot-password" className="text-sm text-blue-400 hover:text-blue-300">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="••••••••"
          />
        </div>
        
        <div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 shadow-lg transition-all duration-200 glow-effect"
          >
            {isLoading ?
              <div className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Logging in...
              </div>
              : "Login"
            }
          </button>
        </div>
      </form>
      
      <div className="mt-8 text-center text-sm">
        <span className="text-gray-400">Don&apos;t have an account?</span>{" "}
        <Link href="/auth/register" className="text-blue-400 hover:text-blue-300 font-medium">
          Register
        </Link>
      </div>
    </div>
  );
}