import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', inverted = false }) => {
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const bg = inverted ? 'bg-white' : 'bg-[#15803D]';
  const fg = inverted ? '#15803D' : '#FFFFFF';

  return (
    <div
      className={`${dim} ${bg} rounded-lg flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]" fill="none">
        <polygon
          points="32,6 54,19 54,45 32,58 10,45 10,19"
          stroke={fg}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M19 23H45L48 31H16L19 23Z" fill={fg} />
        <rect x="24" y="24" width="3" height="6" rx="1" fill={inverted ? '#FFFFFF' : '#15803D'} />
        <rect x="30.5" y="24" width="3" height="6" rx="1" fill={inverted ? '#FFFFFF' : '#15803D'} />
        <rect x="37" y="24" width="3" height="6" rx="1" fill={inverted ? '#FFFFFF' : '#15803D'} />
        <path
          d="M32 47C23 46 18 40 17 34C24 34 30 39 32 47Z"
          stroke={fg}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M32 47C41 46 46 40 47 34C40 34 34 39 32 47Z"
          stroke={fg}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
