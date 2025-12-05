import React, { useRef, useState, useEffect } from 'react';
import { Button } from './Button';
import { VideoFilter, FILTERS, TransitionType } from '../types';
import { generateCaption } from '../services/geminiService';

interface StepEditProps {
  videoBlob: Blob;
  onReset: () => void;
}

export const StepEdit: React.FC<StepEditProps> = ({ videoBlob, onReset }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<VideoFilter>(FILTERS[0]);
  const [caption, setCaption] = useState<string>('');
  const [isGeneratingCaption, setIsGeneratingCaption] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // New Features
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [activeTransition, setActiveTransition] = useState<TransitionType>('none');
  const [trimRange, setTrimRange] = useState<[number, number]>([0, 0]);
  const [videoDuration, setVideoDuration] = useState(0);

  useEffect(() => {
    const url = URL.createObjectURL(videoBlob);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoBlob]);

  useEffect(() => {
    if (videoRef.current) {
        videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleLoadedMetadata = () => {
      if (videoRef.current) {
          const duration = videoRef.current.duration;
          setVideoDuration(duration);
          setTrimRange([0, duration]);
      }
  };

  const handleTimeUpdate = () => {
      if (!videoRef.current) return;
      const current = videoRef.current.currentTime;
      
      // Loop if out of trim bounds
      if (current >= trimRange[1]) {
          videoRef.current.currentTime = trimRange[0];
          // Re-trigger play to ensure smooth loop
          if (!videoRef.current.paused) videoRef.current.play();
      } else if (current < trimRange[0]) {
           videoRef.current.currentTime = trimRange[0];
      }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `rhythmcam-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleGenerateCaption = async () => {
    if (!videoRef.current) return;
    
    setIsGeneratingCaption(true);
    setCaption('');

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
        ctx.filter = activeFilter.style.filter || 'none'; 
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        
        const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
        const mood = activeFilter.name === 'Normal' ? 'energetic' : activeFilter.name.toLowerCase();
        
        const generatedText = await generateCaption(base64Image, mood);
        setCaption(generatedText);
    }
    
    setIsGeneratingCaption(false);
  };

  // Helper to format time
  const formatTime = (time: number) => {
      const mins = Math.floor(time / 60);
      const secs = Math.floor(time % 60);
      const ms = Math.floor((time % 1) * 10);
      return `${mins}:${secs.toString().padStart(2, '0')}.${ms}`;
  };

  // Transition Styles
  const getTransitionStyle = () => {
      switch(activeTransition) {
          case 'fade': return 'animate-[fade_1s_ease-in-out]';
          case 'slide': return 'animate-[slide_1s_ease-in-out]';
          case 'zoom': return 'animate-[zoom_1s_ease-in-out]';
          case 'blur': return 'animate-[blur_1s_ease-in-out]';
          default: return '';
      }
  };

  return (
    <div className="h-full flex flex-col bg-gray-900 overflow-hidden">
      {/* Add keyframe styles dynamically */}
      <style>{`
        @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(0); } }
        @keyframes zoom { from { transform: scale(0.5); } to { transform: scale(1); } }
        @keyframes blur { from { filter: blur(10px); } to { filter: blur(0); } }
      `}</style>

      {/* Header */}
      <div className="flex justify-between items-center p-3 bg-black/50 backdrop-blur-md sticky top-0 z-20">
        <button onClick={onReset} className="text-gray-400 hover:text-white font-medium text-xs">
          Discard
        </button>
        <h2 className="text-white font-bold text-sm">Edit Reel</h2>
        <Button variant="primary" onClick={handleDownload} className="text-xs px-3 py-1.5 h-8">
          Save
        </Button>
      </div>

      {/* Video Preview */}
      <div className="flex-1 relative flex items-center justify-center bg-black overflow-hidden group" onClick={togglePlay}>
         {/* Container for Transitions */}
         <div className={`w-full h-full flex items-center justify-center ${isPlaying ? '' : ''}`}> 
            {/* We apply the transition keyframe on the wrapper when playing starts or loops, simplified here by class application */}
            <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                className={`max-h-full max-w-full object-contain transition-all duration-300 ${activeFilter.class} ${isPlaying ? getTransitionStyle() : ''}`}
                style={activeFilter.style}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />
         </div>

         {!isPlaying && (
             <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none z-10">
                 <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                 </div>
             </div>
         )}
      </div>

      {/* Editing Controls Container */}
      <div className="bg-gray-900 border-t border-gray-800 max-h-[50%] overflow-y-auto">
          
          {/* Trimming UI */}
          <div className="px-4 py-3">
              <div className="flex justify-between text-xs text-gray-400 mb-2">
                  <span>Trim: {formatTime(trimRange[0])} - {formatTime(trimRange[1])}</span>
              </div>
              <div className="relative h-6">
                  {/* Background Track */}
                  <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-700 rounded -translate-y-1/2"></div>
                  {/* Active Track */}
                  <div 
                    className="absolute top-1/2 h-1 bg-purple-500 rounded -translate-y-1/2"
                    style={{
                        left: `${(trimRange[0] / videoDuration) * 100}%`,
                        right: `${100 - (trimRange[1] / videoDuration) * 100}%`
                    }}
                  ></div>
                  
                  {/* Start Slider */}
                  <input 
                    type="range" 
                    min={0} 
                    max={videoDuration} 
                    step={0.1}
                    value={trimRange[0]}
                    onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (val < trimRange[1]) setTrimRange([val, trimRange[1]]);
                    }}
                    className="absolute inset-0 w-full opacity-0 cursor-pointer pointer-events-auto z-20" 
                  />
                  {/* Visual Thumb Start */}
                  <div 
                    className="absolute top-1/2 w-4 h-4 bg-white rounded-full shadow border border-gray-300 -translate-y-1/2 -ml-2 pointer-events-none z-10"
                    style={{ left: `${(trimRange[0] / videoDuration) * 100}%` }}
                  ></div>

                   {/* End Slider - overlapping trick requires carefully managing z-index or specific logic. 
                       Here we use a simplified UI with two separate inputs for robustness in this snippet context. */}
              </div>
              
              {/* Simplified Two Range Inputs for Clarity if the overlap fails */}
              <div className="flex gap-2 mt-2">
                 <div className="flex-1">
                    <label className="text-[10px] text-gray-500">Start</label>
                    <input 
                        type="range" className="w-full h-1 bg-gray-700 rounded appearance-none"
                        min={0} max={videoDuration} step={0.1}
                        value={trimRange[0]}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setTrimRange([Math.min(val, trimRange[1] - 0.5), trimRange[1]]);
                        }}
                    />
                 </div>
                 <div className="flex-1">
                    <label className="text-[10px] text-gray-500">End</label>
                    <input 
                        type="range" className="w-full h-1 bg-gray-700 rounded appearance-none"
                        min={0} max={videoDuration} step={0.1}
                        value={trimRange[1]}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setTrimRange([trimRange[0], Math.max(val, trimRange[0] + 0.5)]);
                        }}
                    />
                 </div>
              </div>
          </div>

          {/* Tool Tabs */}
          <div className="flex overflow-x-auto px-4 py-2 gap-2 border-b border-gray-800">
             {/* Speed Controls */}
             <div className="flex items-center gap-1 bg-black/40 rounded-lg p-1 shrink-0">
                 <span className="text-[10px] text-gray-500 uppercase font-bold px-2">Speed</span>
                 {[0.5, 1, 1.5, 2].map(speed => (
                     <button
                        key={speed}
                        onClick={() => setPlaybackSpeed(speed)}
                        className={`px-2 py-1 text-xs rounded ${playbackSpeed === speed ? 'bg-gray-700 text-white font-bold' : 'text-gray-400 hover:text-white'}`}
                     >
                         {speed}x
                     </button>
                 ))}
             </div>

             {/* Transitions */}
             <div className="flex items-center gap-1 bg-black/40 rounded-lg p-1 shrink-0">
                 <span className="text-[10px] text-gray-500 uppercase font-bold px-2">Trans</span>
                 {(['none', 'fade', 'slide', 'zoom'] as TransitionType[]).map(t => (
                     <button
                        key={t}
                        onClick={() => setActiveTransition(t)}
                        className={`px-2 py-1 text-xs rounded capitalize ${activeTransition === t ? 'bg-purple-900/50 text-purple-300 border border-purple-500/30' : 'text-gray-400'}`}
                     >
                         {t}
                     </button>
                 ))}
             </div>
          </div>

          {/* Filter Selector */}
          <div className="p-4 overflow-x-auto">
            <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Filters</h3>
            <div className="flex gap-3">
              {FILTERS.map((filter) => (
                <button
                  key={filter.name}
                  onClick={() => setActiveFilter(filter)}
                  className={`flex flex-col items-center gap-1 shrink-0 transition-all ${activeFilter.name === filter.name ? 'opacity-100' : 'opacity-50 hover:opacity-80'}`}
                >
                  <div 
                    className={`w-12 h-12 rounded-md overflow-hidden border-2 ${activeFilter.name === filter.name ? 'border-purple-500 scale-105' : 'border-transparent'}`}
                  >
                      <div className={`w-full h-full bg-gradient-to-br from-blue-400 to-purple-600 ${filter.class}`} style={filter.style} />
                  </div>
                  <span className={`text-[10px] ${activeFilter.name === filter.name ? 'text-purple-400 font-bold' : 'text-gray-400'}`}>
                    {filter.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* AI Caption Section */}
          <div className="px-4 pb-6">
              <div className="flex items-center gap-3">
                  <div className="flex-1 bg-black/30 rounded px-3 py-2 border border-gray-800">
                      {caption ? (
                           <p className="text-xs text-gray-300">
                               <span className="text-purple-400 font-bold mr-2">AI:</span>
                               {caption}
                           </p>
                      ) : (
                          <p className="text-xs text-gray-600 italic">Generate a caption for your video...</p>
                      )}
                  </div>
                  <Button 
                    variant="ghost" 
                    onClick={handleGenerateCaption} 
                    disabled={isGeneratingCaption}
                    className="shrink-0 h-9 text-xs border border-purple-500/50 text-purple-300 px-3"
                  >
                     {isGeneratingCaption ? "..." : "AI Caption"}
                  </Button>
              </div>
          </div>
      </div>
    </div>
  );
};