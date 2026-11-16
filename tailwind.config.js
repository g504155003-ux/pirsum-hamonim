/** @type {import('tailwindcss').Config} */
const BRAND_BLUE = { 50: '#f3f7fb', 100: '#e6eef7', 200: '#cbdaeb', 300: '#9fbad8', 400: '#6b93c0', 500: '#3a6ea5', 600: '#11457a', 700: '#0d3866', 800: '#0a2c52', 900: '#072240', 950: '#041a33' };
const INK = { 50: '#f7f9fc', 100: '#eef3f9', 200: '#dde6f0', 300: '#bccbdc', 400: '#8ea4bd', 500: '#5b7593', 600: '#4a6584', 700: '#2c5079', 800: '#1a4774', 900: '#11457a', 950: '#0a2c52' };
const BRAND_GREEN = { 50: '#f1faec', 100: '#def4d4', 200: '#c0e9ad', 300: '#94d877', 400: '#6cc94a', 500: '#4fbf26', 600: '#3fa31c', 700: '#2e8a14', 800: '#256c13', 900: '#1f5913', 950: '#0d3105' };
const BRAND_YELLOW = { 50: '#fffaeb', 100: '#fff1c4', 200: '#ffe58a', 300: '#ffd84d', 400: '#fdcb1c', 500: '#fbc403', 600: '#e0ac00', 700: '#b98603', 800: '#966809', 900: '#7b550c', 950: '#472d02' };
module.exports = {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		colors: {
  			// מ'חדש palette over the legacy Tailwind colours (old brand teal/blue -> brand blue, slate -> blue-ink greys,
  			// yellow/amber accents -> brand yellow, green -> brand green). Red / purple etc. keep their meaning.
  			teal: BRAND_BLUE,
  			blue: BRAND_BLUE,
  			cyan: BRAND_BLUE,
  			sky: BRAND_BLUE,
  			indigo: BRAND_BLUE,
  			purple: BRAND_BLUE,
  			violet: BRAND_BLUE,
  			fuchsia: BRAND_BLUE,
  			slate: INK,
  			gray: INK,
  			emerald: BRAND_GREEN,
  			green: BRAND_GREEN,
  			yellow: BRAND_YELLOW,
  			amber: BRAND_YELLOW,
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}