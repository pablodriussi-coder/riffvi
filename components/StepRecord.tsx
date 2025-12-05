import React, { useEffect, useRef, useState, useMemo } from 'react';

interface StepRecordProps {
  audioFile: File;
  onFinished: (recordedBlob: Blob, duration: number) => void;
  onBack: () => void;
}

export const StepRecord: React.FC<StepRecordProps> = ({ audioFile, onFinished, onBack }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [streamReady, setStreamReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [isMicMuted, setIsMicMuted] = useState(false);

  // Use useMemo to create a stable URL that doesn't change on re-renders
  const audioUrl = useMemo(() => URL.createObjectURL(audioFile), [audioFile]);

  // Clean up the URL when component unmounts
  useEffect(() => {
    return () => {
      URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Refs for HTML Elements
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Refs for Logic
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const micGainRef = useRef<GainNode | null>(null);

  // Initialize Camera and Audio Context
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;

    const setupMedia = async () => {
      try {
        // 1. Get User Media (Camera + Mic)
        const cameraStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          } 
        });
        
        activeStream = cameraStream;
        streamRef.current = cameraStream;

        if (videoRef.current) {
          videoRef.current.srcObject = cameraStream;
          videoRef.current.muted = true; // Mute preview to avoid feedback
        }

        // 2. Setup Audio Context
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;

        // 3. Create Destination for Recorder (Mixer)
        const recorderDest = audioCtx.createMediaStreamDestination();

        // 4. Setup Microphone Source
        const micSource = audioCtx.createMediaStreamSource(cameraStream);
        // Gain for mic to balance with music and allow muting
        const micGain = audioCtx.createGain();
        micGain.gain.value = 0.8; 
        micGainRef.current = micGain; // Store ref to toggle later
        
        micSource.connect(micGain);
        micGain.connect(recorderDest); 

        // 5. Setup Music Source
        if (audioRef.current) {
            if (!sourceNodeRef.current) {
                const musicSource = audioCtx.createMediaElementSource(audioRef.current);
                sourceNodeRef.current = musicSource;
                
                // Connect to Recorder (Video file)
                musicSource.connect(recorderDest);
                
                // Connect to Speakers (Monitor) - THIS IS CRITICAL for hearing the song
                musicSource.connect(audioCtx.destination);
            }
        }

        // 6. Combine Camera Video + Mixed Audio
        const mixedTracks = [
            ...cameraStream.getVideoTracks(),
            ...recorderDest.stream.getAudioTracks()
        ];
        
        const combinedStream = new MediaStream(mixedTracks);

        // 7. Setup Recorder
        const recorder = new MediaRecorder(combinedStream, {
            mimeType: 'video/webm;codecs=vp8,opus'
        });

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            chunksRef.current.push(e.data);
          }
        };

        mediaRecorderRef.current = recorder;
        setStreamReady(true);

      } catch (err) {
        console.error("Error accessing media devices:", err);
        alert("Camera or Microphone access denied. Please verify permissions.");
      }
    };

    setupMedia();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close();
      }
    };
  }, []);

  // Handle Mic Toggle
  const toggleMic = () => {
      if (micGainRef.current) {
          const newMuted = !isMicMuted;
          // If muted, set gain to 0, else 0.8
          micGainRef.current.gain.setValueAtTime(newMuted ? 0 : 0.8, audioContextRef.current?.currentTime || 0);
          setIsMicMuted(newMuted);
      }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setTotalDuration(audioRef.current.duration);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleAudioEnded = () => {
    if (isRecording) {
      stopRecording();
    }
  };

  const startRecording = async () => {
    if (!mediaRecorderRef.current || !audioRef.current || !audioContextRef.current) return;

    try {
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      if (isPaused) {
        mediaRecorderRef.current.resume();
        await audioRef.current.play();
        setIsPaused(false);
      } else {
        chunksRef.current = [];
        mediaRecorderRef.current.start(100);
        await audioRef.current.play();
      }
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording/playback:", error);
    }
  };

  const pauseRecording = () => {
    if (!mediaRecorderRef.current || !audioRef.current) return;
    
    mediaRecorderRef.current.pause();
    audioRef.current.pause();
    setIsRecording(true);
    setIsPaused(true);
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current || !audioRef.current) return;

    mediaRecorderRef.current.onstop = () => {
       const blob = new Blob(chunksRef.current, { type: 'video/webm' });
       onFinished(blob, totalDuration);
    };

    mediaRecorderRef.current.stop();
    audioRef.current.pause();
    
    setIsRecording(false);
    setIsPaused(false);
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = totalDuration ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className="relative h-full flex flex-col bg-black">
      {/* Hidden Audio */}
      <audio 
        ref={audioRef} 
        src={audioUrl} 
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleAudioEnded}
        crossOrigin="anonymous"
        className="hidden" 
      />

      {/* Camera Viewfinder */}
      <div className="flex-1 relative overflow-hidden rounded-xl bg-gray-900 mx-2 mt-2 group">
        {!streamReady && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                Loading Camera...
            </div>
        )}
        <video 
          ref={videoRef} 
          autoPlay 
          muted 
          playsInline 
          className="absolute inset-0 w-full h-full object-cover transform -scale-x-100" 
        />
        
        {/* Overlay UI: Top */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10">
             <button onClick={onBack} className="bg-black/40 backdrop-blur px-3 py-1 rounded-full text-sm font-medium hover:bg-black/60 text-white">
                 ← Back
             </button>
             
             {/* Mic Toggle */}
             <button 
                onClick={toggleMic}
                className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold backdrop-blur transition-colors ${isMicMuted ? 'bg-red-500/80 text-white' : 'bg-black/40 text-white'}`}
             >
                {isMicMuted ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12.732a1 1 0 01-1.707.707L4.586 14H2a1 1 0 01-1-1V7a1 1 0 011-1h2.586l3.707-3.414a1 1 0 011.09-.51zM17.657 16.657a1 1 0 001.414-1.414l-1.414-1.414a1 1 0 00-1.414 1.414l1.414 1.414zm-1.414-5.657a1 1 0 001.414-1.414l-1.414-1.414a1 1 0 00-1.414 1.414l1.414 1.414z" clipRule="evenodd" /></svg>
                      Muted
                    </>
                ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" /></svg>
                      Mic On
                    </>
                )}
             </button>

             <div className={`bg-red-600/90 text-white text-xs px-2 py-1 rounded font-bold transition-opacity duration-300 ${isRecording && !isPaused ? 'opacity-100 animate-pulse' : 'opacity-0'}`}>
                 REC
             </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="px-6 pt-4 pb-2">
         <div className="flex justify-between text-xs text-gray-400 mb-1 font-mono">
             <span>{formatTime(currentTime)}</span>
             <span>{formatTime(totalDuration)}</span>
         </div>
         <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
             <div 
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-100 ease-linear"
                style={{ width: `${progressPercent}%` }}
             />
         </div>
      </div>

      {/* Controls */}
      <div className="p-6 pb-8 flex items-center justify-center gap-8">
         {/* Cancel / Reset */}
         {isRecording && (
             <button 
                onClick={() => stopRecording()} 
                className="w-12 h-12 rounded-full bg-gray-800 text-white flex items-center justify-center hover:bg-gray-700"
                title="Finish Early"
             >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                 </svg>
             </button>
         )}

         {/* Main Action Button */}
         {!isRecording ? (
             <button 
                onClick={startRecording}
                disabled={!streamReady}
                className={`w-20 h-20 rounded-full border-4 border-white flex items-center justify-center relative group transition-all ${!streamReady ? 'opacity-50 grayscale' : ''}`}
             >
                <div className="w-16 h-16 rounded-full bg-red-500 group-hover:bg-red-600 transition-colors" />
             </button>
         ) : (
            isPaused ? (
                <button 
                    onClick={startRecording} // Resume
                    className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center relative group"
                >
                     <div className="w-16 h-16 rounded-full bg-red-500 group-hover:bg-red-600 transition-colors flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        </svg>
                     </div>
                </button>
            ) : (
                <button 
                    onClick={pauseRecording}
                    className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center relative group"
                >
                    <div className="w-10 h-10 rounded bg-red-500 group-hover:bg-red-600 transition-all" />
                </button>
            )
         )}

         {/* Done Button (appears if paused) */}
         {isPaused && (
             <button 
                onClick={stopRecording}
                className="w-12 h-12 rounded-full bg-green-600 text-white flex items-center justify-center hover:bg-green-500 animate-bounce"
             >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                 </svg>
             </button>
         )}
      </div>
    </div>
  );
};