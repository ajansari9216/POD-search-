import React, { useState, useEffect } from 'react';
import { Search as SearchIcon, ArrowLeft, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { PodImage } from '../types';
import { PodCard } from '../components/PodCard';

export default function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PodImage[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (query.length >= 3) {
        performSearch();
      } else if (query.length === 0) {
        setResults([]);
        setHasSearched(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const performSearch = async () => {
    setIsSearching(true);
    setHasSearched(true);
    
    // Normalize query: remove spaces and uppercase
    const normalizedQuery = query.replace(/\s+/g, '').toUpperCase();
    
    try {
      // Use standard contains operator on the text array
      // Supabase text[] contains expects exact match. 
      // If we want partial match, it's harder with contains.
      // But tracking numbers are exact, so exact match is fine.
      const { data, error } = await supabase
        .from('pod_images')
        .select('*')
        .contains('tracking_numbers', [normalizedQuery])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setResults(data || []);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24">
      <div className="flex items-center gap-4 mb-6">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-full hover:bg-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-zinc-300" />
        </button>
        <div className="flex-1 relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="AWB Number..."
            autoFocus
            className="w-full bg-zinc-900 border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
          />
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
        </div>
      </div>

      <div>
        {isSearching ? (
          <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
            <Loader2 className="w-8 h-8 animate-spin mb-3 text-emerald-500" />
            <p>Searching database...</p>
          </div>
        ) : hasSearched ? (
          results.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-zinc-500 mb-4 px-1">
                Found {results.length} result{results.length === 1 ? '' : 's'}
              </p>
              {results.map((pod) => (
                <PodCard key={pod.id} pod={pod} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 bg-zinc-900/30 rounded-2xl border border-white/5">
              <SearchIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
              <p className="text-zinc-300 font-medium text-lg mb-1">No POD found</p>
              <p className="text-zinc-500 text-sm">
                We couldn't find any uploaded POD containing "{query.toUpperCase()}".
              </p>
            </div>
          )
        ) : (
          <div className="text-center py-12 text-zinc-600">
            <p className="text-sm">Type at least 3 characters to search.</p>
            <p className="text-xs mt-2">Spaces and case are ignored.</p>
          </div>
        )}
      </div>
    </div>
  );
}
