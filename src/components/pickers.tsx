import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { gallery } from '../data/images';
import { colors, radius, space } from '../theme';
import { formatDate } from '../utils/format';
import { Button, Icon, IconButton, Photo, Row, Sheet, T } from './ui';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** ISO timestamp -> local calendar day, comparable as a string. */
export const toDay = (iso: string) => dayKey(new Date(iso));
export const fromDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 9).toISOString();
};

function Calendar({ value, min, onSelect }: { value?: string; min: string; onSelect: (day: string) => void }) {
  const start = new Date(fromDay(value ?? min));
  const [month, setMonth] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const first = month.getDay();
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)];
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <View style={{ gap: space.xs }}>
      <Row between>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => move(-1)} />
        <T v="title">{MONTHS[month.getMonth()]} {month.getFullYear()}</T>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => move(1)} />
      </Row>
      <View style={s.grid}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <View key={d} style={s.cell}><T v="small" muted>{d}</T></View>
        ))}
        {cells.map((n, i) => {
          if (!n) return <View key={i} style={s.cell} />;
          const key = dayKey(new Date(month.getFullYear(), month.getMonth(), n));
          const off = key < min;
          const on = key === value;
          return (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={key} disabled={off} onPress={() => onSelect(key)} style={s.cell}>
              <View style={[s.day, on && { backgroundColor: colors.primary }]}>
                <T v="label" color={on ? '#fff' : off ? '#C4C4C0' : colors.text}>{n}</T>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Pressable pill that opens a calendar sheet. Values are ISO timestamps. */
export function DateField({ label, value, onChange, min, error, clearable }: { label: string; value?: string; onChange: (iso?: string) => void; min?: string; error?: string; clearable?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <T v="label">{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={[s.field, !!error && { borderColor: colors.error }]}>
        <Icon name="calendar-outline" size={16} color={colors.textMuted} />
        <T color={value ? colors.text : '#A3A3A0'} numberOfLines={1} style={{ flex: 1 }}>{value ? formatDate(value, true) : 'Any date'}</T>
        {clearable && !!value && <IconButton icon="close-circle" label={`Clear ${label}`} size={28} color={colors.textMuted} onPress={() => onChange(undefined)} />}
      </Pressable>
      {!!error && <T v="small" color={colors.error}>{error}</T>}
      {open && (
        <Sheet visible onClose={() => setOpen(false)} title={label}>
          <Calendar value={value && toDay(value)} min={min ? toDay(min) : dayKey(new Date())} onSelect={(d) => { onChange(fromDay(d)); setOpen(false); }} />
        </Sheet>
      )}
    </View>
  );
}

/** Mock photo upload: choose from the bundled demo gallery instead of the device library. */
export function PhotoPicker({ value, onChange, max = 6, label = 'Add photos' }: { value: string[]; onChange: (v: string[]) => void; max?: number; label?: string }) {
  const [open, setOpen] = useState(false);
  const toggle = (u: string) => onChange(value.includes(u) ? value.filter((x) => x !== u) : value.length < max ? [...value, u] : value);
  return (
    <View style={{ gap: space.xs }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={[s.thumb, s.add]}>
          <Icon name="camera-outline" size={22} color={colors.text} />
          <T v="small">{label}</T>
        </Pressable>
        {value.map((u) => (
          <View key={u}>
            <Photo uri={u} style={s.thumb} />
            <View style={s.remove}><IconButton icon="close" label="Remove photo" size={24} filled onPress={() => toggle(u)} /></View>
          </View>
        ))}
      </ScrollView>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Demo photo library" footer={<Button label={`Done (${value.length}/${max})`} onPress={() => setOpen(false)} />}>
        <T v="small" muted>Uploads are simulated. Pick up to {max} sample photos.</T>
        <View style={s.grid}>
          {gallery.map((u) => {
            const on = value.includes(u);
            return (
              <Pressable key={u} accessibilityRole="button" accessibilityLabel="Toggle photo" accessibilityState={{ selected: on }} onPress={() => toggle(u)} style={{ width: '33.33%', padding: 3 }}>
                <Photo uri={u} style={{ width: '100%', aspectRatio: 1, borderRadius: radius.sm }} />
                {on && <View style={s.check}><Icon name="checkmark-circle" size={22} color={colors.coral} /></View>}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

export function Stepper({ value, onChange, min = 1, max = 99, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  return (
    <Row gap={space.xs}>
      <View style={s.step}><IconButton icon="remove" label={`Decrease ${label}`} size={36} color={value <= min ? '#C4C4C0' : colors.text} onPress={() => onChange(Math.max(min, value - 1))} /></View>
      <T v="h2" style={{ minWidth: 32, textAlign: 'center' }}>{value}</T>
      <View style={s.step}><IconButton icon="add" label={`Increase ${label}`} size={36} color={value >= max ? '#C4C4C0' : colors.text} onPress={() => onChange(Math.min(max, value + 1))} /></View>
    </Row>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', alignItems: 'center', justifyContent: 'center', height: 42 },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: space.xs, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgAlt, borderRadius: radius.pill, paddingHorizontal: space.md, height: 50 },
  thumb: { width: 88, height: 88, borderRadius: radius.md },
  add: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#CFCFCB', alignItems: 'center', justifyContent: 'center', gap: 4 },
  remove: { position: 'absolute', top: 4, right: 4 },
  check: { position: 'absolute', top: 8, right: 8, backgroundColor: '#fff', borderRadius: 11 },
  step: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill },
});
