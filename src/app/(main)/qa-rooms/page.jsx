'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { apiCall, getAvatarUrl, formatTime } from '@/lib/utils';
import { MessageSquare, Plus, Send, ArrowLeft, Users, Loader2, X, Lock, Globe, Award, Sparkles } from 'lucide-react';

export default function QARoomsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [roomForm, setRoomForm] = useState({ topic: '', description: '', is_private: false });
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => { fetchRooms(); }, []);

  const fetchRooms = async () => {
    try { const d = await apiCall('/api/qa-rooms'); setRooms(d || []); } catch {} setLoading(false);
  };

  const joinRoom = async (room) => {
    setActiveRoom(room); setMsgLoading(true);
    try { const d = await apiCall(`/api/qa-rooms/${room.id}/messages`); setMessages(d || []); } catch {} setMsgLoading(false);
    socket?.emit('qa:join', { roomId: room.id });
  };

  const leaveRoom = () => {
    if (activeRoom) socket?.emit('qa:leave', { roomId: activeRoom.id });
    setActiveRoom(null); setMessages([]);
  };

  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => setMessages(prev => [...prev, msg]);
    socket.on('qa_message', handler);
    return () => socket.off('qa_message', handler);
  }, [socket]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeRoom) return;
    try {
      const msg = await apiCall(`/api/qa-rooms/${activeRoom.id}/messages`, { method: 'POST', body: JSON.stringify({ content: newMsg }) });
      setNewMsg('');
    } catch {}
  };

  const createRoom = async () => {
    if (!roomForm.topic.trim()) return;
    setCreateLoading(true);
    try {
      await apiCall('/api/qa-rooms', { method: 'POST', body: JSON.stringify({ title: roomForm.topic, topic: roomForm.topic, description: roomForm.description, join_mode: roomForm.is_private ? 'approval' : 'open', capacity: 50 }) });
      setShowCreate(false); setRoomForm({ topic: '', description: '', is_private: false }); fetchRooms();
    } catch {} setCreateLoading(false);
  };

  if (loading) return <div className="flex justify-center py-20"><div className="relative"><div className="w-12 h-12 border-4 border-emerald-100 rounded-full" /><div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" /></div></div>;

  // Active room chat view
  if (activeRoom) return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden" style={{ height: 'calc(100vh - 180px)' }}>
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <button onClick={leaveRoom} className="w-9 h-9 flex items-center justify-center bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"><ArrowLeft className="w-4 h-4" /></button>
          <div className="flex-1 min-w-0"><p className="font-bold text-gray-900 truncate">{activeRoom.topic || activeRoom.title}</p><p className="text-xs text-gray-400">{activeRoom.join_mode === 'approval' ? <Lock className="w-3 h-3 inline" /> : <Globe className="w-3 h-3 inline" />} {activeRoom.join_mode === 'approval' ? 'Private' : 'Public'}</p></div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ height: 'calc(100% - 140px)' }}>
          {msgLoading ? <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-emerald-500 animate-spin" /></div> : messages.length === 0 ? <div className="text-center py-10 text-gray-400 text-sm">No messages yet. Start the discussion!</div> : messages.map((msg, i) => {
            const isOwn = (msg.user_id || msg.sender_id) === user?.id;
            return (
              <div key={msg.id || i} className={`flex gap-2.5 ${isOwn ? 'flex-row-reverse' : ''}`}>
                <img src={getAvatarUrl(msg.sender_avatar || msg.avatar)} alt="" className="w-8 h-8 rounded-xl object-cover flex-shrink-0" />
                <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-1.5 mb-0.5"><span className={`text-xs font-semibold ${isOwn ? 'text-emerald-600' : 'text-gray-700'}`}>{msg.sender_name || msg.name}</span>{msg.sender_role === 'scholar' && <Award className="w-3 h-3 text-amber-500" />}</div>
                  <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isOwn ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-tr-md' : 'bg-gray-100 text-gray-800 rounded-tl-md'}`}>{msg.content}</div>
                  <p className={`text-[10px] text-gray-400 mt-1 ${isOwn ? 'text-right' : ''}`}>{formatTime(msg.created_at)}</p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 border-t border-gray-100 flex items-center gap-2">
          <input value={newMsg} onChange={e => setNewMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder="Type your message..." className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
          <button onClick={sendMessage} disabled={!newMsg.trim()} className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-xl flex items-center justify-center hover:shadow-lg transition-all disabled:opacity-40"><Send className="w-4 h-4" /></button>
        </div>
      </div>
    </div>
  );

  // Room list view
  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2"><Sparkles className="w-6 h-6 text-amber-500" /> Q&A Rooms</h1>
          <p className="text-sm text-gray-500 mt-0.5">Ask scholars, discuss, and learn together</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary !py-2.5 !px-4 !text-sm !rounded-xl flex items-center gap-1.5"><Plus className="w-4 h-4" /> Create</button>
      </div>

      {rooms.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-4"><MessageSquare className="w-8 h-8 text-emerald-300" /></div>
          <p className="font-bold text-gray-700">No Q&A rooms yet</p>
          <p className="text-sm text-gray-400 mt-1">Be the first to create a discussion room</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rooms.map(room => (
            <button key={room.id} onClick={() => joinRoom(room)} className="w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-all text-left group">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform"><MessageSquare className="w-5 h-5 text-white" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><p className="font-bold text-gray-900 group-hover:text-emerald-600 transition-colors">{room.topic || room.title}</p>{room.join_mode === 'approval' ? <Lock className="w-3.5 h-3.5 text-gray-400" /> : <Globe className="w-3.5 h-3.5 text-emerald-500" />}</div>
                  {room.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{room.description}</p>}
                  <div className="flex items-center gap-3 mt-2.5">
                    <span className="text-xs text-gray-400 flex items-center gap-1"><Users className="w-3 h-3" />{room.member_count || 0} members</span>
                    <span className="text-xs text-gray-400">{formatTime(room.created_at)}</span>
                    {room.host_name && <span className="text-xs text-emerald-600 font-medium">by {room.host_name}</span>}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5"><h2 className="font-extrabold text-lg text-gray-900">Create Q&A Room</h2><button onClick={() => setShowCreate(false)} className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-xl hover:bg-gray-200"><X className="w-4 h-4" /></button></div>
            <div className="space-y-4">
              <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Topic</label><input value={roomForm.topic} onChange={e => setRoomForm(p => ({ ...p, topic: e.target.value }))} placeholder="e.g., Fiqh of Prayer" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" /></div>
              <div><label className="text-sm font-semibold text-gray-700 mb-1.5 block">Description</label><textarea value={roomForm.description} onChange={e => setRoomForm(p => ({ ...p, description: e.target.value }))} placeholder="What will be discussed..." rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 resize-none" /></div>
              <label className="flex items-center gap-3 cursor-pointer"><div className={`w-10 h-6 rounded-full transition-colors ${roomForm.is_private ? 'bg-emerald-500' : 'bg-gray-300'} relative`} onClick={() => setRoomForm(p => ({ ...p, is_private: !p.is_private }))}><div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${roomForm.is_private ? 'translate-x-5' : 'translate-x-1'}`} /></div><span className="text-sm font-medium text-gray-700">Private Room</span></label>
            </div>
            <div className="flex gap-2 mt-6"><button onClick={() => setShowCreate(false)} className="btn-secondary flex-1 !rounded-xl">Cancel</button><button onClick={createRoom} disabled={createLoading || !roomForm.topic.trim()} className="btn-primary flex-1 !rounded-xl flex items-center justify-center gap-2">{createLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
