'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? '/feed' : '/login');
    }
  }, [user, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950">
      <div className="text-center animate-pulse">
        <div className="text-5xl mb-4">☪</div>
        <h1 className="text-2xl font-bold text-white">Right Direction</h1>
        <p className="text-primary-200 mt-2">Loading...</p>
      </div>
    </div>
  );
}
