import { useState, useRef, useEffect } from 'react';

interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob, duration: number) => void;
  onCancel: () => void;
}

const VoiceRecorder = ({ onRecordingComplete, onCancel }: VoiceRecorderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const MAX_RECORDING_TIME = 300; // 5 minutes in seconds

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Setup audio visualization
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      microphone.connect(analyser);
      analyser.fftSize = 256;
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      // Setup media recorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        onRecordingComplete(audioBlob, recordingTime);
        
        // Cleanup
        stream.getTracks().forEach(track => track.stop());
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setError(null);

      // Start timer
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= MAX_RECORDING_TIME) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

      // Start audio level visualization
      visualizeAudio();
    } catch (err) {
      setError('Failed to access microphone. Please check permissions.');
      console.error('Error accessing microphone:', err);
    }
  };

  // Visualize audio levels
  const visualizeAudio = () => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    
    const updateLevel = () => {
      if (!analyserRef.current) return;
      
      analyserRef.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      setAudioLevel(average / 255); // Normalize to 0-1
      
      animationFrameRef.current = requestAnimationFrame(updateLevel);
    };

    updateLevel();
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    }
  };

  // Pause/Resume recording
  const togglePause = () => {
    if (!mediaRecorderRef.current) return;

    if (isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= MAX_RECORDING_TIME) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  // Cancel recording
  const handleCancel = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      
      // Stop all tracks
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    
    onCancel();
  };

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div
          className="p-4 rounded-lg flex items-center gap-3"
          style={{ backgroundColor: '#fef2f2' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <span style={{ color: '#dc2626' }}>{error}</span>
        </div>
      )}

      {/* Recording Interface */}
      <div
        className="rounded-2xl p-8 text-center"
        style={{
          background: 'linear-gradient(135deg, #581c87 0%, #6b21a8 100%)',
        }}
      >
        {/* Microphone Icon with Audio Visualization */}
        <div className="relative w-32 h-32 mx-auto mb-6">
          {/* Pulsing rings */}
          {isRecording && !isPaused && (
            <>
              <div
                className="absolute inset-0 rounded-full animate-ping"
                style={{
                  backgroundColor: 'rgba(168, 85, 247, 0.4)',
                  animationDuration: '2s',
                }}
              />
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  backgroundColor: 'rgba(168, 85, 247, 0.2)',
                  transform: `scale(${1 + audioLevel * 0.5})`,
                  transition: 'transform 0.1s ease-out',
                }}
              />
            </>
          )}
          
          {/* Microphone Icon */}
          <div
            className="absolute inset-0 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: isRecording && !isPaused ? '#a855f7' : '#ffffff',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke={isRecording && !isPaused ? '#ffffff' : '#581c87'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          </div>
        </div>

        {/* Status Text */}
        <h3 className="text-2xl font-bold text-white mb-2">
          {!isRecording ? 'Ready to Record' : isPaused ? 'Recording Paused' : 'Recording...'}
        </h3>
        <p className="text-white opacity-90 mb-6">
          {!isRecording
            ? 'Click the button below to start recording your lecture'
            : 'Speak clearly about the topic you want to create a quiz from'}
        </p>

        {/* Timer */}
        {isRecording && (
          <div className="mb-6">
            <div
              className="inline-block px-6 py-3 rounded-full font-mono text-3xl font-bold"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff' }}
            >
              {formatTime(recordingTime)}
            </div>
            <p className="text-sm text-white opacity-75 mt-2">
              Max: {formatTime(MAX_RECORDING_TIME)}
            </p>
          </div>
        )}

        {/* Audio Level Indicator */}
        {isRecording && !isPaused && (
          <div className="mb-6">
            <div className="flex items-center justify-center gap-1 h-12">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 rounded-full transition-all duration-100"
                  style={{
                    backgroundColor: '#ffffff',
                    height: `${Math.max(8, audioLevel * 100 * (1 - Math.abs(i - 10) / 10))}%`,
                    opacity: 0.8,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex items-center justify-center gap-4">
          {!isRecording ? (
            <>
              <button
                onClick={startRecording}
                className="px-8 py-4 rounded-xl font-semibold text-lg transition-all hover:scale-105"
                style={{ backgroundColor: '#ffffff', color: '#581c87' }}
              >
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="12" r="10" />
                  </svg>
                  Start Recording
                </div>
              </button>
              <button
                onClick={handleCancel}
                className="px-6 py-4 rounded-xl font-semibold transition-all hover:bg-white/10"
                style={{ color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.3)' }}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={togglePause}
                className="px-6 py-4 rounded-xl font-semibold transition-all hover:bg-white/10"
                style={{ color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.5)' }}
              >
                {isPaused ? (
                  <div className="flex items-center gap-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    Resume
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                    Pause
                  </div>
                )}
              </button>
              <button
                onClick={stopRecording}
                className="px-8 py-4 rounded-xl font-semibold transition-all hover:scale-105"
                style={{ backgroundColor: '#ffffff', color: '#581c87' }}
              >
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="6" width="12" height="12" />
                  </svg>
                  Stop & Generate Quiz
                </div>
              </button>
              <button
                onClick={handleCancel}
                className="px-6 py-4 rounded-xl font-semibold transition-all hover:bg-white/10"
                style={{ color: '#ffffff', border: '2px solid rgba(255, 255, 255, 0.3)' }}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tips */}
      <div
        className="rounded-xl p-4"
        style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}
      >
        <h4 className="font-semibold mb-2" style={{ color: '#171717' }}>
          💡 Recording Tips
        </h4>
        <ul className="space-y-1 text-sm" style={{ color: '#64748b' }}>
          <li>• Speak clearly and at a moderate pace</li>
          <li>• Cover key concepts, definitions, and examples</li>
          <li>• Mention important dates, names, or formulas</li>
          <li>• Maximum recording time: 5 minutes</li>
        </ul>
      </div>
    </div>
  );
};

export default VoiceRecorder;
