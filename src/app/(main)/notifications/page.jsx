'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { apiCall, getAvatarUrl, formatTime } from '@/lib/utils';
import Link from 'next/link';
import { Bell, Heart, MessageCircle, UserPlus, CheckCheck, Trash2, Loader2, Award } from 'lucide-react';

const iconMap = {
  like: { icon: Heart, bg: 'bg-red-50', color: 'text-red-500' },
  comment: { icon: MessageCircle, bg: 'bg-emerald-50', color: 'text-emerald-500' },
  connection_request: { icon: UserPlus, bg: 'bg-blue-50', color: 'text-blue-500' },
  connection_accepted: { icon: UserPlus, bg: 'bg-amber-50', color: 'text-amber-500' },
  message: { icon: MessageCircle, bg: 'bg-purple-50', color: 'text-purple-500' },
};

const notifText = {
  like: 'liked your post',
  comment: 'commented on your post',
  connection_request: 'sent you a connection request',
  connection_accepted: 'accepted your connection request',
  message: 'sent you a message',
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try { const data = await apiCall('/api/notifications'); setNotifications(data || []); } catch {} setLoading(false);
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);
  useEffect(() => {
    if (!socket) return;
    const handler = (n) => {
      // ignore chat message notifications (messages appear in Messages section only)
      if (n.type === 'message') return;
      setNotifications(prev => [n, ...prev]);
    };
    socket.on('notification', handler);
    return () => socket.off('notification', handler);
  }, [socket]);

  const markAllRead = async () => {
    try { await apiCall('/api/notifications/read-all', { method: 'PUT' }); setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 }))); } catch {}
  };

  const deleteNotification = async (id) => {
    try { await apiCall(`/api/notifications/${id}`, { method: 'DELETE' }); setNotifications(prev => prev.filter(n => n.id !== id)); } catch {}
  };

  const unread = notifications.filter(n => !n.is_read).length;

  const getLink = (n) => {
    if (n.type === 'like' || n.type === 'comment') return n.reference_id ? `/feed` : '#';
    if (n.type === 'connection_request') return `/connections`;
    if (n.type === 'connection_accepted') return `/profile/${n.from_user_id}`;
    if (n.type === 'message') return `/messages?user=${n.from_user_id}`;
    return '#';
  };

  if (loading) return <div className="flex justify-center py-20"><div className="relative"><div className="w-12 h-12 border-4 border-emerald-100 rounded-full" /><div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" /></div></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Notifications</h1>
          {unread > 0 && <p className="text-sm text-gray-500 mt-0.5">{unread} unread</p>}
        </div>
        {unread > 0 && <button onClick={markAllRead} className="btn-secondary !py-2 !px-4 !text-xs !rounded-xl flex items-center gap-1.5"><CheckCheck className="w-3.5 h-3.5" /> Mark all read</button>}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-4"><Bell className="w-8 h-8 text-emerald-300" /></div>
          <p className="font-bold text-gray-700">No notifications yet</p>
          <p className="text-sm text-gray-400 mt-1">We&apos;ll notify you when something happens</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const cfg = iconMap[n.type] || iconMap.like;
            const Icon = cfg.icon;
            return (
              <Link key={n.id} href={getLink(n)} className={`block bg-white rounded-2xl shadow-sm border p-4 hover:shadow-md transition-all ${!n.is_read ? 'border-emerald-200 bg-emerald-50/30' : 'border-gray-100'}`}>
                <div className="flex items-start gap-3.5">
                  <div className="relative flex-shrink-0">
                    <img src={getAvatarUrl(n.from_avatar)} alt="" className="w-12 h-12 rounded-2xl object-cover" />
                    <div className={`absolute -bottom-1 -right-1 w-6 h-6 ${cfg.bg} rounded-lg flex items-center justify-center border-2 border-white`}><Icon className={`w-3 h-3 ${cfg.color}`} /></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800"><span className="font-bold">{n.from_name}</span> {notifText[n.type] || n.type.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatTime(n.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!n.is_read && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />}
                    <button onClick={(e) => { e.preventDefault(); deleteNotification(n.id); }} className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
