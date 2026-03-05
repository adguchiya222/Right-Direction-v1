'use client';
import { useState, useEffect, useCallback } from 'react';
import { BookOpen, RefreshCw } from 'lucide-react';

export default function IslamicVerse() {
  const [content, setContent] = useState(null);
  const [fade, setFade] = useState(true);

  const fetchContent = useCallback(async () => {
    try {
      const res = await fetch('/api/islamic-content/random');
      if (res.ok) {
        const data = await res.json();
        setFade(false);
        setTimeout(() => { setContent(data); setFade(true); }, 300);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchContent();
    const interval = setInterval(fetchContent, 30000);
    return () => clearInterval(interval);
  }, [fetchContent]);

  if (!content) {
    return (
      <div className="card p-5 bg-gradient-to-br from-primary-50 to-primary-100 animate-pulse">
        <div className="h-24" />
      </div>
    );
  }

  return (
    <div className={`card overflow-hidden transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`}>
      <div className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-5 text-white relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              content.type === 'quran' ? 'bg-gold-400/20 text-gold-300' : 'bg-white/15 text-primary-200'
            }`}>
              {content.type === 'quran' ? '📖 Quran' : '📜 Hadith'}
            </span>
            <button onClick={fetchContent} className="p-1.5 rounded-full hover:bg-white/10 transition-colors">
              <RefreshCw className="w-3.5 h-3.5 text-primary-300" />
            </button>
          </div>
          
          {content.arabic_text && (
            <p className="arabic-text text-right text-lg leading-loose mb-3 text-gold-200">
              {content.arabic_text}
            </p>
          )}
          
          <p className="text-sm leading-relaxed text-primary-100 italic">
            "{content.translation}"
          </p>
          
          <p className="text-xs text-primary-300 mt-3 font-medium">
            — {content.reference}
          </p>
        </div>
      </div>
    </div>
  );
}
