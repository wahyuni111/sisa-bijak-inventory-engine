import React from 'react';

interface OrganicLogoProps {
  className?: string;
}

/**
 * Custom Organic Non-Green Brand Emblem for SISA-BIJAK.
 * Combines warm culinary ceramic vessel curves, golden grain droplet,
 * and rising aromatic steam waves in Saffron Gold & Terracotta.
 */
export const OrganicLogo: React.FC<OrganicLogoProps> = ({ className = 'w-10 h-10' }) => {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-espresso-800 via-espresso-900 to-terracotta-900 border border-gold-400/40 flex items-center justify-center shadow-gold-glow shrink-0`}
      aria-label="Logo Organik SISA-BIJAK"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-7 h-7"
      >
        <defs>
          <linearGradient id="organicGoldGrad" x1="6" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5EED5" />
            <stop offset="50%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#C85A32" />
          </linearGradient>
        </defs>
        {/* Rising organic steam / flavor waves */}
        <path
          d="M14.5 14.5C13.5 11.8 15.8 9.8 15 7.2"
          stroke="#E5A93B"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M20.5 13.5C19.3 10.2 22 8.2 20.8 5"
          stroke="#F5EED5"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M26 14.8C25.2 12.2 27.2 10.4 26.4 8"
          stroke="#D97754"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Organic clay bowl / rounded culinary curve */}
        <path
          d="M7.5 19.5C7.5 27.2 13 32.5 20 32.5C27 32.5 32.5 27.2 32.5 19.5C28.5 21 24.5 21.5 20 21.5C15.5 21.5 11.5 21 7.5 19.5Z"
          fill="url(#organicGoldGrad)"
        />
        {/* Organic seed/grain inlay inside bowl rim */}
        <path
          d="M13 24.5C15.2 26.4 17.6 27.2 20 27.2C22.4 27.2 24.8 26.4 27 24.5"
          stroke="#1C1917"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
      </svg>
    </div>
  );
};
