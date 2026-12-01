import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/hooks/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: {
        '2xl': '1200px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#1C3D5A',
          hover: '#2D5578',
          dark: '#0F2740',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#F7F6F3',
          foreground: '#1F2937',
        },
        destructive: {
          DEFAULT: '#B54245',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: '#F7F6F3',
          foreground: '#6B7280',
        },
        accent: {
          DEFAULT: '#E5E2DB',
          foreground: '#1F2937',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#1F2937',
        },
        status: {
          draft: '#9CA3AF',
          pending: '#B7791F',
          approved: '#2F7A4F',
          rejected: '#B54245',
        },
      },
      borderRadius: {
        lg: '6px',
        md: '6px',
        sm: '4px',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      maxWidth: {
        content: '1200px',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 39 64 / 0.04), 0 1px 3px 0 rgb(15 39 64 / 0.06)',
      },
    },
  },
  plugins: [],
}

export default config
