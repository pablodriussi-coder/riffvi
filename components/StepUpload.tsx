import React, { useRef } from 'react';
import { Button } from './Button';

interface StepUploadProps {
  onFileSelect: (file: File) => void;
}

export const StepUpload: React.FC<StepUploadProps> = ({ onFileSelect }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-6 animate-fade-in">
      <div className="mb-8 relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative bg-black rounded-full p-8 ring-1 ring-white/10">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
          </svg>
        </div>
      </div>

      <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600 mb-4">
        RhythmCam
      </h1>
      <p className="text-gray-400 mb-8 max-w-md text-lg">
        Create viral music videos instantly. Upload a track, record your takes, and let the rhythm guide your flow.
      </p>

      <input
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
        className="hidden"
        ref={fileInputRef}
      />

      <Button onClick={() => fileInputRef.current?.click()} className="text-lg px-10 py-4">
        Select Music Track
      </Button>
      
      <p className="mt-4 text-xs text-gray-600 uppercase tracking-widest">
        Supports MP3, WAV, AAC
      </p>
    </div>
  );
};