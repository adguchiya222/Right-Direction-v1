'use client';
import { useState, useEffect } from 'react';
import { X, Loader2, Send } from 'lucide-react';
import { apiCall, getAvatarUrl } from '@/lib/utils';

export default function ShareModal({ postId, onClose }) {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(null);
  const [shared, setShared] = useState(new Set());

  useEffect(() => {
    apiCall('/api/connections')
      .then(data => setConnections(data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleShare = async (userId) => {
    setSharing(userId);
    try {
      await apiCall('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          receiver_id: userId,
          content: '',
          reference_post_id: postId,
        }),
      });
      setShared(prev => new Set([...prev, userId]));
    } catch {}
    setSharing(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm max-h-[60vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-gray-900">Share with</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto max-h-[50vh] p-2">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary-500" /></div>
          ) : connections.length === 0 ? (
            <p className="text-center py-8 text-gray-400 text-sm">No connections to share with</p>
          ) : (
            connections.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <img src={getAvatarUrl(c.avatar)} alt="" className="w-10 h-10 rounded-full object-cover" />
                  <p className="font-medium text-sm text-gray-900">{c.name}</p>
                </div>
                {shared.has(c.id) ? (
                  <span className="text-xs text-green-600 font-medium">Sent ✓</span>
                ) : (
                  <button onClick={() => handleShare(c.id)} disabled={sharing === c.id}
                    className="p-2 rounded-full bg-primary-50 text-primary-600 hover:bg-primary-100 transition-colors">
                    {sharing === c.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
