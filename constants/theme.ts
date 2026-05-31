// Sendy brand colors
export const colors = {
  // Brand primaries
  primary: '#D96727',       // Sendy orange (wordmark / mascot)
  primaryDark: '#B5531E',   // darker orange
  primaryLight: '#FBE3CE',  // soft orange tint

  // Brand surfaces (sampled from the logo + ad set)
  sage: '#D8E6D3',          // sage mint — the dominant brand background
  sageDark: '#C2D6BC',      // deeper sage for borders / sections
  sand: '#F1E7C6',          // pale cream-yellow — headline accent
  ink: '#16231B',           // green-black — outlines / "LOGISTICS" wordmark

  // Driver / green theme (brand-aligned evergreen, not the old forest green)
  accent: '#2E6B4F',        // deep evergreen
  accentLight: '#D8E6D3',   // sage green

  // Semantic
  success: '#398040',
  successLight: '#D8E6D3',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',

  // Surfaces
  background: '#F5EFE6',    // Sendy cream
  card: '#FFFFFF',
  border: '#C5D4C0',

  // Text
  text: '#1A1A1A',          // Sendy dark
  textSecondary: '#4A4A4A',
  textMuted: '#94A3B8',
  white: '#FFFFFF',
  black: '#000000',

  // Neutral scale
  gray: {
    50: '#F5EFE6',
    100: '#EDE5DA',
    200: '#C5D4C0',
    300: '#A8B8A2',
    400: '#7A9273',
    500: '#4A4A4A',
    600: '#3A3A3A',
    700: '#2A2A2A',
    800: '#1E1E1E',
    900: '#1A1A1A',
  },

  tabBar: {
    active: '#D96727',
    inactive: '#94A3B8',
    background: '#FFFFFF',
    border: '#C5D4C0',
  },
};

// Brand typography. Display = chunky rounded retro (Fredoka), Body = geometric
// sans with stadium O's (Space Grotesk) — mirrors the "Sendy" + "LOGISTICS" lockup.
export const fonts = {
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  displayMedium: 'Fredoka_500Medium',
  body: 'SpaceGrotesk_400Regular',
  bodyMedium: 'SpaceGrotesk_500Medium',
  bodySemibold: 'SpaceGrotesk_600SemiBold',
  bodyBold: 'SpaceGrotesk_700Bold',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
};

export const fontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  display: 32,
};

export const shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
};

export const ERRAND_CATEGORIES = [
  { id: 'package_delivery', label: 'Package Delivery', icon: 'cube', color: '#D96727' },
  { id: 'personal_errand', label: 'Personal Errand', icon: 'walk', color: '#8B5CF6' },
  { id: 'grocery_run', label: 'Grocery Run', icon: 'basket', color: '#398040' },
  { id: 'airport_trip', label: 'Airport Trip', icon: 'airplane', color: '#D97706' },
  { id: 'moving', label: 'Moving Help', icon: 'home', color: '#DC2626' },
  { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#64748B' },
] as const;

export const VEHICLE_TYPES = [
  { id: 'bicycle', label: 'Bicycle', icon: 'bicycle' },
  { id: 'motorcycle', label: 'Motorcycle', icon: 'speedometer' },
  { id: 'car', label: 'Car', icon: 'car' },
  { id: 'van', label: 'Van', icon: 'car-sport' },
  { id: 'truck', label: 'Truck', icon: 'construct' },
] as const;

export const PACKAGE_SIZES = [
  { id: 'small', label: 'Small', description: 'Fits in a backpack' },
  { id: 'medium', label: 'Medium', description: 'Fits in a large bag' },
  { id: 'large', label: 'Large', description: 'Fits in a car trunk' },
  { id: 'extra_large', label: 'Extra Large', description: 'Needs a van/truck' },
] as const;
