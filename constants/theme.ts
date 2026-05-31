export const colors = {
  primary: '#0EA5E9',
  primaryDark: '#0369A1',
  primaryLight: '#BAE6FD',
  accent: '#F97316',
  accentLight: '#FED7AA',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  background: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  white: '#FFFFFF',
  black: '#000000',
  gray: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },
  tabBar: {
    active: '#0EA5E9',
    inactive: '#94A3B8',
    background: '#FFFFFF',
    border: '#E2E8F0',
  },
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
  { id: 'package_delivery', label: 'Package Delivery', icon: 'cube', color: '#0EA5E9' },
  { id: 'personal_errand', label: 'Personal Errand', icon: 'walk', color: '#8B5CF6' },
  { id: 'grocery_run', label: 'Grocery Run', icon: 'basket', color: '#16A34A' },
  { id: 'airport_trip', label: 'Airport Trip', icon: 'airplane', color: '#F97316' },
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
