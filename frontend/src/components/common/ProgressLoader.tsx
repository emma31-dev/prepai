interface ProgressLoaderProps {
  progress?: number; // 0-100, if undefined shows indeterminate
  color?: string;
  height?: 'sm' | 'md' | 'lg';
  showPercentage?: boolean;
  text?: string;
}

const ProgressLoader = ({ 
  progress, 
  color = '#7c3aed',
  height = 'md',
  showPercentage = false,
  text
}: ProgressLoaderProps) => {
  const heightClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3'
  };

  const isIndeterminate = progress === undefined;

  return (
    <div className="w-full space-y-2">
      {(text || showPercentage) && (
        <div className="flex items-center justify-between text-sm">
          {text && <span style={{ color }}>{text}</span>}
          {showPercentage && !isIndeterminate && (
            <span className="font-medium" style={{ color }}>{progress}%</span>
          )}
        </div>
      )}
      <div 
        className={`w-full ${heightClasses[height]} bg-gray-200 rounded-full overflow-hidden`}
      >
        {isIndeterminate ? (
          <div 
            className="h-full rounded-full animate-[shimmer_1.5s_ease-in-out_infinite]"
            style={{ 
              background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
              width: '50%',
            }}
          />
        ) : (
          <div 
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{ 
              width: `${progress}%`,
              backgroundColor: color
            }}
          />
        )}
      </div>
    </div>
  );
};

export default ProgressLoader;
