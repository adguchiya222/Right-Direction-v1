'use client';
import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { apiCall, getAvatarUrl } from '@/lib/utils';
import Link from 'next/link';

export default function LikesModal({ postId, onClose }) {
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiCall(`/api/posts/${postId}/likes`)
      .then(data => setLikes(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [postId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-sm max-h-[60vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-gray-900">Likes</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto max-h-[50vh] p-2">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary-500" /></div>
          ) : likes.length === 0 ? (
            <p className="text-center py-8 text-gray-400 text-sm">No likes yet</p>
          ) : (
            likes.map(u => (
              <Link key={u.id} href={`/profile/${u.id}`} onClick={onClose}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <img src={getAvatarUrl(u.avatar)} alt="" className="w-10 h-10 rounded-full object-cover" />
                <div>
                  <p className="font-medium text-sm text-gray-900">{u.name}</p>
                  <p className="text-xs text-gray-400">{u.role}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
