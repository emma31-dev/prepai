interface DotsLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  text?: string;
}

const DotsLoader = ({ size = 'md', color = '#7c3aed', text }: DotsLoaderProps) => {
  const sizeClasses = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2.5 h-2.5',
    lg: 'w-4 h-4'
  };

  const dotSize = sizeClasses[size];

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <div 
          className={`${dotSize} rounded-full animate-bounce`}
          style={{ 
            backgroundColor: color,
            animationDelay: '0ms',
            animationDuration: '1s'
          }}
        />
        <div 
          className={`${dotSize} rounded-full animate-bounce`}
          style={{ 
            backgroundColor: color,
            animationDelay: '150ms',
            animationDuration: '1s'
          }}
        />
        <div 
          className={`${dotSize} rounded-full animate-bounce`}
          style={{ 
            backgroundColor: color,
            animationDelay: '300ms',
            animationDuration: '1s'
          }}
        />
      </div>
      {text && (
        <span className="text-sm font-medium" style={{ color }}>
          {text}
        </span>
      )}
    </div>
  );
};

export default DotsLoader;
