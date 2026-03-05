'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Loader2, RotateCcw, ShieldCheck, CheckCircle, AlertCircle } from 'lucide-react';

export default function VerifyPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [email, setEmail] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const refs = useRef([]);

  useEffect(() => {
    const stored = sessionStorage.getItem('verify_email');
    if (!stored) { router.push('/login'); return; }
    setEmail(stored);
    const storedOtp = sessionStorage.getItem('dev_otp');
    if (storedOtp) { setDevOtp(storedOtp); sessionStorage.removeItem('dev_otp'); }
    refs.current[0]?.focus();
  }, [router]);

  const handleChange = (idx, val) => {
    if (val.length > 1) val = val.slice(-1);
    if (val && !/^\d$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) refs.current[idx - 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const next = [...otp];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setOtp(next);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) { setError('Please enter the full 6-digit code'); return; }

    setError(''); setSuccess(''); setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setOtp(['','','','','','']); refs.current[0]?.focus(); return; }

      login(data.token, data.user);
      sessionStorage.removeItem('verify_email');
      router.push('/feed');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(''); setSuccess(''); setResending(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: '', action: 'resend' }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setSuccess('New OTP sent to your email!');
      if (data.devOtp) setDevOtp(data.devOtp);
      setOtp(['','','','','','']);
      refs.current[0]?.focus();
    } catch {
      setError('Failed to resend. Try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="text-center mb-8">
        <div className="relative inline-block mb-5">
          <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-500 rounded-[2rem] shadow-2xl shadow-emerald-500/30 flex items-center justify-center">
            <ShieldCheck className="w-12 h-12 text-white drop-shadow-lg" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center shadow-lg animate-pulse">
            <span className="text-sm">🔐</span>
          </div>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Verify Your Email</h1>
        <p className="text-emerald-300/70 mt-2 text-sm leading-relaxed">
          Enter the 6-digit code sent to<br />
          <span className="font-bold text-amber-300">{email}</span>
        </p>
      </div>

      <div className="bg-white/[0.97] backdrop-blur-2xl rounded-[2rem] shadow-2xl shadow-black/10 p-8 border border-white/40">
        {error && (
          <div className="mb-4 p-3.5 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm text-center flex items-center gap-2 justify-center">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-2xl text-sm text-center flex items-center gap-2 justify-center">
            <CheckCircle className="w-4 h-4 flex-shrink-0" /> {success}
          </div>
        )}
        {devOtp && (
          <div className="mb-5 p-4 bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-200 text-amber-800 rounded-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 mb-1">Development OTP</p>
            <p className="text-3xl tracking-[0.4em] font-black text-amber-700 font-mono">{devOtp}</p>
          </div>
        )}

        <form onSubmit={handleVerify}>
          <div className="flex justify-center gap-3 mb-6" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => refs.current[i] = el}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className={`w-13 h-16 sm:w-14 sm:h-[4.5rem] text-center text-2xl font-black rounded-2xl border-2 outline-none transition-all duration-300 ${
                  digit ? 'border-emerald-400 bg-emerald-50 text-emerald-800 shadow-md shadow-emerald-500/10' : 'border-gray-200 bg-gray-50 text-gray-800 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/15 focus:bg-white'
                }`}
              />
            ))}
          </div>

          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-emerald-700/25 hover:shadow-2xl active:scale-[0.97] transition-all duration-300 flex items-center justify-center gap-3 text-[16px] disabled:opacity-70">
            {loading ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Verifying...</>
            ) : (
              <><ShieldCheck className="w-5 h-5" /> Verify & Continue</>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button onClick={handleResend} disabled={resending} className="text-sm text-emerald-600 font-semibold hover:text-emerald-700 transition-colors inline-flex items-center gap-2 py-2 px-4 rounded-xl hover:bg-emerald-50">
            {resending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
            {resending ? 'Sending...' : 'Resend Code'}
          </button>
        </div>
      </div>

      <p className="text-center text-emerald-400/50 text-xs mt-6">
        Check your spam folder if you don&apos;t see the email
      </p>
    </div>
  );
}
