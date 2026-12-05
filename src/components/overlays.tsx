import React, { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { closeDialog, ConfirmRequest, useUI } from '../store/useUI';
import { colors, radius, shadow, space } from '../theme';
import { Button, Field, Icon, Row, T } from './ui';

export function Toast() {
  const t = useUI((s) => s.toast);
  const insets = useSafeAreaInsets();
  if (!t) return null;
  return (
    <View pointerEvents="none" style={[s.toastWrap, { top: insets.top + space.xs }]}>
      <Row style={s.toast} gap={space.xs}>
        <Icon name={t.tone === 'error' ? 'alert-circle' : t.tone === 'info' ? 'information-circle' : 'checkmark-circle'} size={18} color={t.tone === 'error' ? colors.coral : '#7FD6B8'} />
        <T v="label" color="#fff" style={{ flexShrink: 1 }} accessibilityLiveRegion="polite">{t.text}</T>
      </Row>
    </View>
  );
}

export function ConfirmDialog() {
  const d = useUI((s) => s.dialog);
  // Keyed by title so each new request starts with an empty input.
  return d ? <DialogBody key={d.title} d={d} /> : null;
}

function DialogBody({ d }: { d: ConfirmRequest }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    if (d.input?.required && !text.trim()) return setError('This field is required.');
    closeDialog();
    d.onConfirm(text.trim());
  };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={closeDialog} statusBarTranslucent>
      <View style={s.backdrop}>
        <View style={s.dialog}>
          <T v="h2">{d.title}</T>
          {!!d.message && <T muted>{d.message}</T>}
          {d.input && <Field label={d.input.placeholder} value={text} onChangeText={setText} error={error} multiline />}
          <Row gap={space.xs} style={{ marginTop: space.xs }}>
            <Button label="Not now" variant="secondary" onPress={closeDialog} style={{ flex: 1 }} />
            <Button label={d.confirmLabel ?? 'Confirm'} variant={d.destructive ? 'danger' : 'primary'} onPress={submit} style={{ flex: 1.3 }} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  toastWrap: { position: 'absolute', left: space.md, right: space.md, alignItems: 'center', zIndex: 100 },
  toast: { backgroundColor: colors.primary, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, maxWidth: 480, ...shadow },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: space.xl },
  dialog: { backgroundColor: colors.bg, borderRadius: radius.lg, padding: space.lg, gap: space.sm, width: '100%', maxWidth: 420, alignSelf: 'center' },
});
