'use client';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiCall, getAvatarUrl } from '@/lib/utils';
import { Settings as SettingsIcon, User, Lock, Bell, Shield, Camera, Loader2, Save, Eye, EyeOff, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [tab, setTab] = useState('profile');
  const fileRef = useRef();
  const coverRef = useRef();

  const [form, setForm] = useState({ name: '', bio: '', city: '', state: '', country: '', description: '', qualification: '', expertise_field: '', is_profile_locked: false });
  const [pwForm, setPwForm] = useState({ current: '', password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

  useEffect(() => {
    if (!user) return;
    apiCall(`/api/users/${user.id}`).then(p => {
      setForm({ name: p.name || '', bio: p.bio || '', city: p.city || '', state: p.state || '', country: p.country || '', description: p.description || '', qualification: p.qualification || '', expertise_field: p.expertise_field || '', is_profile_locked: !!p.is_profile_locked });
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [user]);

  const handleAvatar = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setAvatarFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const handleCover = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setCoverFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setCoverPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const saveProfile = async () => {
    setSaving(true); setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      Object.keys(form).forEach(k => fd.append(k, form[k]));
      if (avatarFile) fd.append('avatar', avatarFile);
      if (coverFile) fd.append('cover_photo', coverFile);
      await apiCall('/api/users/me', { method: 'PUT', body: fd, isFormData: true });
      setMsg({ type: 'success', text: 'Profile updated!' });
    } catch (e) { setMsg({ type: 'error', text: e.message || 'Failed to save' }); } setSaving(false);
  };

  const changePw = async () => {
    if (pwForm.password !== pwForm.confirm) { setMsg({ type: 'error', text: 'Passwords do not match' }); return; }
    if (pwForm.password.length < 6) { setMsg({ type: 'error', text: 'Password must be at least 6 characters' }); return; }
    setSaving(true); setMsg({ type: '', text: '' });
    try {
      await apiCall('/api/auth/change-password', { method: 'PUT', body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.password }) });
      setMsg({ type: 'success', text: 'Password changed!' }); setPwForm({ current: '', password: '', confirm: '' });
    } catch (e) { setMsg({ type: 'error', text: e.message || 'Failed' }); } setSaving(false);
  };

  const tabs = [{ key: 'profile', label: 'Profile', icon: User }, { key: 'security', label: 'Security', icon: Lock }, { key: 'privacy', label: 'Privacy', icon: Shield }];

  if (loading) return <div className="flex justify-center py-20"><div className="relative"><div className="w-12 h-12 border-4 border-emerald-100 rounded-full" /><div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" /></div></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight mb-6 flex items-center gap-2"><SettingsIcon className="w-6 h-6 text-gray-400" /> Settings</h1>

      <div className="bg-gray-50 rounded-2xl p-1.5 flex gap-1 mb-6">
        {tabs.map(t => (
          <button key={t.key} onClick={() => { setTab(t.key); setMsg({ type: '', text: '' }); }} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === t.key ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            <t.icon className="w-4 h-4" />{t.label}
          </button>
        ))}
      </div>

      {msg.text && <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>{msg.text}</div>}

      {tab === 'profile' && (
        <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-6 space-y-6">
          {/* Avatar & Cover */}
          <div className="flex items-center gap-5">
            <div className="relative">
              <img src={avatarPreview || getAvatarUrl(user?.avatar)} alt="" className="w-20 h-20 rounded-2xl object-cover" />
              <input type="file" ref={fileRef} onChange={handleAvatar} accept="image/*" className="hidden" />
              <button onClick={() => fileRef.current?.click()} className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-500 text-white rounded-xl flex items-center justify-center hover:bg-emerald-600 transition-colors shadow-md"><Camera className="w-3.5 h-3.5" /></button>
            </div>
            <div className="flex-1">
              <p className="font-bold text-gray-900">{user?.name}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
              <input type="file" ref={coverRef} onChange={handleCover} accept="image/*" className="hidden" />
              <button onClick={() => coverRef.current?.click()} className="text-xs text-emerald-600 hover:text-emerald-700 font-medium mt-1">{coverPreview ? '✓ Cover selected' : 'Change cover photo'}</button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Full Name</label><input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
            <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">City</label><input value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
            <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">State</label><input value={form.state} onChange={e => setForm(p => ({ ...p, state: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
            <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Country</label><input value={form.country} onChange={e => setForm(p => ({ ...p, country: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
          </div>
          <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Bio</label><textarea value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 resize-none" /></div>

          {user?.role === 'scholar' && <>
            <div className="pt-4 border-t border-gray-100"><p className="text-sm font-bold text-amber-600 mb-4">Scholar Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Qualification</label><input value={form.qualification} onChange={e => setForm(p => ({ ...p, qualification: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
                <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Expertise</label><input value={form.expertise_field} onChange={e => setForm(p => ({ ...p, expertise_field: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
              </div>
              <div className="mt-4"><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Description</label><textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 resize-none" /></div>
            </div>
          </>}

          <button onClick={saveProfile} disabled={saving} className="btn-primary !rounded-xl w-full flex items-center justify-center gap-2">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes</button>
        </div>
      )}

      {tab === 'security' && (
        <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-6 space-y-4">
          <p className="font-bold text-gray-900">Change Password</p>
          <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Current Password</label><div className="relative"><input type={showPw ? 'text' : 'password'} value={pwForm.current} onChange={e => setPwForm(p => ({ ...p, current: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 pr-12" /><button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button></div></div>
          <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">New Password</label><input type={showPw ? 'text' : 'password'} value={pwForm.password} onChange={e => setPwForm(p => ({ ...p, password: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
          <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Confirm Password</label><input type={showPw ? 'text' : 'password'} value={pwForm.confirm} onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
          <button onClick={changePw} disabled={saving} className="btn-primary !rounded-xl w-full flex items-center justify-center gap-2">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />} Update Password</button>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-6 space-y-5">
          <p className="font-bold text-gray-900">Privacy Settings</p>
          <div className="flex items-center justify-between py-3 border-b border-gray-50">
            <div><p className="text-sm font-semibold text-gray-800">Lock Profile</p><p className="text-xs text-gray-400 mt-0.5">Only connections can view your posts and details</p></div>
            <div className={`w-11 h-6 rounded-full transition-colors cursor-pointer ${form.is_profile_locked ? 'bg-emerald-500' : 'bg-gray-300'} relative`} onClick={() => setForm(p => ({ ...p, is_profile_locked: !p.is_profile_locked }))}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.is_profile_locked ? 'translate-x-6' : 'translate-x-1'}`} />
            </div>
          </div>
          <button onClick={saveProfile} disabled={saving} className="btn-primary !rounded-xl w-full flex items-center justify-center gap-2">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Privacy Settings</button>

          <div className="pt-5 border-t border-gray-100">
            <button onClick={logout} className="w-full py-3 px-4 bg-red-50 text-red-600 rounded-xl font-semibold text-sm hover:bg-red-100 transition-colors flex items-center justify-center gap-2"><LogOut className="w-4 h-4" /> Sign Out</button>
          </div>
        </div>
      )}
    </div>
  );
}
