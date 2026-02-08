interface SkeletonLoaderProps {
  variant?: 'text' | 'card' | 'avatar' | 'button' | 'stat' | 'chart';
  count?: number;
  className?: string;
}

const SkeletonLoader = ({ variant = 'text', count = 1, className = '' }: SkeletonLoaderProps) => {
  const baseClasses = 'animate-pulse bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] rounded';
  
  const variants = {
    text: (
      <div className={`space-y-2 ${className}`}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={`h-4 ${baseClasses}`} style={{ width: `${Math.random() * 30 + 70}%` }} />
        ))}
      </div>
    ),
    card: (
      <div className={`rounded-2xl p-6 ${baseClasses} ${className}`}>
        <div className="space-y-4">
          <div className="h-6 bg-gray-300 rounded w-1/3" />
          <div className="space-y-2">
            <div className="h-4 bg-gray-300 rounded w-full" />
            <div className="h-4 bg-gray-300 rounded w-5/6" />
            <div className="h-4 bg-gray-300 rounded w-4/6" />
          </div>
        </div>
      </div>
    ),
    avatar: (
      <div className={`${baseClasses} rounded-full ${className}`} style={{ width: '80px', height: '80px' }} />
    ),
    button: (
      <div className={`h-10 w-32 ${baseClasses} ${className}`} />
    ),
    stat: (
      <div className={`rounded-2xl p-6 ${baseClasses} ${className}`}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 bg-gray-300 rounded-full" />
          <div className="h-8 w-20 bg-gray-300 rounded" />
          <div className="h-4 w-24 bg-gray-300 rounded" />
        </div>
      </div>
    ),
    chart: (
      <div className={`rounded-2xl p-6 ${baseClasses} ${className}`}>
        <div className="space-y-4">
          <div className="h-6 bg-gray-300 rounded w-1/4" />
          <div className="flex items-end justify-between h-48 gap-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <div 
                key={i} 
                className="flex-1 bg-gray-300 rounded-t"
                style={{ height: `${Math.random() * 60 + 40}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
  };

  return variants[variant];
};

export default SkeletonLoader;
