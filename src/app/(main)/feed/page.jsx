'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiCall } from '@/lib/utils';
import PostCard from '@/components/PostCard';
import IslamicVerse from '@/components/IslamicVerse';
import PrayerTimes from '@/components/PrayerTimes';
import { Loader2, PlusSquare, TrendingUp, BookOpen, Users, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function FeedPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchPosts = useCallback(async (p = 1) => {
    try {
      const data = await apiCall(`/api/posts?page=${p}&limit=10`);
      if (p === 1) setPosts(data);
      else setPosts(prev => [...prev, ...data]);
      setHasMore(data.length === 10);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchPosts(next);
  };

  const handleDelete = (id) => setPosts(prev => prev.filter(p => p.id !== id));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 py-5">
      {/* Left sidebar */}
      <div className="hidden lg:block lg:col-span-3 space-y-5">
        {/* Welcome card */}
        <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-700 rounded-3xl p-5 text-white relative overflow-hidden shadow-lg shadow-emerald-700/20">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative">
            <p className="text-emerald-200 text-sm font-medium">Assalamu Alaikum,</p>
            <p className="text-xl font-bold mt-1">{user?.name?.split(' ')[0]} 👋</p>
            <p className="text-emerald-200/80 text-xs mt-2">Continue your journey of knowledge and faith</p>
          </div>
        </div>

        <IslamicVerse />
        <PrayerTimes />
      </div>

      {/* Main feed */}
      <div className="lg:col-span-6 space-y-5">
        {/* Mobile widgets */}
        <div className="lg:hidden space-y-4">
          <IslamicVerse />
        </div>

        {/* Create post CTA */}
        <Link href="/create-post" className="block group">
          <div className="bg-white rounded-3xl shadow-md shadow-gray-200/50 border border-gray-100/80 p-5 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl flex items-center justify-center group-hover:from-emerald-100 group-hover:to-teal-100 transition-colors">
                <PlusSquare className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-sm">Share your thoughts with the community...</p>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
                <Sparkles className="w-4 h-4 text-emerald-500 group-hover:text-white transition-colors" />
              </div>
            </div>
          </div>
        </Link>

        {/* Mobile prayer times */}
        <div className="lg:hidden">
          <PrayerTimes />
        </div>

        {/* Posts */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="relative">
              <div className="w-12 h-12 border-4 border-emerald-100 rounded-full" />
              <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" />
            </div>
            <p className="text-gray-400 text-sm">Loading feed...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-md border border-gray-100/80 p-16 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-50 to-yellow-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">🌙</span>
            </div>
            <p className="text-gray-700 font-bold text-lg">No posts yet</p>
            <p className="text-gray-400 text-sm mt-2">Be the first to share something with the community!</p>
            <Link href="/create-post" className="inline-flex items-center gap-2 mt-5 btn-primary !py-3 !px-6 !text-sm">
              <PlusSquare className="w-4 h-4" /> Create First Post
            </Link>
          </div>
        ) : (
          <>
            {posts.map(post => (
              <PostCard key={post.id} post={post} onDelete={handleDelete} />
            ))}
            {hasMore && (
              <button onClick={loadMore} className="w-full py-4 rounded-3xl border-2 border-gray-200 text-gray-500 font-semibold hover:bg-white hover:border-emerald-200 hover:text-emerald-600 transition-all duration-300">
                Load More Posts
              </button>
            )}
          </>
        )}
      </div>

      {/* Right sidebar */}
      <div className="hidden lg:block lg:col-span-3 space-y-5">
        <div className="bg-white rounded-3xl shadow-md shadow-gray-200/50 border border-gray-100/80 p-5">
          <h3 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Quick Links
          </h3>
          <div className="space-y-1.5">
            {[
              { href: '/connections', label: 'Find Scholars', icon: Users, desc: 'Connect with knowledgeable people', color: 'emerald' },
              { href: '/qa-rooms', label: 'Q&A Rooms', icon: BookOpen, desc: 'Join Islamic discussions', color: 'amber' },
              { href: '/explore', label: 'Explore Posts', icon: TrendingUp, desc: 'Discover trending content', color: 'blue' },
            ].map(link => (
              <Link key={link.href} href={link.href} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-gray-50 transition-all duration-200 group">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  link.color === 'emerald' ? 'bg-emerald-50 group-hover:bg-emerald-100' :
                  link.color === 'amber' ? 'bg-amber-50 group-hover:bg-amber-100' :
                  'bg-blue-50 group-hover:bg-blue-100'
                }`}>
                  <link.icon className={`w-4.5 h-4.5 ${
                    link.color === 'emerald' ? 'text-emerald-600' :
                    link.color === 'amber' ? 'text-amber-600' :
                    'text-blue-600'
                  }`} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{link.label}</p>
                  <p className="text-xs text-gray-400">{link.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
