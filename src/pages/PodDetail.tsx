import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { PodImage } from '../types';
import { ArrowLeft, Trash2, Share2, Download, Calendar, Tag, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

export default function PodDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pod, setPod] = useState<PodImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchPod();
  }, [id]);

  const fetchPod = async () => {
    try {
      const { data, error } = await supabase
        .from('pod_images')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setPod(data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load POD details');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!pod || !window.confirm('Are you sure you want to delete this POD?')) return;
    setIsDeleting(true);
    
    try {
      // Extract file path from URL (naive approach, assumes standard supabase format)
      // https://xxx.supabase.co/storage/v1/object/public/pods/USER_ID/FILE_NAME.jpg
      const urlParts = pod.image_url.split('/pods/');
      if (urlParts.length > 1) {
        const filePath = urlParts[1];
        await supabase.storage.from('pods').remove([filePath]);
      }

      const { error } = await supabase
        .from('pod_images')
        .delete()
        .eq('id', pod.id);
        
      if (error) throw error;
      
      toast.success('POD deleted successfully');
      navigate(-1);
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete POD');
      setIsDeleting(false);
    }
  };

  const handleShare = async () => {
    if (!pod) return;
    
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'POD Image',
          text: `POD containing tracking numbers: ${pod.tracking_numbers.join(', ')}`,
          url: pod.image_url,
        });
      } else {
        await navigator.clipboard.writeText(pod.image_url);
        toast.success('Image link copied to clipboard');
      }
    } catch (err) {
      console.error('Share failed', err);
    }
  };

  const handleDownload = async () => {
    if (!pod) return;
    try {
      const response = await fetch(pod.image_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `POD_${pod.tracking_numbers[0] || pod.id}.jpg`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download failed', err);
      toast.error('Failed to download image');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!pod) return null;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <header className="flex items-center justify-between p-4 bg-black/80 backdrop-blur-md sticky top-0 z-10">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-full hover:bg-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-zinc-300" />
        </button>
        <div className="flex items-center gap-2">
          <button onClick={handleShare} className="p-2 rounded-full hover:bg-zinc-900 transition-colors text-zinc-400 hover:text-white">
            <Share2 className="w-5 h-5" />
          </button>
          <button onClick={handleDownload} className="p-2 rounded-full hover:bg-zinc-900 transition-colors text-zinc-400 hover:text-white">
            <Download className="w-5 h-5" />
          </button>
          <button 
            onClick={handleDelete}
            disabled={isDeleting} 
            className="p-2 rounded-full hover:bg-red-900/30 transition-colors text-red-500 hover:text-red-400 ml-2"
          >
            {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Image Viewer with Zoom */}
      <div className="flex-1 bg-zinc-950 border-y border-white/5 relative overflow-hidden flex items-center justify-center">
        <TransformWrapper
          initialScale={1}
          minScale={0.5}
          maxScale={4}
          centerOnInit
        >
          <TransformComponent wrapperClass="w-full h-full" contentClass="w-full h-full flex items-center justify-center">
            <img 
              src={pod.image_url} 
              alt="POD Document" 
              className="max-w-full max-h-[60vh] object-contain"
            />
          </TransformComponent>
        </TransformWrapper>
      </div>

      {/* Metadata */}
      <div className="p-6 bg-zinc-900/30">
        <div className="flex items-center gap-2 text-zinc-400 text-sm mb-6 pb-4 border-b border-white/10">
          <Calendar className="w-4 h-4 text-zinc-500" />
          <span>{format(new Date(pod.created_at), 'MMMM d, yyyy • h:mm a')}</span>
        </div>

        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Tag className="w-4 h-4" />
          Detected Numbers
        </h3>
        
        {pod.tracking_numbers.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {pod.tracking_numbers.map((num, i) => (
              <div 
                key={i}
                className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg font-mono text-sm shadow-inner"
              >
                {num}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-zinc-900 border border-white/5 p-4 rounded-xl text-center text-zinc-500 text-sm">
            No valid tracking numbers (SF, RT, R) detected in this image.
          </div>
        )}
        
        {/* Debug: raw OCR output if requested, but let's keep UI clean. */}
        {pod.ocr_text && pod.tracking_numbers.length === 0 && (
          <details className="mt-4">
            <summary className="text-xs text-zinc-600 cursor-pointer hover:text-zinc-400">View Raw OCR Text</summary>
            <div className="mt-2 p-3 bg-zinc-950 rounded-lg text-xs font-mono text-zinc-500 max-h-32 overflow-y-auto whitespace-pre-wrap">
              {pod.ocr_text}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
