'use client';
import { useState, useEffect } from 'react';
import { Clock, MapPin } from 'lucide-react';

const PRAYER_NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export default function PrayerTimes() {
  const [times, setTimes] = useState(null);
  const [next, setNext] = useState(null);
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimes = async (lat, lng) => {
      try {
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        const res = await fetch(
          `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lng}&method=2`
        );
        const data = await res.json();
        if (data.code === 200) {
          const t = data.data.timings;
          const prayerTimes = {
            Fajr: t.Fajr, Dhuhr: t.Dhuhr, Asr: t.Asr,
            Maghrib: t.Maghrib, Isha: t.Isha,
          };
          setTimes(prayerTimes);
          setLocation(data.data.meta.timezone || '');
          
          // Find next prayer
          const now = new Date();
          for (const name of PRAYER_NAMES) {
            const [h, m] = prayerTimes[name].split(':').map(Number);
            const prayerDate = new Date(now);
            prayerDate.setHours(h, m, 0, 0);
            if (prayerDate > now) {
              setNext(name);
              break;
            }
          }
        }
      } catch {}
      setLoading(false);
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => fetchTimes(pos.coords.latitude, pos.coords.longitude),
        () => fetchTimes(21.4225, 39.8262) // Default to Mecca
      );
    } else {
      fetchTimes(21.4225, 39.8262);
    }
  }, []);

  if (loading) {
    return (
      <div className="card p-4 animate-pulse">
        <div className="h-32" />
      </div>
    );
  }

  if (!times) return null;

  return (
    <div className="card overflow-hidden">
      <div className="bg-gradient-to-r from-gold-500 to-gold-600 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white">
          <Clock className="w-4 h-4" />
          <span className="font-semibold text-sm">Prayer Times</span>
        </div>
        {location && (
          <div className="flex items-center gap-1 text-gold-100 text-xs">
            <MapPin className="w-3 h-3" />
            <span className="truncate max-w-[120px]">{location}</span>
          </div>
        )}
      </div>
      <div className="p-3 space-y-1">
        {PRAYER_NAMES.map(name => (
          <div key={name} className={`flex items-center justify-between px-3 py-2 rounded-xl transition-all ${
            next === name ? 'bg-primary-50 border border-primary-200' : 'hover:bg-gray-50'
          }`}>
            <div className="flex items-center gap-2">
              {next === name && <span className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse" />}
              <span className={`text-sm font-medium ${next === name ? 'text-primary-700' : 'text-gray-700'}`}>
                {name}
              </span>
              {next === name && <span className="text-[10px] bg-primary-100 text-primary-600 px-1.5 py-0.5 rounded-full font-medium">Next</span>}
            </div>
            <span className={`text-sm font-mono ${next === name ? 'text-primary-700 font-semibold' : 'text-gray-500'}`}>
              {times[name]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
