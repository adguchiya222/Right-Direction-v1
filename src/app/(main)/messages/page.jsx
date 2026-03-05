'use client';
import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { apiCall, getAvatarUrl, formatMessageTime } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Send, Paperclip, Loader2, Phone, VideoIcon, Search, MessageCircle, Users, UserPlus } from 'lucide-react';
import Link from 'next/link';

function ConversationList({ conversations, connections, selectedId, onSelect, onlineUsers }) {
  const [search, setSearch] = useState('');
  const [showConnections, setShowConnections] = useState(false);

  const filteredConvos = conversations.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()));
  const convoIds = new Set(conversations.map(c => c.id));
  const newConnections = connections.filter(c => !convoIds.has(c.id));
  const filteredConnections = newConnections.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="h-full flex flex-col">
      <div className="p-5 pb-4">
        <h1 className="text-xl font-extrabold text-gray-900 mb-4 flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-emerald-500" /> Messages
        </h1>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50/80 rounded-2xl pl-11 pr-4 py-3 text-sm outline-none focus:bg-white focus:ring-3 focus:ring-emerald-500/15 border-2 border-transparent focus:border-emerald-200 transition-all" placeholder="Search conversations..." />
        </div>
      </div>

      {newConnections.length > 0 && (
        <div className="px-4 pb-3 flex gap-2">
          <button onClick={() => setShowConnections(false)}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${!showConnections ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}>
            Chats {conversations.length > 0 && `(${conversations.length})`}
          </button>
          <button onClick={() => setShowConnections(true)}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${showConnections ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}>
            <UserPlus className="w-3 h-3" /> New Chat
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-2">
        {!showConnections ? (
          filteredConvos.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-3">
                <MessageCircle className="w-7 h-7 text-gray-300" />
              </div>
              <p className="text-gray-400 text-sm font-medium">No conversations yet</p>
              {newConnections.length > 0 && (
                <button onClick={() => setShowConnections(true)}
                  className="mt-3 text-emerald-600 text-sm font-bold hover:text-emerald-700 flex items-center gap-1.5 mx-auto">
                  <UserPlus className="w-4 h-4" /> Start a new chat
                </button>
              )}
              {newConnections.length === 0 && connections.length === 0 && (
                <Link href="/connections" className="mt-3 inline-flex items-center gap-1.5 text-emerald-600 text-sm font-bold hover:text-emerald-700">
                  <Users className="w-4 h-4" /> Find connections first
                </Link>
              )}
            </div>
          ) : (
            filteredConvos.map(c => (
              <button key={c.id} onClick={() => onSelect(c)}
                className={`w-full flex items-center gap-3.5 p-3.5 rounded-2xl transition-all duration-200 mb-1 ${
                  selectedId === c.id ? 'bg-emerald-50 shadow-sm' : 'hover:bg-gray-50'
                }`}>
                <div className="relative flex-shrink-0">
                  <img src={getAvatarUrl(c.avatar)} alt="" className="w-12 h-12 rounded-xl object-cover" />
                  {onlineUsers.has(c.id) && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 border-2 border-white rounded-full" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <p className={`font-bold text-sm truncate ${selectedId === c.id ? 'text-emerald-800' : 'text-gray-900'}`}>{c.name}</p>
                    {c.last_message_time && <span className="text-[10px] text-gray-400 flex-shrink-0 ml-2">{formatMessageTime(c.last_message_time)}</span>}
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    {c.last_media_type ? `📎 ${c.last_media_type}` : c.last_message || 'Start chatting!'}
                  </p>
                </div>
                {c.unread_count > 0 && (
                  <span className="w-5 h-5 bg-emerald-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center flex-shrink-0">
                    {c.unread_count}
                  </span>
                )}
              </button>
            ))
          )
        ) : (
          filteredConnections.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 text-sm">
                {search ? 'No connections match your search' : 'All connections have conversations'}
              </p>
            </div>
          ) : (
            filteredConnections.map(c => (
              <button key={c.id} onClick={() => { onSelect({ id: c.id, name: c.name, avatar: c.avatar, role: c.role }); setShowConnections(false); }}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl hover:bg-emerald-50 transition-all duration-200 mb-1">
                <div className="relative flex-shrink-0">
                  <img src={getAvatarUrl(c.avatar)} alt="" className="w-12 h-12 rounded-xl object-cover" />
                  {onlineUsers.has(c.id) && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 border-2 border-white rounded-full" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="font-bold text-sm text-gray-900 truncate">{c.name}</p>
                  <p className="text-xs text-gray-400 capitalize">{c.role || 'User'}</p>
                </div>
                <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                </div>
              </button>
            ))
          )
        )}
      </div>
    </div>
  );
}

function ChatWindow({ chat, onBack }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef();
  const fileRef = useRef();

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    apiCall(`/api/messages?user_id=${chat.id}`)
      .then(data => setMessages(data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [chat.id]);

  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!socket) return;
    const handleMsg = (msg) => { if (msg.sender_id === chat.id) setMessages(prev => [...prev, msg]); };
    const handleTyping = ({ from }) => { if (from === chat.id) setTyping(true); };
    const handleStopTyping = ({ from }) => { if (from === chat.id) setTyping(false); };
    socket.on('new_message', handleMsg);
    socket.on('typing', handleTyping);
    socket.on('stop-typing', handleStopTyping);
    return () => { socket.off('new_message', handleMsg); socket.off('typing', handleTyping); socket.off('stop-typing', handleStopTyping); };
  }, [socket, chat.id]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const msg = await apiCall('/api/messages', { method: 'POST', body: JSON.stringify({ receiver_id: chat.id, content: text.trim() }) });
      setMessages(prev => [...prev, msg]);
      setText('');
      socket?.emit('stop-typing', { to: chat.id });
    } catch {}
    setSending(false);
  };

  const sendMedia = async (file) => {
    const formData = new FormData();
    formData.append('receiver_id', chat.id);
    formData.append('media', file);
    formData.append('content', '');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/messages', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData });
      if (res.ok) { const msg = await res.json(); setMessages(prev => [...prev, msg]); }
    } catch {}
  };

  const handleTypingInput = (val) => {
    setText(val);
    socket?.emit('typing', { to: chat.id });
    if (val.length === 0) socket?.emit('stop-typing', { to: chat.id });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-white/80 backdrop-blur-xl">
        <button onClick={onBack} className="md:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <Link href={`/profile/${chat.id}`} className="flex items-center gap-3 flex-1">
          <div className="relative">
            <img src={getAvatarUrl(chat.avatar)} alt="" className="w-10 h-10 rounded-xl object-cover" />
          </div>
          <div>
            <p className="font-bold text-sm text-gray-900">{chat.name}</p>
            {typing ? (
              <p className="text-xs text-emerald-500 font-medium flex items-center gap-1">
                <span className="flex gap-0.5">
                  <span className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
                typing
              </p>
            ) : (
              <p className="text-xs text-gray-400 capitalize">{chat.role}</p>
            )}
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <button onClick={() => window.dispatchEvent(new CustomEvent('rd:start-call', { detail: { to: chat.id, callType: 'voice', remoteUser: chat } }))}
            className="p-2.5 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"><Phone className="w-5 h-5" /></button>
          <button onClick={() => window.dispatchEvent(new CustomEvent('rd:start-call', { detail: { to: chat.id, callType: 'video', remoteUser: chat } }))}
            className="p-2.5 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"><VideoIcon className="w-5 h-5" /></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ background: 'linear-gradient(180deg, #f8faf9 0%, #f0fdf4 100%)' }}>
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-emerald-400" /></div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-3">
              <span className="text-3xl">💬</span>
            </div>
            <p className="text-gray-500 font-medium text-sm">Start a conversation</p>
            <p className="text-gray-400 text-xs mt-1">Say Assalamu Alaikum! 🌙</p>
          </div>
        ) : messages.map(msg => {
          const mine = msg.sender_id === user.id;
          return (
            <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'} animate-fade-in`}>
              <div className={`max-w-[75%] ${mine ? 'order-1' : ''}`}>
                {msg.media_url && (
                  <div className="mb-1 rounded-2xl overflow-hidden">
                    {msg.media_type === 'image' ? (
                      <img src={`/api/uploads/${msg.media_url}`} alt="" className="max-w-full rounded-2xl shadow-md" />
                    ) : msg.media_type === 'video' ? (
                      <video src={`/api/uploads/${msg.media_url}`} controls className="max-w-full rounded-2xl" />
                    ) : (
                      <a href={`/api/uploads/${msg.media_url}`} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 p-3 bg-gray-100 rounded-2xl text-sm text-emerald-600 hover:underline">
                        <Paperclip className="w-4 h-4" /> Document
                      </a>
                    )}
                  </div>
                )}
                {msg.reference_post_id && msg.ref_post_content && (
                  <Link href="/feed" className="block mb-1 p-3 bg-gray-100 rounded-2xl border border-gray-200 text-sm">
                    <p className="text-xs text-gray-400 mb-1">Shared a post by {msg.ref_post_author}</p>
                    <p className="text-gray-700 line-clamp-2">{msg.ref_post_content}</p>
                  </Link>
                )}
                {msg.content && (
                  <div className={`px-4 py-3 rounded-3xl text-sm leading-relaxed ${
                    mine
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-br-lg shadow-md shadow-emerald-600/20'
                      : 'bg-white text-gray-800 rounded-bl-lg shadow-md shadow-gray-200/50 border border-gray-100'
                  }`}>
                    {msg.content}
                  </div>
                )}
                <p className={`text-[10px] mt-1.5 ${mine ? 'text-right text-gray-400' : 'text-gray-400'}`}>
                  {formatMessageTime(msg.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 bg-white/80 backdrop-blur-xl border-t border-gray-100 flex items-center gap-3">
        <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*,.pdf,.doc,.docx"
          onChange={e => { if (e.target.files[0]) sendMedia(e.target.files[0]); e.target.value = ''; }} />
        <button type="button" onClick={() => fileRef.current?.click()} className="p-2.5 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-colors">
          <Paperclip className="w-5 h-5" />
        </button>
        <input value={text} onChange={e => handleTypingInput(e.target.value)}
          placeholder="Type a message..." className="flex-1 bg-gray-50/80 rounded-2xl px-5 py-3 text-sm outline-none focus:ring-3 focus:ring-emerald-500/15 border-2 border-transparent focus:border-emerald-200 focus:bg-white transition-all" />
        <button type="submit" disabled={!text.trim() || sending}
          className="p-3 bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-xl disabled:opacity-40 hover:shadow-lg hover:shadow-emerald-600/20 transition-all active:scale-95">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

function MessagesContent() {
  const { onlineUsers, socket } = useSocket();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [connections, setConnections] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [loading, setLoading] = useState(true);
  const targetUserId = searchParams.get('user');

  useEffect(() => {
    Promise.all([
      apiCall('/api/messages').catch(() => []),
      apiCall('/api/connections').catch(() => []),
    ]).then(([convos, conns]) => {
      setConversations(convos || []);
      setConnections(conns || []);

      if (targetUserId) {
        const uid = parseInt(targetUserId);
        const existing = (convos || []).find(c => c.id === uid);
        if (existing) {
          setSelectedChat(existing);
        } else {
          const conn = (conns || []).find(c => c.id === uid);
          if (conn) {
            setSelectedChat({ id: conn.id, name: conn.name, avatar: conn.avatar, role: conn.role });
          } else {
            apiCall(`/api/users/${uid}`).then(u => {
              if (u) setSelectedChat({ id: u.id, name: u.name, avatar: u.avatar, role: u.role });
            }).catch(() => {});
          }
        }
      }
    }).finally(() => setLoading(false));
  }, [targetUserId]);

  useEffect(() => {
    if (!socket) return;
    const handleNewMsg = (msg) => {
      setConversations(prev => {
        const exists = prev.find(c => c.id === msg.sender_id);
        if (exists) {
          return prev.map(c =>
            c.id === msg.sender_id
              ? { ...c, last_message: msg.content, last_message_time: msg.created_at, last_media_type: msg.media_type, unread_count: (c.unread_count || 0) + (selectedChat?.id === msg.sender_id ? 0 : 1) }
              : c
          ).sort((a, b) => new Date(b.last_message_time || 0) - new Date(a.last_message_time || 0));
        }
        return [{ id: msg.sender_id, name: msg.sender_name, avatar: msg.sender_avatar, last_message: msg.content, last_message_time: msg.created_at, last_media_type: msg.media_type, unread_count: selectedChat?.id === msg.sender_id ? 0 : 1 }, ...prev];
      });
    };
    socket.on('new_message', handleNewMsg);
    return () => socket.off('new_message', handleNewMsg);
  }, [socket, selectedChat?.id]);

  const handleSelect = useCallback((chat) => {
    setSelectedChat(chat);
    setConversations(prev => prev.map(c => c.id === chat.id ? { ...c, unread_count: 0 } : c));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-emerald-100 rounded-full" />
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem-4rem)] md:h-[calc(100vh-4rem-1.5rem)] flex bg-white rounded-3xl overflow-hidden mx-4 my-3 shadow-md shadow-gray-200/50 border border-gray-100/80">
      <div className={`w-full md:w-80 lg:w-96 border-r border-gray-100 ${selectedChat ? 'hidden md:block' : ''}`}>
        <ConversationList
          conversations={conversations}
          connections={connections}
          selectedId={selectedChat?.id}
          onSelect={handleSelect}
          onlineUsers={onlineUsers}
        />
      </div>
      <div className={`flex-1 ${!selectedChat ? 'hidden md:flex' : 'flex'} flex-col`}>
        {selectedChat ? (
          <ChatWindow chat={selectedChat} onBack={() => setSelectedChat(null)} />
        ) : (
          <div className="flex-1 flex items-center justify-center" style={{ background: 'linear-gradient(180deg, #f8faf9 0%, #f0fdf4 100%)' }}>
            <div className="text-center animate-fade-in">
              <div className="w-24 h-24 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-3xl flex items-center justify-center mx-auto mb-5">
                <MessageCircle className="w-10 h-10 text-emerald-300" />
              </div>
              <p className="text-gray-700 font-bold text-lg">Select a conversation</p>
              <p className="text-gray-400 text-sm mt-1">Choose someone to chat with</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center py-20">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-emerald-100 rounded-full" />
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" />
        </div>
      </div>
    }>
      <MessagesContent />
    </Suspense>
  );
}
