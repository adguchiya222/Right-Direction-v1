'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { apiCall, getAvatarUrl, formatTime } from '@/lib/utils';
import PostCard from '@/components/PostCard';
import { Lock, MapPin, BookOpen, GraduationCap, UserPlus, UserCheck, UserX, MessageCircle, Loader2, Settings, Calendar, Award } from 'lucide-react';
import Link from 'next/link';

export default function ProfilePage() {
  const { id } = useParams();
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connLoading, setConnLoading] = useState(false);
  const isOwn = authUser?.id === parseInt(id);

  useEffect(() => {
    Promise.all([
      apiCall(`/api/users/${id}`),
      apiCall(`/api/posts?user_id=${id}`).catch(() => []),
    ]).then(([profileData, postsData]) => { setProfile(profileData); setPosts(postsData);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const handleConnect = async () => {
    setConnLoading(true);
    try {
      await apiCall('/api/connections', { method: 'POST', body: JSON.stringify({ receiver_id: parseInt(id) }) });
      setProfile(p => ({ ...p, connection_status: { status: 'pending', isRequester: true } }));
    } catch {} setConnLoading(false);
  };

  const handleConnectionAction = async (action) => {
    setConnLoading(true);
    try {
      await apiCall(`/api/connections/${id}`, { method: 'PUT', body: JSON.stringify({ action }) });
      if (action === 'accept') setProfile(p => ({ ...p, connection_status: { status: 'accepted' } }));
      else setProfile(p => ({ ...p, connection_status: null }));
    } catch {} setConnLoading(false);
  };

  if (loading) return <div className="flex justify-center py-20"><div className="relative"><div className="w-12 h-12 border-4 border-emerald-100 rounded-full" /><div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" /></div></div>;
  if (!profile) return <div className="text-center py-20 text-gray-500">User not found</div>;

  const isConnected = profile.connection_status?.status === 'accepted';
  const isPending = profile.connection_status?.status === 'pending';
  const isReceivedRequest = isPending && !profile.connection_status?.isRequester;

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 shadow-lg shadow-emerald-600/20 mb-16">
        <div className="h-44 sm:h-56 relative">
          {profile.cover_photo ? <img src={`/api/uploads/${profile.cover_photo}`} alt="" className="w-full h-full object-cover" /> :
          <><div className="absolute inset-0 islamic-pattern opacity-30" /><div className="absolute top-4 right-6 text-white/20 text-5xl">☪</div></>}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        </div>
        <div className="absolute -bottom-14 left-6 sm:left-8">
          <div className="relative">
            <img src={getAvatarUrl(profile.avatar)} alt="" className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl object-cover border-4 border-white shadow-xl" />
            {profile.role === 'scholar' && <div className="absolute -bottom-2 -right-2 w-9 h-9 bg-gradient-to-br from-amber-400 to-amber-500 rounded-xl flex items-center justify-center shadow-lg border-2 border-white"><Award className="w-5 h-5 text-white" /></div>}
          </div>
        </div>
      </div>

      <div className="px-2 sm:px-4">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2.5"><h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">{profile.name}</h1>{profile.is_profile_locked && <Lock className="w-4 h-4 text-gray-400" />}</div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`badge ${profile.role === 'scholar' ? 'badge-gold' : 'badge-green'}`}>{profile.role === 'scholar' ? <Award className="w-3 h-3" /> : <BookOpen className="w-3 h-3" />}{profile.role}</span>
              {(profile.city || profile.country) && <span className="flex items-center gap-1 text-xs text-gray-500"><MapPin className="w-3 h-3" /> {[profile.city, profile.state, profile.country].filter(Boolean).join(', ')}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isOwn ? <Link href="/settings" className="btn-secondary !py-2.5 !px-5 !text-sm flex items-center gap-2 !rounded-xl"><Settings className="w-4 h-4" /> Edit Profile</Link> : <>
              {!profile.connection_status && <button onClick={handleConnect} disabled={connLoading} className="btn-primary !py-2.5 !px-5 !text-sm flex items-center gap-2 !rounded-xl">{connLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Connect</button>}
              {isReceivedRequest && <div className="flex gap-2"><button onClick={() => handleConnectionAction('accept')} className="btn-primary !py-2.5 !px-4 !text-sm !rounded-xl"><UserCheck className="w-4 h-4" /></button><button onClick={() => handleConnectionAction('reject')} className="btn-secondary !py-2.5 !px-4 !text-sm !rounded-xl"><UserX className="w-4 h-4" /></button></div>}
              {isPending && profile.connection_status?.isRequester && <button disabled className="btn-secondary !py-2.5 !px-5 !text-sm opacity-60 !rounded-xl">Pending...</button>}
              {isConnected && <Link href={`/messages?user=${id}`} className="btn-primary !py-2.5 !px-5 !text-sm flex items-center gap-2 !rounded-xl"><MessageCircle className="w-4 h-4" /> Message</Link>}
            </>}
          </div>
        </div>
        {profile.bio && <p className="text-gray-700 mt-4 text-[15px] leading-relaxed">{profile.bio}</p>}
        {profile.role === 'scholar' && !profile.locked && <div className="flex flex-wrap gap-2 mt-4">{profile.qualification && <span className="badge badge-gold"><GraduationCap className="w-3 h-3" /> {profile.qualification}</span>}{profile.expertise_field && <span className="badge badge-green"><BookOpen className="w-3 h-3" /> {profile.expertise_field}</span>}</div>}
        {profile.description && !profile.locked && <p className="text-sm text-gray-600 mt-3 leading-relaxed">{profile.description}</p>}
        <div className="flex gap-8 mt-6 py-5 border-t border-gray-100">
          <div className="text-center"><p className="font-extrabold text-xl text-gray-900">{profile.post_count || 0}</p><p className="text-xs text-gray-500 font-medium mt-0.5">Posts</p></div>
          <div className="text-center"><p className="font-extrabold text-xl text-gray-900">{profile.connection_count || 0}</p><p className="text-xs text-gray-500 font-medium mt-0.5">Connections</p></div>
          <div className="flex items-center text-xs text-gray-400 gap-1.5"><Calendar className="w-3.5 h-3.5" />Joined {formatTime(profile.created_at)}</div>
        </div>
        {profile.locked && !isOwn && <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-10 text-center mt-6"><div className="w-16 h-16 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-4"><Lock className="w-8 h-8 text-gray-300" /></div><p className="font-bold text-gray-700">This profile is private</p><p className="text-sm text-gray-400 mt-1.5">Connect with {profile.name} to see their posts</p></div>}
        {!profile.locked && <div className="mt-6 space-y-5"><h3 className="font-bold text-gray-900 text-lg">Posts</h3>{posts.length === 0 ? <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-10 text-center"><p className="text-gray-400">No posts yet</p></div> : posts.map(post => <PostCard key={post.id} post={post} onDelete={(pid) => setPosts(prev => prev.filter(p => p.id !== pid))} />)}</div>}
      </div>
    </div>
  );
}
