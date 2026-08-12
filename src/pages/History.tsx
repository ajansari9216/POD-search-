import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PodImage, UploadFilter } from '../types';
import { PodCard } from '../components/PodCard';
import { History as HistoryIcon, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { subDays, startOfDay, endOfDay } from 'date-fns';

export default function History() {
  const [pods, setPods] = useState<PodImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<UploadFilter>('all');

  useEffect(() => {
    fetchHistory();
  }, [filter]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('pod_images')
        .select('*')
        .order('created_at', { ascending: false });

      const now = new Date();
      
      if (filter === 'today') {
        query = query.gte('created_at', startOfDay(now).toISOString());
      } else if (filter === 'yesterday') {
        const yesterday = subDays(now, 1);
        query = query
          .gte('created_at', startOfDay(yesterday).toISOString())
          .lte('created_at', endOfDay(yesterday).toISOString());
      } else if (filter === '7days') {
        query = query.gte('created_at', subDays(now, 7).toISOString());
      } else if (filter === '30days') {
        query = query.gte('created_at', subDays(now, 30).toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;
      setPods(data || []);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const filters: { value: UploadFilter; label: string }[] = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: '7days', label: 'Last 7 Days' },
    { value: '30days', label: 'Last 30 Days' },
  ];

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">History</h1>
      </header>

      {/* Filters (Horizontal scroll) */}
      <div className="flex overflow-x-auto pb-4 -mx-6 px-6 gap-2 no-scrollbar">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
              filter === f.value 
                ? "bg-emerald-500 text-black" 
                : "bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
          </div>
        ) : pods.length > 0 ? (
          <div className="space-y-3">
            {pods.map((pod) => (
              <PodCard key={pod.id} pod={pod} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4 bg-zinc-900/30 rounded-3xl border border-white/5">
            <HistoryIcon className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-300 font-medium text-lg mb-1">No history found</p>
            <p className="text-zinc-500 text-sm">
              No PODs match the selected filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
