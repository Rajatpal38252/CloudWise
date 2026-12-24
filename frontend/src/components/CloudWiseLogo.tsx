import { cn } from '../lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function CloudWiseLogo({ size = 'md', showText = true, className }: LogoProps) {
  const dims = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className={cn('relative shrink-0', dims)}>
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
          <defs>
            <linearGradient id="cwGrad" x1="4" y1="6" x2="44" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00D9FF" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#cwGrad)" fillOpacity="0.14" stroke="url(#cwGrad)" strokeWidth="1.5" />
          <path
            d="M15.5 31.5H33.2C36.4 31.5 39 29 39 25.8C39 22.9 36.8 20.5 34 20.2C33.1 15.8 29.3 12.5 24.6 12.5C20.2 12.5 16.4 15.5 15.4 19.7C12.3 20 9.8 22.6 9.8 25.8C9.8 29 12.3 31.5 15.5 31.5Z"
            stroke="url(#cwGrad)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="#070B14"
            fillOpacity="0.55"
          />
          <line x1="18" y1="24" x2="24.5" y2="19.5" stroke="#00D9FF" strokeWidth="1.4" strokeOpacity="0.85" />
          <line x1="24.5" y1="19.5" x2="31" y2="24.5" stroke="#8B5CF6" strokeWidth="1.4" strokeOpacity="0.85" />
          <line x1="18" y1="24" x2="24.5" y2="27.2" stroke="#00D9FF" strokeWidth="1.4" strokeOpacity="0.65" />
          <line x1="31" y1="24.5" x2="24.5" y2="27.2" stroke="#8B5CF6" strokeWidth="1.4" strokeOpacity="0.65" />
          <circle cx="18" cy="24" r="2.2" fill="#00D9FF" />
          <circle cx="24.5" cy="19.5" r="2.4" fill="#FFFFFF" />
          <circle cx="31" cy="24.5" r="2.2" fill="#8B5CF6" />
          <circle cx="24.5" cy="27.2" r="1.9" fill="#10B981" />
        </svg>
      </div>
      {showText && (
        <span className={cn('font-display font-bold tracking-tight text-slate-900 dark:text-white', textSize)}>
          Cloud<span className="text-cyan-600 dark:text-[#00D9FF]">Wise</span>
        </span>
      )}
    </div>
  );
}
