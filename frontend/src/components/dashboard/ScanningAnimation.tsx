import { useEffect, useState } from 'react';

interface ScanningAnimationProps {
  fileName: string;
  filePreview?: string;
}

const ScanningAnimation = ({ fileName, filePreview }: ScanningAnimationProps) => {
  const [scanProgress, setScanProgress] = useState(0);

  useEffect(() => {
    // Animate scan line from top to bottom
    const duration = 3000; // 3 seconds per scan
    const interval = 50; // Update every 50ms
    const steps = duration / interval;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      setScanProgress((currentStep / steps) * 100);
      
      if (currentStep >= steps) {
        currentStep = 0; // Loop the animation
      }
    }, interval);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Background - File Preview or Placeholder */}
      <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: '#0f172a' }}>
        {filePreview ? (
          <img 
            src={filePreview} 
            alt={fileName}
            className="w-full h-full object-contain opacity-40"
          />
        ) : (
          <div className="text-center">
            <svg 
              width="64" 
              height="64" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#475569" 
              strokeWidth="1.5"
              className="mx-auto mb-4 opacity-40"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <p className="text-sm" style={{ color: '#475569' }}>{fileName}</p>
          </div>
        )}
      </div>

      {/* Scanning Line with Glow Effect */}
      <div 
        className="absolute left-0 right-0 h-1 transition-all duration-50 ease-linear"
        style={{ 
          top: `${scanProgress}%`,
          background: 'linear-gradient(90deg, transparent, #7c3aed 20%, #a855f7 50%, #7c3aed 80%, transparent)',
          boxShadow: '0 0 20px 4px rgba(124, 58, 237, 0.8), 0 0 40px 8px rgba(168, 85, 247, 0.4)',
          filter: 'blur(1px)',
        }}
      />

      {/* Additional glow effect above the line */}
      <div 
        className="absolute left-0 right-0 h-16 transition-all duration-50 ease-linear pointer-events-none"
        style={{ 
          top: `${Math.max(0, scanProgress - 8)}%`,
          background: 'linear-gradient(to bottom, transparent, rgba(124, 58, 237, 0.3), transparent)',
          filter: 'blur(8px)',
        }}
      />

      {/* Grid Overlay for Tech Effect */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(124, 58, 237, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(124, 58, 237, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px',
        }}
      />

      {/* Status Text Overlay */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div 
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: '#7c3aed', animationDelay: '0ms' }}
            />
            <div 
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: '#7c3aed', animationDelay: '150ms' }}
            />
            <div 
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: '#7c3aed', animationDelay: '300ms' }}
            />
          </div>
          <span className="text-sm font-mono font-semibold" style={{ color: '#a855f7' }}>
            AI ANALYZING
          </span>
        </div>
        <span className="text-xs font-mono" style={{ color: '#64748b' }}>
          {Math.round(scanProgress)}%
        </span>
      </div>

      {/* Corner Brackets for Scanner Effect */}
      <svg 
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity: 0.6 }}
      >
        {/* Top Left */}
        <path d="M 20 10 L 20 20 L 10 20" stroke="#7c3aed" strokeWidth="2" fill="none" />
        {/* Top Right */}
        <path d="M calc(100% - 20) 10 L calc(100% - 20) 20 L calc(100% - 10) 20" stroke="#7c3aed" strokeWidth="2" fill="none" />
        {/* Bottom Left */}
        <path d="M 20 calc(100% - 10) L 20 calc(100% - 20) L 10 calc(100% - 20)" stroke="#7c3aed" strokeWidth="2" fill="none" />
        {/* Bottom Right */}
        <path d="M calc(100% - 20) calc(100% - 10) L calc(100% - 20) calc(100% - 20) L calc(100% - 10) calc(100% - 20)" stroke="#7c3aed" strokeWidth="2" fill="none" />
      </svg>
    </div>
  );
};

export default ScanningAnimation;
