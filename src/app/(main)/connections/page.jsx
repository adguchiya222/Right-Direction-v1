'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiCall, getAvatarUrl } from '@/lib/utils';
import Link from 'next/link';
import { Users, UserPlus, UserCheck, UserX, Search, Loader2, Award, MessageCircle } from 'lucide-react';

export default function ConnectionsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('connections');
  const [connections, setConnections] = useState([]);
  const [pending, setPending] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [c, p, s] = await Promise.all([
        apiCall('/api/connections'),
        apiCall('/api/connections?tab=received'),
        apiCall('/api/connections?tab=suggestions'),
      ]);
      setConnections(c || []); setPending(p || []); setSuggestions(s || []);
    } catch {} setLoading(false);
  };

  const handleAction = async (userId, action, type = 'response') => {
    setActionLoading(userId);
    try {
      if (type === 'send') {
        await apiCall('/api/connections', { method: 'POST', body: JSON.stringify({ receiver_id: userId }) });
        setSuggestions(prev => prev.filter(s => s.id !== userId));
        fetchAll();
      } else {
        await apiCall(`/api/connections/${userId}`, { method: 'PUT', body: JSON.stringify({ action }) });
        fetchAll();
      }
    } catch {} setActionLoading(null);
  };

  const handleRemove = async (userId) => {
    setActionLoading(userId);
    try { await apiCall(`/api/connections/${userId}`, { method: 'DELETE' }); fetchAll(); } catch {} setActionLoading(null);
  };

  const tabs = [
    { key: 'connections', label: 'My Network', icon: Users, count: connections.length },
    { key: 'pending', label: 'Requests', icon: UserPlus, count: pending.length },
    { key: 'suggestions', label: 'Discover', icon: UserCheck, count: suggestions.length },
  ];

  const filtered = (tab === 'connections' ? connections : tab === 'pending' ? pending : suggestions)
    .filter(u => !search || u.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Connections</h1>
        <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 outline-none w-44 sm:w-56" /></div>
      </div>

      <div className="bg-gray-50 rounded-2xl p-1.5 flex gap-1 mb-6">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === t.key ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            <t.icon className="w-4 h-4" /><span className="hidden sm:inline">{t.label}</span>
            {t.count > 0 && <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${tab === t.key ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'}`}>{t.count}</span>}
          </button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="relative"><div className="w-12 h-12 border-4 border-emerald-100 rounded-full" /><div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" /></div></div>
       : filtered.length === 0 ? <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-12 text-center"><div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-4"><Users className="w-8 h-8 text-emerald-300" /></div><p className="font-bold text-gray-700">{search ? 'No results found' : tab === 'connections' ? 'No connections yet' : tab === 'pending' ? 'No pending requests' : 'No suggestions'}</p><p className="text-sm text-gray-400 mt-1">Start connecting with the Muslim community</p></div>
       : <div className="space-y-3">
        {filtered.map(person => (
          <div key={person.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-4 hover:shadow-md transition-all">
            <Link href={`/profile/${person.id}`} className="relative flex-shrink-0">
              <img src={getAvatarUrl(person.avatar)} alt="" className="w-14 h-14 rounded-2xl object-cover" />
              {person.role === 'scholar' && <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-amber-400 to-amber-500 rounded-lg flex items-center justify-center border-2 border-white"><Award className="w-3 h-3 text-white" /></div>}
            </Link>
            <div className="flex-1 min-w-0">
              <Link href={`/profile/${person.id}`} className="font-bold text-gray-900 hover:text-emerald-600 transition-colors">{person.name}</Link>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`badge text-[10px] ${person.role === 'scholar' ? 'badge-gold' : 'badge-green'}`}>{person.role}</span>
                {person.bio && <p className="text-xs text-gray-400 truncate">{person.bio}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {tab === 'connections' && <>
                <Link href={`/messages?user=${person.id}`} className="w-9 h-9 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-colors"><MessageCircle className="w-4 h-4" /></Link>
                <button onClick={() => handleRemove(person.id)} className="w-9 h-9 flex items-center justify-center bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors">{actionLoading === person.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX className="w-4 h-4" />}</button>
              </>}
              {tab === 'pending' && <>
                <button onClick={() => handleAction(person.id, 'accept')} className="btn-primary !py-2 !px-4 !text-xs !rounded-xl flex items-center gap-1.5">{actionLoading === person.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />} Accept</button>
                <button onClick={() => handleAction(person.id, 'reject')} className="btn-secondary !py-2 !px-4 !text-xs !rounded-xl"><UserX className="w-3.5 h-3.5" /></button>
              </>}
              {tab === 'suggestions' && <button onClick={() => handleAction(person.id, null, 'send')} className="btn-primary !py-2 !px-4 !text-xs !rounded-xl flex items-center gap-1.5">{actionLoading === person.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />} Connect</button>}
            </div>
          </div>
        ))}
      </div>}
    </div>
  );
}
