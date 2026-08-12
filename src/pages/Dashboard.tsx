import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Search, FileText, ArrowRight } from 'lucide-react';
import { PodImage } from '../types';
import { PodCard } from '../components/PodCard';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const [recentPods, setRecentPods] = useState<PodImage[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchRecentPods();
  }, []);

  const fetchRecentPods = async () => {
    try {
      const { data, error } = await supabase
        .from('pod_images')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentPods(data || []);
    } catch (error) {
      console.error('Error fetching recent pods:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-zinc-400 mt-1 truncate max-w-[200px]">
            POD Search System
          </p>
        </div>
      </header>

      {/* Quick Search Action */}
      <div 
        onClick={() => navigate('/search')}
        className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4 flex items-center gap-3 mb-8 cursor-pointer active:scale-[0.98] transition-transform"
      >
        <Search className="w-5 h-5 text-emerald-500" />
        <span className="text-zinc-400 flex-1">Search SF, RT, or R numbers...</span>
      </div>

      {/* Stats/Greeting Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-emerald-900/40 to-emerald-950/20 border border-emerald-900/50 rounded-2xl p-6 mb-8 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <FileText className="w-24 h-24 text-emerald-500" />
        </div>
        <h2 className="text-lg font-semibold text-emerald-50 mb-1 relative z-10">Ready to deliver?</h2>
        <p className="text-emerald-200/70 text-sm mb-4 relative z-10">
          Upload POD photos to automatically extract tracking numbers.
        </p>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 bg-emerald-500 text-black px-4 py-2 rounded-xl text-sm font-semibold active:bg-emerald-400 transition-colors relative z-10"
        >
          Upload POD <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>

      {/* Recent Uploads */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Recent Uploads</h2>
          <Link to="/history" className="text-sm text-emerald-500 font-medium">
            View All
          </Link>
        </div>
        
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-zinc-900/50 h-24 rounded-2xl border border-white/5" />
            ))}
          </div>
        ) : recentPods.length > 0 ? (
          <div className="space-y-3">
            {recentPods.map((pod, i) => (
              <motion.div
                key={pod.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <PodCard pod={pod} />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-zinc-900/30 rounded-2xl border border-white/5">
            <FileText className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-400 font-medium">No PODs uploaded yet.</p>
            <p className="text-zinc-500 text-sm mt-1">Tap the + button to add one.</p>
          </div>
        )}
      </div>
    </div>
  );
}
