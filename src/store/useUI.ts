import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { create } from 'zustand';

export interface ConfirmRequest {
  title: string;
  message?: string;
  confirmLabel?: string;
  destructive?: boolean;
  /** When set, the dialog asks for a short text (e.g. a rejection reason). */
  input?: { placeholder: string; required?: boolean };
  onConfirm: (text: string) => void;
}

interface UI {
  toast: { id: number; text: string; tone: 'success' | 'error' | 'info' } | null;
  dialog: ConfirmRequest | null;
}

export const useUI = create<UI>(() => ({ toast: null, dialog: null }));

let timer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string, tone: 'success' | 'error' | 'info' = 'success') {
  clearTimeout(timer);
  useUI.setState({ toast: { id: Date.now(), text, tone } });
  timer = setTimeout(() => useUI.setState({ toast: null }), 2800);
  if (Platform.OS !== 'web') {
    Haptics.notificationAsync(tone === 'error' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
}

export const confirm = (dialog: ConfirmRequest) => useUI.setState({ dialog });
export const closeDialog = () => useUI.setState({ dialog: null });
