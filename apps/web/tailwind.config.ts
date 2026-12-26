import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Semantic theme-aware surface & text tokens
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        subtle: 'var(--bg-subtle)',
        ink: {
          DEFAULT: 'var(--text-primary)',
          muted: 'var(--text-muted)',
        },
        'accent-ink': 'var(--text-accent)',
        line: {
          DEFAULT: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        obsidian: {
          DEFAULT: '#08090D',
          950: '#08090D',
          900: '#11131A',
          800: '#171A23',
          700: '#1E222E',
        },
        champagne: {
          DEFAULT: '#C9A46A',
          light: '#E8D4B0',
          dark: '#A47F45',
          muted: 'rgba(201, 164, 106, 0.16)',
        },
        ivory: {
          DEFAULT: '#F8F7F4',
          muted: '#A5A5AC',
        },
        bronze: {
          300: '#E8D4B0',
          400: '#D6B884',
          500: '#C9A46A',
          600: '#B58E52',
          700: '#8E6B36',
        },
        charcoal: {
          800: '#171A23',
          900: '#11131A',
          950: '#08090D',
        },
        beige: {
          50: '#11131A',
          100: '#171A23',
          200: '#222634',
          300: '#2E3345',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
      fontFamily: {
        heading: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      backgroundImage: {
        'gold-radial':
          'radial-gradient(circle at 50% 0%, rgba(201,164,106,0.16), transparent 65%)',
        'gold-linear':
          'linear-gradient(135deg, #E8D4B0 0%, #C9A46A 50%, #9E7940 100%)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
