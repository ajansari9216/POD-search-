import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Navigation } from './components/Navigation';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Search from './pages/Search';
import History from './pages/History';
import PodDetail from './pages/PodDetail';
import './index.css';

function App() {
  return (
    <BrowserRouter>
      <Toaster 
        position="top-center" 
        toastOptions={{
          style: {
            background: '#18181b',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.1)',
          }
        }} 
      />
      <Routes>
        <Route path="/" element={<><Dashboard /><Navigation /></>} />
        <Route path="/upload" element={<><Upload /><Navigation /></>} />
        <Route path="/search" element={<><Search /><Navigation /></>} />
        <Route path="/history" element={<><History /><Navigation /></>} />
        <Route path="/pod/:id" element={<PodDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
