import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { Image, ImageStyle } from 'expo-image';
import React, { memo, ReactNode, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput,
  TextInputProps, TextProps, View, ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, shadow, space } from '../theme';

export type IconName = keyof typeof Ionicons.glyphMap;
export const Icon = Ionicons;

const variants = {
  hero: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  h1: { fontFamily: font.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  h2: { fontFamily: font.semibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  title: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 21 },
  small: { fontFamily: font.regular, fontSize: 12, lineHeight: 17 },
  label: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  price: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
} as const;

export function T({ v = 'body', muted, color, center, style, ...p }: TextProps & { v?: keyof typeof variants; muted?: boolean; color?: string; center?: boolean }) {
  return <Text {...p} style={[variants[v], { color: color ?? (muted ? colors.textMuted : colors.text) }, center && { textAlign: 'center' }, style]} />;
}

export function Row({ children, style, gap = space.xs, between }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number; between?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, between && { justifyContent: 'space-between' }, style]}>{children}</View>;
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, style }: ButtonProps) {
  const bg = { primary: colors.primary, secondary: colors.bg, danger: colors.bg, success: colors.success }[variant];
  const fg = { primary: colors.onPrimary, secondary: colors.text, danger: colors.error, success: colors.onPrimary }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        (variant === 'secondary' || variant === 'danger') && { borderWidth: 1, borderColor: colors.border },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={small ? 15 : 18} color={fg} />}
          <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: small ? 13 : 15, color: fg }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.text, filled, size = 40, badge }: { icon: IconName; onPress?: () => void; label: string; color?: string; filled?: boolean; size?: number; badge?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, filled && { backgroundColor: colors.bg, ...shadow }]}>
      <Icon name={icon} size={size * 0.52} color={color} />
      {!!badge && (
        <View style={s.dot}>
          <Text style={{ color: '#fff', fontSize: 9, fontFamily: font.bold }}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

export const Chip = memo(function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      disabled={!onPress}
      style={[s.chip, selected && { backgroundColor: colors.primary }]}>
      {icon && <Icon name={icon} size={13} color={selected ? colors.coral : colors.text} />}
      <Text style={{ fontFamily: font.medium, fontSize: 12, color: selected ? colors.onPrimary : colors.text }}>{label}</Text>
    </Pressable>
  );
});

export function ChipRow<V extends string>({ options, value, onChange, wrap, inset = space.md }: { options: readonly V[]; value?: V | V[]; onChange: (v: V) => void; wrap?: boolean; inset?: number }) {
  const chips = options.map((o) => <Chip key={o} label={o} selected={Array.isArray(value) ? value.includes(o) : value === o} onPress={() => onChange(o)} />);
  if (wrap) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>{chips}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.xs, paddingHorizontal: inset }}>
      {chips}
    </ScrollView>
  );
}

const tones: Record<string, string> = {
  pending: colors.warning, approved: colors.info, awaiting_payment: colors.warning, confirmed: colors.success, rejected: colors.error,
  cancelled: colors.error, refund_requested: colors.warning, refunded: colors.info, processing: colors.info, suspended: colors.error,
  published: colors.success, removed: colors.error, active: colors.success, paid: colors.success, success: colors.success, failed: colors.error,
  open: colors.warning, in_review: colors.info, resolved: colors.success, dismissed: colors.textMuted, visible: colors.success, hidden: colors.textMuted,
  'sold out': colors.error, 'few seats': colors.warning, available: colors.success, 'no dates': colors.textMuted, completed: colors.textMuted, 'on hold': colors.warning,
};

export const statusLabel = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export function Badge({ status, label, solid }: { status: string; label?: string; solid?: boolean }) {
  const c = tones[status.toLowerCase()] ?? colors.textMuted;
  return (
    <View style={[s.badge, { backgroundColor: solid ? '#FFFFFF' : c + '1A' }]}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c }} />
      <Text style={{ fontFamily: font.semibold, fontSize: 11, color: solid ? colors.text : c }}>{label ?? statusLabel(status)}</Text>
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.75 }, style]}>
      {children}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; icon?: IconName };

export function Field({ label, error, icon, secureTextEntry, multiline, style, ...p }: FieldProps) {
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="label">{label}</T>
      <View style={[s.input, multiline && { alignItems: 'flex-start', borderRadius: radius.md }, focus && { borderColor: colors.primary }, !!error && { borderColor: colors.error }]}>
        {icon && <Icon name={icon} size={17} color={colors.textMuted} />}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#A3A3A0"
          secureTextEntry={secureTextEntry && !show}
          multiline={multiline}
          {...p}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={[s.textInput, multiline && { minHeight: 84, textAlignVertical: 'top', paddingTop: 13 }, style]}
        />
        {secureTextEntry && <IconButton icon={show ? 'eye-off-outline' : 'eye-outline'} label={show ? 'Hide password' : 'Show password'} size={32} color={colors.textMuted} onPress={() => setShow(!show)} />}
      </View>
      {!!error && <T v="small" color={colors.error} accessibilityLiveRegion="polite">{error}</T>}
    </View>
  );
}

export function Header({ title, subtitle, right, back = true }: { title: string; subtitle?: string; right?: ReactNode; back?: boolean }) {
  const nav = useNavigation<any>();
  return (
    <Row style={s.header} gap={space.xs}>
      {back && <IconButton icon="arrow-back" label="Go back" onPress={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Main'))} />}
      <View style={{ flex: 1, paddingLeft: back ? 0 : space.xs }}>
        <T v={back ? 'h2' : 'h1'} numberOfLines={1} accessibilityRole="header">{title}</T>
        {!!subtitle && <T v="small" muted numberOfLines={1}>{subtitle}</T>}
      </View>
      {right}
    </Row>
  );
}

/** Standard screen: safe area, optional header, scrolling body and pinned footer. */
export function Screen({ title, subtitle, back, right, children, scroll = true, footer, padded = true, tab }: {
  title?: string; subtitle?: string; back?: boolean; right?: ReactNode; children: ReactNode; scroll?: boolean; footer?: ReactNode; padded?: boolean; tab?: boolean;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={tab ? ['top'] : footer ? ['top'] : ['top', 'bottom']}>
      {title !== undefined && <Header title={title} subtitle={subtitle} back={back ?? !tab} right={right} />}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[padded && { padding: space.md, gap: space.md }, { paddingBottom: space.xxl }]}>
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{children}</View>
        )}
        {footer && <Footer>{footer}</Footer>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>{children}</View>;
}

export function Sheet({ visible, onClose, title, children, footer }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={s.sheetWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
          <View style={s.handle} />
          <Row between style={{ paddingHorizontal: space.md, paddingBottom: space.xs }}>
            <T v="h2">{title}</T>
            <IconButton icon="close" label="Close sheet" onPress={onClose} size={34} />
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.md, paddingTop: space.xs, gap: space.md }}>{children}</ScrollView>
          {footer && <View style={{ paddingHorizontal: space.md, paddingTop: space.sm }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function EmptyState({ icon, title, message, action, onAction }: { icon: IconName; title: string; message: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xl, gap: space.xs }}>
      <View style={s.emptyIcon}><Icon name={icon} size={28} color={colors.coral} /></View>
      <T v="h2" center>{title}</T>
      <T muted center>{message}</T>
      {action && <Button label={action} onPress={onAction} small style={{ marginTop: space.sm }} />}
    </View>
  );
}

export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  return (
    <Row gap={2}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = <Icon name={value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline'} size={size} color={colors.warning} />;
        return onChange ? (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} onPress={() => onChange(n)} hitSlop={4}>{star}</Pressable>
        ) : (
          <View key={n}>{star}</View>
        );
      })}
    </Row>
  );
}

export const Photo = memo(function Photo({ uri, style }: { uri?: string; style?: StyleProp<ImageStyle> }) {
  return <Image source={uri} style={[{ backgroundColor: '#DCDCD6' }, style]} contentFit="cover" transition={180} cachePolicy="memory-disk" recyclingKey={uri} />;
});

export function Section({ title, action, onAction, children, bleed }: { title: string; action?: string; onAction?: () => void; children: ReactNode; bleed?: boolean }) {
  return (
    <View style={{ gap: space.sm }}>
      <Row between style={bleed && { paddingHorizontal: space.md }}>
        <T v="h2" accessibilityRole="header">{title}</T>
        {action && (
          <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
            <T v="label" muted>{action}</T>
          </Pressable>
        )}
      </Row>
      {children}
    </View>
  );
}

export function Info({ label, value, bold }: { label: string; value: ReactNode; bold?: boolean }) {
  return (
    <Row between style={{ alignItems: 'flex-start' }} gap={space.md}>
      <T muted>{label}</T>
      {typeof value === 'string' || typeof value === 'number' ? <T v={bold ? 'price' : 'title'} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</T> : value}
    </Row>
  );
}

export function Stat({ label, value, icon, onPress }: { label: string; value: string | number; icon: IconName; onPress?: () => void }) {
  return (
    <Card style={s.stat} onPress={onPress}>
      <Icon name={icon} size={18} color={colors.coral} />
      <T v="h1" numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      <T v="small" muted numberOfLines={1}>{label}</T>
    </Card>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>;
}

export function MenuItem({ icon, label, onPress, value, danger }: { icon: IconName; label: string; onPress: () => void; value?: string | number; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.menu, pressed && { backgroundColor: colors.bgAlt }]}>
      <View style={s.menuIcon}><Icon name={icon} size={18} color={danger ? colors.error : colors.text} /></View>
      <T v="title" style={{ flex: 1 }} color={danger ? colors.error : undefined}>{label}</T>
      {value !== undefined && value !== 0 && <T v="label" muted>{value}</T>}
      <Icon name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

export function Note({ icon = 'information-circle-outline', tone = colors.textMuted, children }: { icon?: IconName; tone?: string; children: ReactNode }) {
  return (
    <Row style={{ backgroundColor: colors.bgAlt, borderRadius: radius.md, padding: space.sm, alignItems: 'flex-start' }} gap={space.xs}>
      <Icon name={icon} size={18} color={tone} />
      <T v="small" style={{ flex: 1 }}>{children}</T>
    </Row>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 50, borderRadius: radius.pill, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  btnSmall: { minHeight: 38, paddingHorizontal: space.md },
  dot: { position: 'absolute', top: 4, right: 3, minWidth: 15, height: 15, borderRadius: 8, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  chip: { flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: colors.chip, paddingHorizontal: 14, minHeight: 34, borderRadius: radius.pill },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, gap: space.sm },
  input: { flexDirection: 'row', alignItems: 'center', gap: space.xs, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgAlt, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 48 },
  textInput: { flex: 1, minWidth: 0, fontFamily: font.regular, fontSize: 15, color: colors.text, paddingVertical: 10, ...Platform.select({ web: { outlineStyle: 'none' } as any, default: {} }) },
  header: { paddingHorizontal: space.xs, minHeight: 56 },
  footer: { paddingHorizontal: space.md, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg, gap: space.xs },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { maxHeight: '88%', backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, width: '100%', maxWidth: 560, alignSelf: 'center' },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginVertical: space.xs },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.bgAlt, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
  stat: { flexGrow: 1, flexBasis: '45%', gap: 2, padding: space.sm },
  menu: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, borderRadius: radius.md },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bgAlt, alignItems: 'center', justifyContent: 'center' },
});
