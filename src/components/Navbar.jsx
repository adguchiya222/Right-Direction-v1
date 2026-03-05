'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { apiCall, getAvatarUrl } from '@/lib/utils';
import {
  Home, Search, PlusSquare, MessageCircle, Bell,
  Users, BookOpen, LogOut, Settings, User, Compass, Sparkles
} from 'lucide-react';
import { useState, useEffect } from 'react';

const NAV_ITEMS = [
  { href: '/feed', icon: Home, label: 'Feed' },
  { href: '/explore', icon: Compass, label: 'Explore' },
  { href: '/create-post', icon: PlusSquare, label: 'Post' },
  { href: '/messages', icon: MessageCircle, label: 'Chat' },
  { href: '/notifications', icon: Bell, label: 'Alerts' },
];

const SIDEBAR_ITEMS = [
  { href: '/feed', icon: Home, label: 'Feed' },
  { href: '/explore', icon: Compass, label: 'Explore' },
  { href: '/messages', icon: MessageCircle, label: 'Messages' },
  { href: '/connections', icon: Users, label: 'Connections' },
  { href: '/qa-rooms', icon: BookOpen, label: 'Q&A Rooms' },
  { href: '/notifications', icon: Bell, label: 'Notifications' },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  // Fetch unread counts on mount
  useEffect(() => {
    if (!user) return;
    apiCall('/api/notifications').then(data => {
      const unread = (data || []).filter(n => !n.is_read).length;
      setUnreadNotifs(unread);
    }).catch(() => {});
    apiCall('/api/messages').then(data => {
      const totalUnread = (data || []).reduce((sum, c) => sum + (c.unread_count || 0), 0);
      setUnreadMessages(totalUnread);
    }).catch(() => {});
  }, [user]);

  // Listen for real-time notifications
  useEffect(() => {
    if (!socket) return;
    const handleNotif = () => setUnreadNotifs(prev => prev + 1);
    const handleNewMsg = () => {
      if (!pathname.startsWith('/messages')) {
        setUnreadMessages(prev => prev + 1);
      }
    };
    socket.on('notification', handleNotif);
    socket.on('new_message', handleNewMsg);
    return () => { socket.off('notification', handleNotif); socket.off('new_message', handleNewMsg); };
  }, [socket, pathname]);

  // Clear badge when navigating to notifications/messages
  useEffect(() => {
    if (pathname === '/notifications') setUnreadNotifs(0);
    if (pathname.startsWith('/messages')) setUnreadMessages(0);
  }, [pathname]);

  if (!user) return null;

  return (
    <>
      {/* Top navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 safe-area-top">
        <div className="bg-white/80 backdrop-blur-2xl border-b border-gray-100/80 shadow-sm shadow-gray-100/50">
          <div className="max-w-7xl mx-auto flex items-center justify-between px-4 h-16">
            {/* Logo */}
            <Link href="/feed" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-600/20 group-hover:shadow-lg group-hover:shadow-emerald-600/30 transition-all group-hover:scale-105">
                <span className="text-white text-sm font-bold">☪</span>
              </div>
              <div className="hidden sm:block">
                <span className="font-extrabold text-lg text-gray-900 tracking-tight">Right Direction</span>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1 bg-gray-50/80 rounded-2xl p-1.5">
              {SIDEBAR_ITEMS.map(item => {
                const active = pathname === item.href || pathname.startsWith(item.href + '/');
                const badge = item.href === '/notifications' ? unreadNotifs : item.href === '/messages' ? unreadMessages : 0;
                return (
                  <Link key={item.href} href={item.href}
                    className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                      active
                        ? 'bg-white text-emerald-700 shadow-md shadow-emerald-500/10'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-white/60'
                    }`}>
                    <item.icon className={`w-[18px] h-[18px] ${active ? 'text-emerald-600' : ''}`} />
                    <span className="hidden lg:inline">{item.label}</span>
                    {badge > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{badge > 9 ? '9+' : badge}</span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right side */}
            <div className="flex items-center gap-3">
              <Link href="/create-post" className="hidden md:flex bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-2.5 px-5 rounded-xl shadow-lg shadow-emerald-600/20 hover:shadow-xl hover:shadow-emerald-600/30 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.97] transition-all duration-300 items-center gap-2 text-sm">
                <PlusSquare className="w-4 h-4" />
                <span className="hidden lg:inline">New Post</span>
              </Link>

              {/* Profile dropdown */}
              <div className="relative">
                <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2.5 p-1.5 rounded-2xl hover:bg-gray-50 transition-all duration-200">
                  <div className="relative">
                    <img src={getAvatarUrl(user.avatar)} alt="" className="w-9 h-9 rounded-xl object-cover ring-2 ring-emerald-100 shadow-sm" />
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 border-2 border-white rounded-full" />
                  </div>
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 top-14 w-64 bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-gray-200/50 border border-gray-100 z-50 py-2 animate-scale-in">
                      <div className="px-5 py-4 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <img src={getAvatarUrl(user.avatar)} alt="" className="w-11 h-11 rounded-xl object-cover ring-2 ring-emerald-100" />
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-sm truncate">{user.name}</p>
                            <p className="text-xs text-emerald-600 font-medium capitalize">{user.role}</p>
                          </div>
                        </div>
                      </div>
                      <div className="py-1.5">
                        <Link href={`/profile/${user.id}`} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors rounded-xl mx-1.5">
                          <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center"><User className="w-4 h-4 text-emerald-600" /></div>
                          My Profile
                        </Link>
                        <Link href="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors rounded-xl mx-1.5">
                          <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center"><Settings className="w-4 h-4 text-gray-600" /></div>
                          Settings
                        </Link>
                      </div>
                      <div className="border-t border-gray-100 pt-1.5 pb-0.5">
                        <button onClick={() => { setMenuOpen(false); logout(); }} className="flex items-center gap-3 px-5 py-3 hover:bg-red-50 text-red-600 text-sm font-medium w-full transition-colors rounded-xl mx-1.5">
                          <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center"><LogOut className="w-4 h-4 text-red-500" /></div>
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Bottom nav - mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
        <div className="bg-white/90 backdrop-blur-2xl border-t border-gray-100/80 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-around h-16 px-2">
            {NAV_ITEMS.map(item => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              const isCreate = item.href === '/create-post';
              const badge = item.href === '/notifications' ? unreadNotifs : item.href === '/messages' ? unreadMessages : 0;
              return (
                <Link key={item.href} href={item.href}
                  className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl transition-all duration-300 relative ${
                    isCreate ? '' : active ? 'text-emerald-600' : 'text-gray-400 hover:text-gray-600'
                  }`}>
                  {isCreate ? (
                    <div className="w-12 h-12 -mt-5 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-600/30">
                      <PlusSquare className="w-5 h-5 text-white" />
                    </div>
                  ) : (
                    <>
                      {active && <div className="absolute -top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-emerald-500 rounded-full" />}
                      <div className="relative">
                        <item.icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
                        {badge > 0 && (
                          <span className="absolute -top-1.5 -right-2 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">{badge > 9 ? '9+' : badge}</span>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold">{item.label}</span>
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
