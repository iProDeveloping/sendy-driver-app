import { create } from 'zustand';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface AlertConfig {
  title: string;
  message?: string;
  buttons?: AlertButton[];
  icon?: string; // Ionicons glyph
  tone?: 'default' | 'success' | 'error' | 'warning';
}

export type ToastType = 'success' | 'error' | 'info';
export interface ToastConfig {
  id: number;
  message: string;
  type: ToastType;
}

interface UIState {
  alert: AlertConfig | null;
  toast: ToastConfig | null;
  showAlert: (config: AlertConfig) => void;
  hideAlert: () => void;
  showToast: (message: string, type?: ToastType) => void;
  hideToast: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  alert: null,
  toast: null,
  showAlert: (alert) => set({ alert }),
  hideAlert: () => set({ alert: null }),
  showToast: (message, type = 'info') => set({ toast: { id: Date.now(), message, type } }),
  hideToast: () => set({ toast: null }),
}));

// Imperative helpers — drop-in for React Native's Alert.alert(title, message, buttons).
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  opts?: { icon?: string; tone?: AlertConfig['tone'] }
) {
  useUIStore.getState().showAlert({ title, message, buttons, icon: opts?.icon, tone: opts?.tone });
}

/** Convenience confirm dialog. Resolves true on confirm, false on cancel/dismiss. */
export function showConfirm(
  title: string,
  message: string,
  opts?: { confirmText?: string; cancelText?: string; destructive?: boolean; icon?: string }
): Promise<boolean> {
  return new Promise((resolve) => {
    useUIStore.getState().showAlert({
      title,
      message,
      icon: opts?.icon,
      tone: opts?.destructive ? 'error' : 'default',
      buttons: [
        { text: opts?.cancelText ?? 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        {
          text: opts?.confirmText ?? 'Confirm',
          style: opts?.destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
    });
  });
}

export function showToast(message: string, type: ToastType = 'info') {
  useUIStore.getState().showToast(message, type);
}
