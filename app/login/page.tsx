'use client';

import { useState, Suspense, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, Mail, ArrowRight, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { Card, CardHeader, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function UnifiedLoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }

      // Priority redirect: `from` param from URL (if valid and not /login), or backend default (`redirectTo`)
      const fromParam = searchParams.get('from');
      const targetDestination =
        fromParam && !fromParam.startsWith('/login')
          ? fromParam
          : data.redirectTo || '/dashboard';

      // Perform a full navigation so all auth cookies are attached and the dashboard initializes cleanly
      window.location.href = targetDestination;
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'An unexpected error occurred while signing in.');
      setLoading(false);
    }
  };

  return (
    <Card className="login-card w-full max-w-md bg-white border border-slate-200 rounded-2xl p-4 shadow-xl relative z-10">
      <CardHeader className="text-center space-y-2 pb-6">
        <div className="w-12 h-12 rounded-2xl bg-oxford/5 border border-oxford/10 text-oxford mx-auto flex items-center justify-center shadow-xs">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold font-serif text-slate-900 tracking-tight">
          Portal sign in
        </h1>
        <CardDescription className="text-sm text-slate-500">
          Sign in with your registered email address and password.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Error Alert Box */}
        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-start gap-2.5 animate-fadeIn">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Input */}
          <div className="space-y-1.5">
            <label htmlFor="portal-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <Input
                id="portal-email"
                autoComplete="username"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="faculty@physics.cusat.ac.in"
                className="pl-10 text-base h-12 bg-white text-slate-900 border-slate-200 focus:ring-2 focus:ring-oxford"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <label htmlFor="portal-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <Input
                id="portal-password"
                autoComplete="current-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10 pr-11 text-base h-12 bg-white text-slate-900 border-slate-200 focus:ring-2 focus:ring-oxford font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer p-0.5 rounded focus:outline-none"
                title={showPassword ? 'Hide password' : 'Show password'}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={loading}
            className="w-full py-6 bg-oxford hover:bg-oxford/90 active:bg-oxford-dark text-white font-semibold text-base rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Authenticating...</span>
              </div>
            ) : (
              <>
                <span>Sign in</span>
                <ArrowRight className="w-4.5 h-4.5" />
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function UnifiedLoginPage() {
  return (
    <main className="portal-login">
      <Link href="/" className="login-home">&larr; Department of Physics</Link>
      <Suspense
        fallback = {
          <Card className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-12 text-center flex items-center justify-center shadow-xl">
            <div className="w-8 h-8 border-2 border-oxford border-t-transparent rounded-full animate-spin" />
          </Card>
        }
      >
        <UnifiedLoginForm />
      </Suspense>
    </main>
  );
}
