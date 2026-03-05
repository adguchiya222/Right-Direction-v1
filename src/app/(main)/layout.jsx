'use client';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';

export default function MainLayout({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8faf9 50%, #fefce8 100%)' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-emerald-100 rounded-full" />
            <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-gray-700 font-semibold">Right Direction</p>
            <p className="text-gray-400 text-sm mt-0.5">Loading your experience...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8faf9 50%, #fefce8 100%)' }}>
      <Navbar />
      <main className="pt-16 pb-20 md:pb-6">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
