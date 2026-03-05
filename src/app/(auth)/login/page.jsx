'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      let data = null;
      try { data = await res.json(); } catch (err) {
        console.error('Login: failed to parse JSON response', err, res);
        setError(`Server returned unexpected response (status ${res.status})`);
        return;
      }

      if (!res.ok) { setError(data?.error || `Request failed (${res.status})`); return; }

      sessionStorage.setItem('verify_email', form.email);
      if (data.devOtp) sessionStorage.setItem('dev_otp', data.devOtp);
      router.push('/verify');
    } catch (err) {
      console.error('Login request failed:', err);
      setError(err?.message ? `Network error: ${err.message}` : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Logo & Welcome */}
      <div className="text-center mb-8">
        <div className="relative inline-block mb-5">
          <div className="w-24 h-24 bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-500 rounded-[2rem] shadow-2xl shadow-amber-500/30 flex items-center justify-center animate-glow">
            <span className="text-5xl drop-shadow-lg">☪</span>
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-emerald-400 rounded-full flex items-center justify-center shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight">Welcome Back</h1>
        <p className="text-emerald-300/80 mt-2 text-base">Continue your journey on Right Direction</p>
      </div>

      {/* Form Card */}
      <div className="bg-white/[0.97] backdrop-blur-2xl rounded-[2rem] shadow-2xl shadow-black/10 p-8 border border-white/40">
        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm text-center flex items-center gap-2 justify-center">
            <span className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold">!</span>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Email Address</label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center group-focus-within:bg-emerald-100 transition-colors">
                <Mail className="w-5 h-5 text-emerald-600" />
              </div>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full pl-16 pr-4 py-4 bg-gray-50/80 border-2 border-gray-100 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-400 focus:bg-white transition-all duration-300 text-[15px]"
                placeholder="your@email.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Password</label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center group-focus-within:bg-emerald-100 transition-colors">
                <Lock className="w-5 h-5 text-emerald-600" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                className="w-full pl-16 pr-14 py-4 bg-gray-50/80 border-2 border-gray-100 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-400 focus:bg-white transition-all duration-300 text-[15px]"
                placeholder="••••••••"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-xl text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all">
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white font-bold py-4 px-6 rounded-2xl hover:from-emerald-800 hover:via-emerald-700 hover:to-teal-700 active:scale-[0.97] transition-all duration-300 shadow-xl shadow-emerald-700/25 hover:shadow-2xl hover:shadow-emerald-700/30 flex items-center justify-center gap-3 text-[16px] disabled:opacity-70 mt-2">
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-4 my-6">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
          <span className="text-xs text-gray-400 font-medium">NEW HERE?</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
        </div>

        <Link href="/register" className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl border-2 border-emerald-200 text-emerald-700 font-semibold hover:bg-emerald-50 hover:border-emerald-300 transition-all duration-300 text-[15px]">
          Create an Account
          <Sparkles className="w-4 h-4" />
        </Link>
      </div>

      {/* Footer */}
      <div className="mt-6 text-center">
        <p className="text-emerald-400/60 text-sm font-arabic">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
        <p className="text-emerald-300/40 text-xs mt-1">In the name of Allah, the Most Gracious, the Most Merciful</p>
      </div>
    </div>
  );
}
