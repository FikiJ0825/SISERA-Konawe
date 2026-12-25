// Token warna untuk komponen yang tidak bisa memakai className (SVG, gradient, ikon).
// Harus sama dengan tailwind.config.js.
export const colors = {
  primary50: '#EAF3FB',
  primary100: '#D6E8F7',
  primary200: '#AFD2EF',
  primary400: '#4A9AD8',
  primary500: '#2A84CC',
  primary600: '#1E73BE',
  primary700: '#1C6DB5',
  primary800: '#12497F',
  primary900: '#0B3250',
  orange: '#F28C28',
  orangeSoft: '#FEEBD3',
  green: '#4CAF50',
  greenSoft: '#E3F4E4',
  teal: '#14B8A6',
  tealSoft: '#D7F5F1',
  purple: '#7C5CBF',
  purpleSoft: '#E9E2F6',
  yellow: '#F5B82E',
  yellowSoft: '#FDF1CF',
  surface: '#F4F7FB',
  card: '#FFFFFF',
  ink: '#17324A',
  muted: '#667B8F',
  line: '#E3EAF1',
} as const;

/** Warna aksen untuk ikon dan kartu: fg = warna ikon/isi, bg = latar lembut. Urutan dipakai bergantian. */
export const accents = [
  { fg: colors.primary600, bg: colors.primary100 },
  { fg: colors.orange, bg: colors.orangeSoft },
  { fg: colors.green, bg: colors.greenSoft },
  { fg: colors.teal, bg: colors.tealSoft },
  { fg: colors.purple, bg: colors.purpleSoft },
  { fg: '#D99A0B', bg: colors.yellowSoft },
] as const;

export type Accent = (typeof accents)[number];
export const accent = (i: number): Accent => accents[((i % accents.length) + accents.length) % accents.length];

/** Aksen tetap untuk satu string (mis. id), supaya warna item yang sama tidak berubah antar render. */
export const accentFor = (seed: string): Accent => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return accent(h);
};

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;
