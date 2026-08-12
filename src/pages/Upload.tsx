import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Image as ImageIcon, Loader2, UploadCloud, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Tesseract from 'tesseract.js';
import imageCompression from 'browser-image-compression';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    const objectUrl = URL.createObjectURL(selected);
    setPreview(objectUrl);
  };

  const extractTrackingNumbers = (text: string): string[] => {
    // AWB Ref Nos typically start with R (e.g., R2356371118AJI).
    // We want to extract ONLY these and ignore Return IDs (RT...) or Shipment Nos (pure numbers).
    
    const noSpacesText = text.replace(/\s+/g, '');
    
    // Match strings starting with R (but not RT) or SF, followed by 5-25 alphanumeric chars
    const awbRegex = /\b((?:R(?![T])|SF)[A-Z0-9]{5,25})\b/gi;
    const noSpaceAwbRegex = /((?:R(?![T])|SF)[A-Z0-9]{5,25})/gi;

    const rawMatches = text.match(awbRegex) || [];
    const combinedMatches = noSpacesText.match(noSpaceAwbRegex) || [];

    const matches = [...rawMatches, ...combinedMatches];
    
    // Combine, uppercase, and deduplicate
    let uniqueMatches = Array.from(new Set(matches.map(m => m.toUpperCase().replace(/\s+/g, ''))));

    // Strict exclusion to guarantee we only return AWB numbers starting with R (but not RT) or SF
    uniqueMatches = uniqueMatches.filter(m => (m.startsWith('R') && !m.startsWith('RT')) || m.startsWith('SF'));

    return uniqueMatches;
  };

  const processAndUpload = async () => {
    if (!file) return;
    setIsProcessing(true);
    
    try {
      // 1. Compress Image
      setStatus('Compressing image...');
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);

      // 2. Run OCR
      setStatus('Extracting text (OCR)...');
      const { data: { text } } = await Tesseract.recognize(
        compressedFile,
        'eng',
        { logger: m => {
            if (m.status === 'recognizing text') {
              setStatus(`Extracting text... ${Math.round(m.progress * 100)}%`);
            }
          } 
        }
      );
      
      const trackingNumbers = extractTrackingNumbers(text);

      // 3. Upload to Storage
      setStatus('Uploading image...');
      const fileExt = compressedFile.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `anonymous/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('pods')
        .upload(filePath, compressedFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('pods')
        .getPublicUrl(filePath);

      // 4. Save to Database
      setStatus('Saving record...');
      const { data: insertedData, error: dbError } = await supabase
        .from('pod_images')
        .insert({
          image_url: publicUrl,
          ocr_text: text,
          tracking_numbers: trackingNumbers
        })
        .select()
        .single();

      if (dbError) throw dbError;

      toast.success(
        trackingNumbers.length > 0 
          ? `Success! Found ${trackingNumbers.length} tracking numbers.`
          : 'Uploaded successfully, but no tracking numbers detected.'
      );
      
      // Navigate to detail view
      if (insertedData) {
        navigate(`/pod/${insertedData.id}`, { replace: true });
      } else {
        navigate('/history', { replace: true });
      }

    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'An error occurred during upload.');
      setIsProcessing(false);
      setStatus('');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24 flex flex-col">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Upload POD</h1>
        <p className="text-zinc-400 text-sm mt-1">Take a photo of the delivery proof.</p>
      </header>

      {/* Hidden file inputs */}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        ref={cameraInputRef}
        onChange={handleFileSelect}
      />
      <input
        type="file"
        accept="image/*"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileSelect}
      />

      <div className="flex-1 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.div
              key="select"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full flex flex-col gap-4"
            >
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="w-full aspect-square max-h-[300px] bg-zinc-900 border-2 border-dashed border-zinc-700 hover:border-emerald-500 rounded-3xl flex flex-col items-center justify-center gap-4 transition-colors group"
              >
                <div className="w-16 h-16 bg-zinc-800 group-hover:bg-emerald-500/20 rounded-full flex items-center justify-center transition-colors">
                  <Camera className="w-8 h-8 text-zinc-400 group-hover:text-emerald-500" />
                </div>
                <span className="font-semibold text-zinc-300 group-hover:text-emerald-400">Open Camera</span>
              </button>

              <div className="flex items-center gap-4 py-2">
                <div className="h-px bg-zinc-800 flex-1" />
                <span className="text-zinc-600 text-sm font-medium">OR</span>
                <div className="h-px bg-zinc-800 flex-1" />
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 bg-zinc-900 border border-white/5 rounded-2xl flex items-center justify-center gap-3 active:bg-zinc-800 transition-colors"
              >
                <ImageIcon className="w-5 h-5 text-zinc-400" />
                <span className="font-medium text-zinc-300">Choose from Gallery</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full flex flex-col h-full"
            >
              <div className="relative w-full flex-1 min-h-[300px] max-h-[500px] bg-zinc-950 rounded-3xl overflow-hidden border border-white/10 mb-6">
                <img src={preview} alt="Preview" className="w-full h-full object-contain" />
                
                {!isProcessing && (
                  <button
                    onClick={() => { setPreview(null); setFile(null); }}
                    className="absolute top-4 right-4 w-10 h-10 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center border border-white/10 text-white"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                onClick={processAndUpload}
                disabled={isProcessing}
                className="w-full bg-emerald-500 text-black py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/20 disabled:opacity-80 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{status || 'Processing...'}</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-5 h-5" />
                    <span>Process & Upload POD</span>
                  </>
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
