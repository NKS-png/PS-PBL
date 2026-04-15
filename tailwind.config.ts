import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}', './lib/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        neon: {
          cyan: '#39f6ff',
          pink: '#ff4fd8',
          lime: '#a6ff4d',
        },
      },
      boxShadow: {
        glow: '0 0 20px rgba(57, 246, 255, 0.25)',
      },
      backgroundImage: {
        'grid-radial': 'radial-gradient(circle at top, rgba(57, 246, 255, 0.14), transparent 40%)',
      },
    },
  },
  plugins: [],
};

export default config;
