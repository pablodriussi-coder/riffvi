import React, { useState } from 'react';
import { StepUpload } from './components/StepUpload';
import { StepRecord } from './components/StepRecord';
import { StepEdit } from './components/StepEdit';
import { AppStep } from './types';

function App() {
  const [step, setStep] = useState<AppStep>(AppStep.UPLOAD);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);

  const handleFileSelect = (file: File) => {
    setAudioFile(file);
    setStep(AppStep.RECORD);
  };

  const handleRecordingFinished = (blob: Blob) => {
    setVideoBlob(blob);
    setStep(AppStep.EDIT);
  };

  const handleReset = () => {
    // Basic cleanup
    setVideoBlob(null);
    setStep(AppStep.UPLOAD);
    // Note: audioFile is kept if we wanted to allow "Record Again" with same song, 
    // but here we go full reset for simplicity.
    setAudioFile(null);
  };

  const handleBackToUpload = () => {
      setAudioFile(null);
      setStep(AppStep.UPLOAD);
  };

  return (
    <div className="h-screen w-full bg-black text-white flex justify-center items-center">
      <div className="w-full h-full md:max-w-md md:h-[90vh] md:border md:border-gray-800 md:rounded-3xl shadow-2xl overflow-hidden bg-gray-950 relative">
        
        {step === AppStep.UPLOAD && (
          <StepUpload onFileSelect={handleFileSelect} />
        )}

        {step === AppStep.RECORD && audioFile && (
          <StepRecord 
            audioFile={audioFile} 
            onFinished={handleRecordingFinished} 
            onBack={handleBackToUpload}
          />
        )}

        {step === AppStep.EDIT && videoBlob && (
          <StepEdit 
            videoBlob={videoBlob} 
            onReset={handleReset} 
          />
        )}

      </div>
    </div>
  );
}

export default App;