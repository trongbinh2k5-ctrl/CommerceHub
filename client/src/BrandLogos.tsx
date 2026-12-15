import type { ReactNode } from 'react';

type LogoDef = { viewBox: string; render: () => ReactNode };

const LOGOS: Record<string, LogoDef> = {
  apple: {
    viewBox: '0 0 112 28',
    render: () => (
      <g fill="#111827">
        <path d="M18.6 14.9c0-2.6 2.1-3.9 2.2-4-1.2-1.7-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.1 2.5-1.8 3.1-.5 7.7 1.2 10.2.8 1.2 1.8 2.6 3.1 2.5 1.3-.1 1.7-.8 3.3-.8 1.5 0 2 .8 3.3.8 1.4 0 2.2-1.2 3-2.4 1-1.4 1.3-2.8 1.4-2.8-.1-.1-2.5-1-2.5-4zM16 7.3c.7-.8 1.1-2 1-3.2-1 .1-2.2.7-2.9 1.5-.6.7-1.1 1.9-1 3 1.1.1 2.2-.5 2.9-1.3z" />
        <text
          x="30"
          y="19.5"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="14.5"
          fontWeight="600"
          letterSpacing="-0.02em"
        >
          MacBook
        </text>
      </g>
    ),
  },
  asus: {
    viewBox: '0 0 92 24',
    render: () => (
      <g
        fill="#00539B"
        fontFamily="Arial, sans-serif"
        fontWeight="900"
        fontSize="18"
        fontStyle="italic"
        letterSpacing="0.06em"
      >
        <text x="46" y="18.5" textAnchor="middle">
          ASUS
        </text>
      </g>
    ),
  },
  hp: {
    viewBox: '0 0 36 36',
    render: () => (
      <g>
        <circle cx="18" cy="18" r="15" fill="#0096D6" />
        <text
          x="18"
          y="23.5"
          textAnchor="middle"
          fill="#fff"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="18"
        >
          hp
        </text>
      </g>
    ),
  },
  acer: {
    viewBox: '0 0 84 24',
    render: () => (
      <text
        x="42"
        y="18.5"
        textAnchor="middle"
        fill="#76B900"
        fontFamily="system-ui, sans-serif"
        fontWeight="800"
        fontStyle="italic"
        fontSize="19"
        letterSpacing="-0.03em"
      >
        acer
      </text>
    ),
  },
  lenovo: {
    viewBox: '0 0 96 24',
    render: () => (
      <g>
        <rect x="4" y="3" width="88" height="18" rx="3" fill="#E2231A" />
        <text
          x="48"
          y="16.5"
          textAnchor="middle"
          fill="#fff"
          fontFamily="system-ui, sans-serif"
          fontWeight="700"
          fontSize="13.5"
          letterSpacing="0.02em"
        >
          Lenovo
        </text>
      </g>
    ),
  },
  dell: {
    viewBox: '0 0 86 24',
    render: () => (
      <text
        x="43"
        y="18.5"
        textAnchor="middle"
        fill="#007DB8"
        fontFamily="Arial Black, system-ui, sans-serif"
        fontWeight="900"
        fontSize="17"
        letterSpacing="0.04em"
      >
        DELL
      </text>
    ),
  },
  msi: {
    viewBox: '0 0 84 24',
    render: () => (
      <text
        x="42"
        y="18.5"
        textAnchor="middle"
        fill="#111827"
        fontFamily="Impact, Arial Black, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="19"
        letterSpacing="0.08em"
      >
        MSI
      </text>
    ),
  },
  samsung: {
    viewBox: '0 0 112 24',
    render: () => (
      <g>
        <ellipse cx="56" cy="12" rx="52" ry="10.5" fill="#1428A0" />
        <text
          x="56"
          y="16"
          textAnchor="middle"
          fill="#fff"
          fontFamily="Arial, sans-serif"
          fontWeight="800"
          fontSize="11.5"
          letterSpacing="0.1em"
        >
          SAMSUNG
        </text>
      </g>
    ),
  },
  sony: {
    viewBox: '0 0 92 24',
    render: () => (
      <text
        x="46"
        y="18"
        textAnchor="middle"
        fill="#111827"
        fontFamily="Georgia, Times New Roman, serif"
        fontWeight="700"
        fontSize="17.5"
        letterSpacing="0.12em"
      >
        SONY
      </text>
    ),
  },
  logitech: {
    viewBox: '0 0 108 24',
    render: () => (
      <g>
        <circle cx="10" cy="12" r="5" fill="#00B8FC" />
        <text
          x="61"
          y="17"
          textAnchor="middle"
          fill="#111827"
          fontFamily="system-ui, sans-serif"
          fontWeight="800"
          fontSize="15"
          letterSpacing="-0.02em"
        >
          logitech
        </text>
      </g>
    ),
  },
  intel: {
    viewBox: '0 0 78 24',
    render: () => (
      <g fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="18" letterSpacing="-0.03em">
        <text x="38" y="18.5" textAnchor="middle" fill="#0068B5">
          intel<tspan fill="#00C7FD">.</tspan>
        </text>
      </g>
    ),
  },
  lg: {
    viewBox: '0 0 72 28',
    render: () => (
      <g>
        <circle cx="16" cy="14" r="11" fill="#A50034" />
        <path
          d="M16 7.5v7.5h4.2"
          fill="none"
          stroke="#fff"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12.5" cy="11" r="1.2" fill="#fff" />
        <text
          x="47"
          y="19.5"
          textAnchor="middle"
          fill="#4B5563"
          fontFamily="system-ui, sans-serif"
          fontWeight="800"
          fontSize="16"
          letterSpacing="0.02em"
        >
          LG
        </text>
      </g>
    ),
  },
};

function resolveLogo(brand: string): LogoDef | undefined {
  const key = brand.trim().toLowerCase();
  if (key.includes('apple') || key.includes('macbook')) return LOGOS.apple;
  if (key.includes('asus')) return LOGOS.asus;
  if (key === 'hp' || key.startsWith('hp ')) return LOGOS.hp;
  if (key.includes('acer')) return LOGOS.acer;
  if (key.includes('lenovo')) return LOGOS.lenovo;
  if (key.includes('dell')) return LOGOS.dell;
  if (key.includes('msi')) return LOGOS.msi;
  if (key.includes('samsung')) return LOGOS.samsung;
  if (key.includes('sony')) return LOGOS.sony;
  if (key.includes('logitech')) return LOGOS.logitech;
  if (key.includes('intel')) return LOGOS.intel;
  if (key === 'lg' || key.startsWith('lg ')) return LOGOS.lg;
  return undefined;
}

export function BrandLogoMark({ brand, compact = false }: { brand: string; compact?: boolean }) {
  const def = resolveLogo(brand);
  if (!def) {
    return (
      <span className={`brand-logo-fallback${compact ? ' compact' : ''}`}>
        <span className="home-brand-initial" aria-hidden="true">
          {brand.charAt(0).toUpperCase()}
        </span>
        <span className="brand-fallback-name">{brand}</span>
      </span>
    );
  }
  return (
    <span className={`brand-logo-svg-wrap${compact ? ' compact' : ''}`}>
      <svg viewBox={def.viewBox} className="brand-logo-svg" aria-hidden="true" focusable="false">
        {def.render()}
      </svg>
      <span className="sr-only">{brand}</span>
    </span>
  );
}
