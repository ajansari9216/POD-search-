import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 images
  app.use(express.json({ limit: '50mb' }));

  app.post('/api/ocr', async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ code: 'MISSING_API_KEY', error: 'GEMINI_API_KEY is missing. Please add your Gemini API key in the AI Studio Settings (Secrets panel).' });
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const imagePart = {
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: imageBase64,
        },
      };

      const promptString = 'Extract all text from this image precisely as it appears, paying EXTREMELY close attention to alphanumeric tracking numbers (AWBs). Look specifically for sequences starting with "SF" or "R", followed by 10 digits, and ending with "AJI" or "NYK" (e.g., R2338375985AJI, SF3507448673AJI). Do not hallucinate, but ensure these strings are extracted accurately if they appear. Do not format the output or add conversational text. Return only the raw text found in the image.';
      const textPart = {
        text: promptString,
      };

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: { parts: [imagePart, textPart] },
      });

      // Send both the text and the entire response object for debugging
      res.json({ 
        text: response.text || '',
        rawResponse: response
      });
    } catch (error: any) {
      console.error('OCR Error:', error);
      res.status(500).json({ error: error.message || 'Failed to process OCR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
