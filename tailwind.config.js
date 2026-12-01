/** @type {import('tailwindcss').Config} */
module.exports = {
  // App ini light-only (userInterfaceStyle: light); 'class' mencegah NativeWind menolak setColorScheme.
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    // Dikosongkan agar `font-bold` dkk HANYA menyetel fontFamily. Jika fontWeight ikut disetel,
    // Android bisa jatuh ke font sistem atau menebalkan font kustom dua kali.
    fontWeight: {},
    extend: {
      colors: {
        // Diambil dari logo BPS (biru, oranye, hijau) dan logo SI LAIKA (biru tua).
        primary: {
          50: '#EAF3FB',
          100: '#D6E8F7',
          200: '#AFD2EF',
          400: '#4A9AD8',
          500: '#2A84CC',
          600: '#1E73BE',
          700: '#1C6DB5',
          800: '#12497F',
          900: '#0B3250',
        },
        orange: { DEFAULT: '#F28C28', soft: '#FEEBD3' },
        green: { DEFAULT: '#4CAF50', soft: '#E3F4E4' },
        teal: { DEFAULT: '#14B8A6', soft: '#D7F5F1' },
        purple: { DEFAULT: '#7C5CBF', soft: '#E9E2F6' },
        yellow: { DEFAULT: '#F5B82E', soft: '#FDF1CF' },
        surface: '#F4F7FB',
        ink: '#17324A',
        muted: '#667B8F',
        line: '#E3EAF1',
      },
      fontFamily: {
        sans: ['PlusJakartaSans_400Regular'],
        regular: ['PlusJakartaSans_400Regular'],
        medium: ['PlusJakartaSans_500Medium'],
        semibold: ['PlusJakartaSans_600SemiBold'],
        bold: ['PlusJakartaSans_700Bold'],
        extrabold: ['PlusJakartaSans_800ExtraBold'],
      },
      borderRadius: { '4xl': 32 },
    },
  },
  plugins: [],
};
