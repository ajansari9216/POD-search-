import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { FileImage, ChevronRight } from 'lucide-react';
import { PodImage } from '../types';

interface PodCardProps {
  key?: React.Key;
  pod: PodImage;
}

export function PodCard({ pod }: PodCardProps) {
  return (
    <Link to={`/pod/${pod.id}`} className="block">
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-4 flex gap-4 items-center active:bg-zinc-900/60 transition-colors">
        <div className="w-20 h-20 rounded-xl overflow-hidden bg-zinc-950 shrink-0 border border-white/5 relative">
          <img
            src={pod.image_url}
            alt="POD Thumbnail"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {pod.tracking_numbers.length > 0 && (
            <div className="absolute bottom-1 right-1 bg-emerald-500 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-md">
              {pod.tracking_numbers.length}
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0 py-1">
          {pod.tracking_numbers.length > 0 ? (
            <h3 className="font-semibold text-zinc-100 truncate">
              {pod.tracking_numbers[0]}
            </h3>
          ) : (
            <h3 className="font-semibold text-zinc-500 italic truncate">
              No tracking numbers detected
            </h3>
          )}
          
          {pod.tracking_numbers.length > 1 && (
            <p className="text-xs text-zinc-500 mt-1 truncate">
              + {pod.tracking_numbers.length - 1} more numbers
            </p>
          )}
          
          <div className="text-xs text-zinc-500 mt-2 font-medium">
            {format(new Date(pod.created_at), 'MMM d, yyyy • h:mm a')}
          </div>
        </div>
        
        <ChevronRight className="w-5 h-5 text-zinc-600 shrink-0" />
      </div>
    </Link>
  );
}
