'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { apiCall, getAvatarUrl } from '@/lib/utils';
import { ImagePlus, Video, Send, X, Loader2, Sparkles, FileText, Link2 } from 'lucide-react';

export default function CreatePostPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [content, setContent] = useState('');
  const [media, setMedia] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { setError('File too large (max 50MB)'); return; }
    setMedia(f); setError('');
    const reader = new FileReader();
    reader.onload = (ev) => setPreview({ url: ev.target.result, type: f.type.startsWith('video') ? 'video' : 'image' });
    reader.readAsDataURL(f);
  };

  const handleSubmit = async () => {
    if (!content.trim() && !media) { setError('Please add some content'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('content', content);
      if (media) fd.append('image', media);
      await apiCall('/api/posts', { method: 'POST', body: fd, isFormData: true });
      router.push('/feed');
    } catch (e) { setError(e.message || 'Failed to create post'); }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-5">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2"><Sparkles className="w-6 h-6 text-amber-500" /> Create Post</h1>
        <button onClick={() => router.back()} className="text-sm text-gray-400 hover:text-gray-600 font-medium">Cancel</button>
      </div>

      <div className="bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
        <div className="p-5 flex items-center gap-3.5 border-b border-gray-50">
          <img src={getAvatarUrl(user?.avatar)} alt="" className="w-12 h-12 rounded-2xl object-cover" />
          <div><p className="font-bold text-gray-900">{user?.name}</p><span className={`badge text-[10px] ${user?.role === 'scholar' ? 'badge-gold' : 'badge-green'}`}>{user?.role}</span></div>
        </div>

        <div className="p-5">
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Share your knowledge, thoughts, or a question with the community..." rows={5} className="w-full resize-none text-[15px] text-gray-800 placeholder-gray-400 outline-none leading-relaxed" />
          {preview && (
            <div className="relative mt-4 rounded-2xl overflow-hidden border border-gray-100">
              {preview.type === 'video' ? <video src={preview.url} controls className="w-full max-h-80 object-contain bg-black rounded-2xl" /> : <img src={preview.url} alt="" className="w-full max-h-80 object-contain bg-gray-50 rounded-2xl" />}
              <button onClick={() => { setMedia(null); setPreview(null); }} className="absolute top-3 right-3 w-8 h-8 bg-black/60 text-white rounded-xl flex items-center justify-center hover:bg-black/80 transition-colors"><X className="w-4 h-4" /></button>
            </div>
          )}
          {error && <p className="text-red-500 text-sm mt-3 font-medium">{error}</p>}
        </div>

        <div className="p-4 border-t border-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <input type="file" ref={fileRef} onChange={handleFile} accept="image/*,video/*" className="hidden" />
            <button onClick={() => fileRef.current?.click()} className="w-10 h-10 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors"><ImagePlus className="w-5 h-5" /></button>
            <button onClick={() => fileRef.current?.click()} className="w-10 h-10 flex items-center justify-center text-blue-500 hover:bg-blue-50 rounded-xl transition-colors"><Video className="w-5 h-5" /></button>
          </div>
          <button onClick={handleSubmit} disabled={loading || (!content.trim() && !media)} className="btn-primary !py-2.5 !px-6 !text-sm !rounded-xl flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Post
          </button>
        </div>
      </div>

      <div className="mt-6 p-5 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100">
        <p className="text-sm font-semibold text-emerald-800 flex items-center gap-2"><FileText className="w-4 h-4" /> Community Guidelines</p>
        <p className="text-xs text-emerald-600 mt-1.5 leading-relaxed">Share beneficial Islamic knowledge, respectful discussions, and constructive content. Keep posts aligned with Quran and Sunnah.</p>
      </div>
    </div>
  );
}
