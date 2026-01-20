/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        swave: {
          // Base backgrounds
          bg: '#0A0B10',
          'bg-deep': '#0F1118',
          surface: '#14151F',
          'surface-highlight': '#1C1D2A',
          
          // Primary accent - Purple/Blue
          primary: '#7B61FF',
          'primary-blue': '#3B82F6',
          
          // CTA - Orange/Pink
          cta: '#FF7A18',
          'cta-pink': '#FF3D81',
          
          // Secondary - Cyan/Purple
          secondary: '#22D3EE',
          'secondary-purple': '#8B5CF6',
          
          // Text hierarchy
          text: '#FFFFFF',
          'text-body': '#B6BCCF',
          'text-muted': '#7A8195',
          
          // Functional
          border: '#2A2B3D',
          success: '#00E676',
          warning: '#FFC400',
          error: '#FF1744',
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
        manrope: ['Manrope', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        'card': '16px',
        'hex': '12px',
        'pill': '999px',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'gradient': 'gradient-shift 3s ease infinite',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'drift': 'drift 8s ease-in-out infinite',
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-up': 'slide-up 0.4s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        drift: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-5px) rotate(1deg)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(123, 97, 255, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(123, 97, 255, 0.5)' },
        },
        'glow-pulse': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        'gradient-shift': {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      boxShadow: {
        'soft': '0 10px 30px rgba(0, 0, 0, 0.4)',
        'glow-purple': '0 0 20px rgba(123, 97, 255, 0.4)',
        'glow-purple-lg': '0 0 40px rgba(123, 97, 255, 0.5)',
        'glow-blue': '0 0 20px rgba(59, 130, 246, 0.4)',
        'glow-orange': '0 0 20px rgba(255, 122, 24, 0.4)',
        'glow-orange-lg': '0 0 30px rgba(255, 122, 24, 0.5)',
        'glow-cyan': '0 0 20px rgba(34, 211, 238, 0.4)',
        'inner-highlight': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.05)',
        'card': '0 10px 30px rgba(0, 0, 0, 0.4), inset 0 1px 0 0 rgba(255, 255, 255, 0.05)',
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #7B61FF 0%, #3B82F6 100%)',
        'gradient-cta': 'linear-gradient(135deg, #FF7A18 0%, #FF3D81 100%)',
        'gradient-secondary': 'linear-gradient(135deg, #22D3EE 0%, #8B5CF6 100%)',
        'gradient-dark': 'linear-gradient(180deg, #0A0B10 0%, #0F1118 100%)',
        'gradient-card': 'linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 100%)',
        'gradient-radial': 'radial-gradient(circle at center, var(--tw-gradient-stops))',
        'gradient-border': 'linear-gradient(135deg, #7B61FF, #3B82F6, #22D3EE)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
