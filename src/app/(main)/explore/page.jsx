'use client';
import { useState, useEffect } from 'react';
import { apiCall, getAvatarUrl } from '@/lib/utils';
import Link from 'next/link';
import { Search, Users, Award, BookOpen, Loader2, MapPin, TrendingUp, Sparkles } from 'lucide-react';

export default function ExplorePage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    apiCall('/api/users/search?q=').then(d => setUsers(d || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const doSearch = async () => {
    setLoading(true);
    try { const d = await apiCall(`/api/users/search?q=${encodeURIComponent(search)}`); setUsers(d || []); } catch {} setLoading(false);
  };

  useEffect(() => { const t = setTimeout(doSearch, 400); return () => clearTimeout(t); }, [search]);

  const filtered = filter === 'all' ? users : users.filter(u => u.role === filter);

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2"><Sparkles className="w-6 h-6 text-amber-500" /> Explore</h1>
        <p className="text-sm text-gray-500 mt-1">Discover scholars and learners in the community</p>
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, expertise..." className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-2xl text-sm shadow-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 outline-none" />
      </div>

      <div className="flex gap-2 mb-6">
        {[{ key: 'all', label: 'All', icon: Users }, { key: 'scholar', label: 'Scholars', icon: Award }, { key: 'learner', label: 'Learners', icon: BookOpen }].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)} className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${filter === f.key ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            <f.icon className="w-3.5 h-3.5" /> {f.label}
          </button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="relative"><div className="w-12 h-12 border-4 border-emerald-100 rounded-full" /><div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" /></div></div>
       : filtered.length === 0 ? <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-12 text-center"><div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-4"><Search className="w-8 h-8 text-emerald-300" /></div><p className="font-bold text-gray-700">No users found</p><p className="text-sm text-gray-400 mt-1">Try a different search term</p></div>
       : <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map(person => (
          <Link key={person.id} href={`/profile/${person.id}`} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-all group">
            <div className="flex items-center gap-3.5">
              <div className="relative flex-shrink-0">
                <img src={getAvatarUrl(person.avatar)} alt="" className="w-14 h-14 rounded-2xl object-cover group-hover:scale-105 transition-transform" />
                {person.role === 'scholar' && <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-amber-400 to-amber-500 rounded-lg flex items-center justify-center border-2 border-white"><Award className="w-3 h-3 text-white" /></div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900 group-hover:text-emerald-600 transition-colors truncate">{person.name}</p>
                <span className={`badge text-[10px] mt-1 ${person.role === 'scholar' ? 'badge-gold' : 'badge-green'}`}>{person.role === 'scholar' ? <Award className="w-2.5 h-2.5" /> : <BookOpen className="w-2.5 h-2.5" />}{person.role}</span>
                {person.bio && <p className="text-xs text-gray-400 mt-1.5 line-clamp-1">{person.bio}</p>}
              </div>
            </div>
            {(person.expertise_field || person.city) && <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-50">{person.expertise_field && <span className="text-[11px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-medium">{person.expertise_field}</span>}{person.city && <span className="text-[11px] text-gray-400 flex items-center gap-1"><MapPin className="w-2.5 h-2.5" />{person.city}</span>}</div>}
          </Link>
        ))}
      </div>}
    </div>
  );
}
