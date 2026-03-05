'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, User, MapPin, GraduationCap, BookOpen, Loader2, ChevronDown, ArrowRight, ArrowLeft, Sparkles, Award } from 'lucide-react';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'ur', label: 'اردو (Urdu)' },
  { value: 'ar', label: 'العربية (Arabic)' },
  { value: 'bn', label: 'বাংলা (Bengali)' },
  { value: 'ta', label: 'தமிழ் (Tamil)' },
  { value: 'te', label: 'తెలుగు (Telugu)' },
  { value: 'ml', label: 'മലయാളം (Malayalam)' },
];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'learner',
    city: '', state: '', country: '',
    language: 'en',
    qualification: '', expertise_field: '', description: '',
  });

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }

      sessionStorage.setItem('verify_email', form.email);
      if (data.devOtp) sessionStorage.setItem('dev_otp', data.devOtp);
      router.push('/verify');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Logo */}
      <div className="text-center mb-6">
        <div className="relative inline-block mb-4">
          <div className="w-20 h-20 bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-500 rounded-[1.5rem] shadow-2xl shadow-amber-500/30 flex items-center justify-center animate-glow">
            <span className="text-4xl drop-shadow-lg">☪</span>
          </div>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Join Right Direction</h1>
        <p className="text-emerald-300/70 mt-1.5 text-sm">Begin your path of knowledge and faith</p>
      </div>

      {/* Steps indicator */}
      <div className="flex items-center justify-center gap-3 mb-6">
        {[1, 2].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 ${
              s < step ? 'bg-emerald-400 text-white shadow-lg shadow-emerald-400/30' :
              s === step ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-lg shadow-amber-400/30' :
              'bg-white/20 text-white/50'
            }`}>{s < step ? '✓' : s}</div>
            {s < 2 && <div className={`w-12 h-1 rounded-full transition-all duration-500 ${s < step ? 'bg-emerald-400' : 'bg-white/20'}`} />}
          </div>
        ))}
      </div>

      <div className="bg-white/[0.97] backdrop-blur-2xl rounded-[2rem] shadow-2xl shadow-black/10 p-7 border border-white/40">
        {error && (
          <div className="mb-4 p-3.5 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm text-center">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Full Name</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center group-focus-within:bg-emerald-100 transition-colors">
                    <User className="w-4.5 h-4.5 text-emerald-600" />
                  </div>
                  <input type="text" required value={form.name} onChange={e => set('name', e.target.value)}
                    className="w-full pl-16 pr-4 py-4 bg-gray-50/80 border-2 border-gray-100 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-400 focus:bg-white transition-all duration-300" placeholder="Your full name" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Email Address</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center group-focus-within:bg-emerald-100 transition-colors">
                    <Mail className="w-4.5 h-4.5 text-emerald-600" />
                  </div>
                  <input type="email" required value={form.email} onChange={e => set('email', e.target.value)}
                    className="w-full pl-16 pr-4 py-4 bg-gray-50/80 border-2 border-gray-100 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-400 focus:bg-white transition-all duration-300" placeholder="your@email.com" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Password</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center group-focus-within:bg-emerald-100 transition-colors">
                    <Lock className="w-4.5 h-4.5 text-emerald-600" />
                  </div>
                  <input type={showPassword ? 'text' : 'password'} required minLength={6} value={form.password} onChange={e => set('password', e.target.value)}
                    className="w-full pl-16 pr-14 py-4 bg-gray-50/80 border-2 border-gray-100 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-400 focus:bg-white transition-all duration-300" placeholder="Min 6 characters" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-xl text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all">
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <button type="submit" className="w-full bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-emerald-700/25 hover:shadow-2xl active:scale-[0.97] transition-all duration-300 flex items-center justify-center gap-2 text-[15px]">
                Continue
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              {/* Role Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-3 ml-1">I am a</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { val: 'learner', icon: BookOpen, label: 'Learner', desc: 'Seeking knowledge', gradient: 'from-emerald-500 to-teal-500' },
                    { val: 'scholar', icon: Award, label: 'Scholar', desc: 'Sharing knowledge', gradient: 'from-amber-500 to-orange-500' },
                  ].map(r => (
                    <button key={r.val} type="button" onClick={() => set('role', r.val)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 relative overflow-hidden ${
                        form.role === r.val
                          ? 'border-emerald-400 bg-emerald-50 shadow-lg shadow-emerald-500/10'
                          : 'border-gray-100 hover:border-gray-200 hover:shadow-md'
                      }`}>
                      {form.role === r.val && (
                        <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-br ${r.gradient} opacity-10 rounded-bl-full`} />
                      )}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${
                        form.role === r.val ? `bg-gradient-to-br ${r.gradient} shadow-md` : 'bg-gray-100'
                      }`}>
                        <r.icon className={`w-5 h-5 ${form.role === r.val ? 'text-white' : 'text-gray-400'}`} />
                      </div>
                      <p className={`font-bold text-sm ${form.role === r.val ? 'text-emerald-800' : 'text-gray-700'}`}>{r.label}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{r.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-500" /> Location
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input value={form.city} onChange={e => set('city', e.target.value)} className="input-field !text-sm !py-3" placeholder="City" />
                  <input value={form.state} onChange={e => set('state', e.target.value)} className="input-field !text-sm !py-3" placeholder="State" />
                  <input value={form.country} onChange={e => set('country', e.target.value)} className="input-field !text-sm !py-3" placeholder="Country" />
                </div>
              </div>

              {/* Language */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Preferred Language</label>
                <div className="relative">
                  <select value={form.language} onChange={e => set('language', e.target.value)} className="input-field appearance-none pr-10">
                    {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Scholar-specific fields */}
              {form.role === 'scholar' && (
                <div className="space-y-3 pt-3 border-t-2 border-amber-100 animate-fade-in">
                  <p className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> Scholar Details
                  </p>
                  <input value={form.qualification} onChange={e => set('qualification', e.target.value)} className="input-field" placeholder="e.g. Alim, Mufti, Hafiz, PhD" />
                  <input value={form.expertise_field} onChange={e => set('expertise_field', e.target.value)} className="input-field" placeholder="e.g. Fiqh, Hadith, Tafseer" />
                  <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={2} className="input-field resize-none" placeholder="Brief description of your background..." />
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setStep(1)} className="flex-1 py-3.5 rounded-2xl border-2 border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button type="submit" disabled={loading} className="flex-[1.5] bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white font-bold py-3.5 rounded-2xl shadow-xl shadow-emerald-700/25 hover:shadow-2xl active:scale-[0.97] transition-all duration-300 flex items-center justify-center gap-2">
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                  {loading ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="mt-5 text-center">
          <p className="text-gray-500 text-sm">
            Already have an account?{' '}
            <Link href="/login" className="text-emerald-600 font-bold hover:text-emerald-700 transition-colors">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
