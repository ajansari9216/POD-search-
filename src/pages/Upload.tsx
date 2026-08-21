import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Image as ImageIcon, Loader2, UploadCloud, Copy, Check, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Tesseract from 'tesseract.js';
import imageCompression from 'browser-image-compression';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

interface DetectedAWB {
  id: string;
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number } | null;
}

function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className={`flex items-center justify-center gap-1.5 bg-emerald-500 text-black px-3 py-1.5 rounded-lg text-xs font-bold shadow-md hover:bg-emerald-400 active:scale-95 transition-all ${className}`}
    >
      {copied ? <><Check className="w-3.5 h-3.5" /> COPIED</> : <><Copy className="w-3.5 h-3.5" /> COPY</>}
    </button>
  );
}

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  
  const [status, setStatus] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [imgDims, setImgDims] = useState({ width: 1, height: 1 });
  const [detectedAWBs, setDetectedAWBs] = useState<DetectedAWB[]>([]);
  const [rawText, setRawText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    const objectUrl = URL.createObjectURL(selected);
    setPreview(objectUrl);
    setDetectedAWBs([]);
    setRawText('');
  };

  useEffect(() => {
    if (file) {
      runOCR(file);
    }
  }, [file]);

  const runOCR = async (imageFile: File) => {
    setIsProcessing(true);
    setStatus('Compressing image for OCR...');
    setDetectedAWBs([]);
    try {
      // 1. Compress image to prevent Tesseract OOM and improve OCR accuracy on tables
      // Tesseract works best at around 300 DPI (~1500-2000 pixels for a page).
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 2000,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(imageFile, options);
      
      setStatus('Extracting text (OCR with Gemini API)...');
      
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          // Extract just the base64 data part, removing the data URI scheme
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(compressedFile);
      });
      
      const imageBase64 = await base64Promise;
      
      const response = await fetch('/api/ocr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64,
          mimeType: compressedFile.type,
        }),
      });
      
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || 'Failed to process image with Gemini API');
      }
      
      const result = await response.json();
      const text = result.text;
      
      setRawText(text); // Save for debug UI
      
      console.log('--- OCR PIPELINE DEBUG (GEMINI API) ---');
      console.log('RAW OCR RESULT OBJECT FROM GEMINI API:', result.rawResponse);
      console.log('RAW EXTRACTED TEXT:\n', text);
      
      const newAWBs: DetectedAWB[] = [];
      const seen = new Set<string>();
      
      // Normalize by removing all spaces and non-alphanumeric chars
      const normalizedFullText = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      console.log('NORMALIZED TEXT:\n', normalizedFullText);
      
      // Fuzzy Regex: Allow common OCR misreads in the 10 digits (O=0, l/I=1, Z=2, S=5, B=8, G=6, A=4)
      // Allow AJ1 instead of AJI, NVK instead of NYK
      const regex = /(SF|R)([0-9OIlZSBGA]{10})(AJI|AJ1|NYK|NVK)/g;
      let match;
      const foundTexts: string[] = [];
      
      while ((match = regex.exec(normalizedFullText)) !== null) {
        foundTexts.push(match[0]);
      }
      
      console.log('REGEX MATCHED RAW TEXTS:', foundTexts);
      
      // Map to bounding boxes and correct typos
      foundTexts.forEach(rawMatch => {
        // Correct OCR typos
        const prefix = rawMatch.match(/^(SF|R)/i)![0].toUpperCase();
        const suffix = rawMatch.match(/(AJI|AJ1|NYK|NVK)$/i)![0].toUpperCase().replace('1', 'I').replace('V', 'Y');
        let digits = rawMatch.substring(prefix.length, rawMatch.length - suffix.length);
        
        // Translate letters back to digits
        digits = digits
          .replace(/O/g, '0')
          .replace(/[IL]/g, '1')
          .replace(/Z/g, '2')
          .replace(/S/g, '5')
          .replace(/B/g, '8')
          .replace(/G/g, '6')
          .replace(/A/g, '4');
          
        const correctedAwb = prefix + digits + suffix;

        if (!seen.has(correctedAwb)) {
          seen.add(correctedAwb);
          
          let bestBbox = null;
          // Gemini API doesn't provide line bboxes in this setup. We could optionally parse it if we asked for it, but for now we set to null.
          
          newAWBs.push({
            id: Math.random().toString(36).substr(2, 9),
            text: correctedAwb,
            bbox: bestBbox
          });
        }
      });
      
      console.log('FINAL PROCESSED AWBs:', newAWBs);
      console.log('----------------------------');
      
      setDetectedAWBs(newAWBs);
      if (newAWBs.length > 0) {
        toast.success(`Detected ${newAWBs.length} AWB${newAWBs.length > 1 ? 's' : ''}!`);
      } else {
        toast.error("No valid AWB numbers found.");
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to run OCR.');
    } finally {
      setIsProcessing(false);
      setStatus('');
    }
  };

  const processAndUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    
    try {
      setStatus('Compressing image for upload...');
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);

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

      setStatus('Saving record...');
      const trackingNumbers = detectedAWBs.map(a => a.text);
      const { data: insertedData, error: dbError } = await supabase
        .from('pod_images')
        .insert({
          image_url: publicUrl,
          ocr_text: rawText,
          tracking_numbers: trackingNumbers
        })
        .select()
        .single();

      if (dbError) throw dbError;

      toast.success('POD Uploaded successfully!');
      
      if (insertedData) {
        navigate(`/pod/${insertedData.id}`, { replace: true });
      } else {
        navigate('/history', { replace: true });
      }

    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'An error occurred during upload.');
    } finally {
      setIsUploading(false);
      setStatus('');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24 flex flex-col">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Upload POD</h1>
        <p className="text-zinc-400 text-sm mt-1">Take a photo to automatically detect AWBs.</p>
      </header>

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

      <div className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.div
              key="select"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full flex flex-col gap-4 mt-8"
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
              className="w-full flex flex-col"
            >
              {/* Image Preview Container (shrink-wrapped) */}
              <div className="flex justify-center w-full bg-zinc-950 rounded-2xl overflow-hidden border border-white/10 mb-6 relative min-h-[200px]">
                
                <div className="relative inline-block max-w-full">
                  <img 
                    src={preview} 
                    alt="Preview" 
                    className="max-w-full max-h-[50vh] block object-contain"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      setImgDims({ width: img.naturalWidth, height: img.naturalHeight });
                    }}
                  />
                  
                  {/* Overlay Highlights */}
                  {!isProcessing && detectedAWBs.map(awb => {
                    if (!awb.bbox) return null;
                    const left = (awb.bbox.x0 / imgDims.width) * 100;
                    const top = (awb.bbox.y0 / imgDims.height) * 100;
                    const width = ((awb.bbox.x1 - awb.bbox.x0) / imgDims.width) * 100;
                    const height = ((awb.bbox.y1 - awb.bbox.y0) / imgDims.height) * 100;
                    
                    return (
                      <div 
                        key={awb.id} 
                        className="absolute border-2 border-emerald-500 bg-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.3)] pointer-events-none"
                        style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                      >
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 pointer-events-auto">
                          <CopyButton text={awb.text} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Close Button */}
                {(!isProcessing && !isUploading) && (
                  <button
                    onClick={() => { setPreview(null); setFile(null); setDetectedAWBs([]); }}
                    className="absolute top-4 right-4 w-8 h-8 bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center border border-white/10 text-white hover:bg-black transition-colors z-20"
                  >
                    ✕
                  </button>
                )}
                
                {isProcessing && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white z-10">
                    <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mb-4" />
                    <p className="font-medium animate-pulse">{status}</p>
                  </div>
                )}
              </div>

              {/* Detected AWBs List */}
              {detectedAWBs.length > 0 && !isProcessing ? (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-zinc-400 mb-3 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                    Detected AWBs ({detectedAWBs.length})
                  </h3>
                  <div className="space-y-3">
                    {detectedAWBs.map(awb => (
                      <div key={`list-${awb.id}`} className="flex items-center justify-between p-4 bg-zinc-900 border border-emerald-500/30 rounded-xl shadow-lg">
                        <span className="font-mono text-emerald-400 font-semibold tracking-wider text-base">{awb.text}</span>
                        <CopyButton text={awb.text} />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {detectedAWBs.length === 0 && !isProcessing && (
                <div className="mb-6 text-center py-6 px-4 bg-zinc-900/50 rounded-xl border border-white/5">
                  <FileText className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                  <p className="text-zinc-400 text-sm font-medium">No valid AWB numbers found.</p>
                  <p className="text-zinc-500 text-xs mt-1">Please ensure the POD is clearly visible.</p>
                </div>
              )}

              <button
                onClick={processAndUpload}
                disabled={isProcessing || isUploading || detectedAWBs.length === 0}
                className="w-full bg-emerald-500 text-black py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98] mt-auto"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{status || 'Uploading...'}</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-5 h-5" />
                    <span>Upload POD</span>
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
