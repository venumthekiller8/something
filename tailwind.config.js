/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,md}'],
  theme: {
    extend: {
      colors: {
        // Tier accents - referenced directly in tier-specific UI but the actual
        // *active* accent is driven by CSS variables in styles/index.css so the
        // whole UI re-themes when [data-tier] changes on <body>.
        initiate: '#22d3ee',  // cyan-400
        apprentice: '#34d399', // emerald-400
        operator: '#fbbf24',  // amber-400
        architect: '#a78bfa', // violet-400
        // Terminal palette
        terminal: {
          bg: '#07090c',
          panel: '#0d1117',
          line: '#161b22',
          dim: '#8b949e',
          fg: '#e6edf3',
        },
      },
      fontFamily: {
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'Liberation Mono',
          'Courier New',
          'monospace',
        ],
      },
      boxShadow: {
        glow: '0 0 0 1px var(--accent), 0 0 24px -8px var(--accent)',
      },
    },
  },
  plugins: [],
};
