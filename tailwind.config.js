import { createRequire } from 'node:module';
const tokens = createRequire(import.meta.url)('./src/config/stitch-tokens.json');

/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      ...tokens,
      fontFamily: { ...tokens.fontFamily, sans: ['var(--font-inter, system-ui, sans-serif)'] },
      colors: { ...tokens.colors, 'stitch-primary': tokens.colors.primary },
    },
  },
};

export default config;
