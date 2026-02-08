interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'primary' | 'white' | 'gray';
  text?: string;
  fullScreen?: boolean;
}

const LoadingSpinner = ({ 
  size = 'md', 
  variant = 'primary',
  text,
  fullScreen = false
}: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const colors = {
    primary: '#7c3aed',
    white: '#ffffff',
    gray: '#6b7280'
  };

  const Spinner = () => (
    <div className="relative inline-flex">
      <div 
        className={`${sizeClasses[size]} rounded-full border-4 border-opacity-20 animate-spin`}
        style={{ 
          borderColor: colors[variant],
          borderTopColor: 'transparent'
        }}
      />
      <div 
        className="absolute inset-0 rounded-full border-4 border-transparent animate-pulse"
        style={{ 
          borderTopColor: colors[variant],
          opacity: 0.5
        }}
      />
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-50">
        <div className="flex flex-col items-center gap-4">
          <Spinner />
          {text && (
            <p className="text-sm font-medium animate-pulse" style={{ color: colors[variant] }}>
              {text}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Spinner />
      {text && (
        <p className="text-sm font-medium animate-pulse" style={{ color: colors[variant] }}>
          {text}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
