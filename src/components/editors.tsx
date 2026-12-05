import React, { useState } from 'react';
import { View } from 'react-native';
import { isFuture } from '../store/selectors';
import { uid, useStore } from '../store/useStore';
import { colors, space } from '../theme';
import { Departure, TripPackage } from '../types';
import { dateRange, money } from '../utils/format';
import { DateField, toDay } from './pickers';
import { Badge, Button, Card, Field, Note, Row, Sheet, T } from './ui';

const addDays = (iso: string, n: number) => new Date(new Date(iso).getTime() + n * 86400000).toISOString();

function DepartureSheet({ initial, tripDays, onSave, onClose }: { initial: Departure | null; tripDays: number; onSave: (d: Departure) => string | void; onClose: () => void }) {
  const [date, setDate] = useState(initial?.date);
  const [returnDate, setReturn] = useState(initial?.returnDate);
  const [capacity, setCapacity] = useState(String(initial?.capacity ?? 20));
  const [error, setError] = useState('');
  const save = () => {
    const cap = Number(capacity);
    if (!date || !returnDate) return setError('Choose departure and return dates.');
    if (!initial && !isFuture(date)) return setError('Departure date must be in the future.');
    if (toDay(returnDate) < toDay(date)) return setError('Return date cannot be before departure.');
    if (!Number.isInteger(cap) || cap < 1 || cap > 500) return setError('Capacity must be between 1 and 500.');
    const problem = onSave({ id: initial?.id ?? uid('p'), tripId: initial?.tripId ?? '', date, returnDate, capacity: cap, offlineBooked: initial?.offlineBooked ?? 0, status: initial?.status ?? 'open' });
    if (problem) return setError(problem);
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} title={initial ? 'Edit departure' : 'New departure'} footer={<Button label="Save departure" onPress={save} />}>
      <Row gap={space.xs} style={{ alignItems: 'flex-start' }}>
        <DateField label="Departure" value={date} onChange={(d) => { setDate(d); if (d) setReturn(addDays(d, Math.max(tripDays, 1) - 1)); }} />
        <DateField label="Return" value={returnDate} min={date} onChange={setReturn} />
      </Row>
      <Field label="Maximum capacity (seats)" keyboardType="number-pad" value={capacity} onChangeText={(v) => setCapacity(v.replace(/\D/g, ''))} />
      {!!error && <T v="small" color={colors.error}>{error}</T>}
    </Sheet>
  );
}

export function DepartureEditor({ items, tripDays, onSave, onRemove, onCancelDeparture }: {
  items: Departure[]; tripDays: number; onSave: (d: Departure) => string | void; onRemove: (d: Departure) => void; onCancelDeparture?: (d: Departure) => void;
}) {
  const bookings = useStore((s) => s.bookings);
  const [editing, setEditing] = useState<Departure | null | undefined>(undefined);
  return (
    <View style={{ gap: space.xs }}>
      {!items.length && <Note icon="calendar-outline">Add at least one departure date.</Note>}
      {[...items].sort((a, b) => a.date.localeCompare(b.date)).map((d) => {
        const records = bookings.filter((b) => b.departureId === d.id);
        const booked = d.offlineBooked + records.filter((b) => b.status === 'confirmed').reduce((n, b) => n + b.item.seats, 0);
        const left = Math.max(0, d.capacity - booked);
        const upcoming = isFuture(d.date);
        return (
          <Card key={d.id}>
            <Row between>
              <T v="title">{dateRange(d.date, d.returnDate)}</T>
              {d.status === 'cancelled' ? <Badge status="cancelled" /> : !upcoming ? <Badge status="completed" /> : left === 0 ? <Badge status="sold out" /> : <Badge status="available" label={`${left} left`} />}
            </Row>
            <T v="small" muted>Capacity {d.capacity} · Confirmed seats {booked} · Available {left} · {records.length} booking record(s)</T>
            {d.status === 'open' && upcoming && (
              <Row gap={space.xs}>
                <Button small variant="secondary" label="Edit" onPress={() => setEditing(d)} style={{ flex: 1 }} />
                {records.length && onCancelDeparture ? (
                  <Button small variant="danger" label="Cancel date" onPress={() => onCancelDeparture(d)} style={{ flex: 1 }} />
                ) : (
                  <>
                    <Button small variant="danger" label="Remove" onPress={() => onRemove(d)} style={{ flex: 1 }} />
                    {onCancelDeparture && <Button small variant="danger" label="Cancel date" onPress={() => onCancelDeparture(d)} style={{ flex: 1 }} />}
                  </>
                )}
              </Row>
            )}
          </Card>
        );
      })}
      <Button small variant="secondary" icon="add" label="Add departure date" onPress={() => setEditing(null)} />
      {editing !== undefined && <DepartureSheet initial={editing} tripDays={tripDays} onSave={onSave} onClose={() => setEditing(undefined)} />}
    </View>
  );
}

function PackageSheet({ initial, others, onSave, onClose }: { initial: TripPackage | null; others: TripPackage[]; onSave: (p: TripPackage) => void; onClose: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Package name is required.';
    else if (others.some((p) => p.id !== initial?.id && p.name.toLowerCase() === name.trim().toLowerCase())) e.name = 'A package with this name already exists.';
    if (!(Number(price) > 0)) e.price = 'Enter a price above zero.';
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({ id: initial?.id ?? uid('k'), tripId: initial?.tripId ?? '', name: name.trim(), price: Number(price), description: description.trim(), active: true });
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} title={initial ? 'Edit package' : 'New package'} footer={<Button label="Save package" onPress={save} />}>
      <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
        {['Standard', 'Deluxe', 'Premium'].map((n) => <Button key={n} small variant="secondary" label={n} onPress={() => setName(n)} />)}
      </Row>
      <Field label="Package name" value={name} onChangeText={setName} error={errors.name} />
      <Field label="Price per person (PKR)" keyboardType="number-pad" value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} error={errors.price} />
      <Field label="What is included in this package" multiline value={description} onChangeText={setDescription} />
    </Sheet>
  );
}

export function PackageEditor({ items, onSave, onRemove }: { items: TripPackage[]; onSave: (p: TripPackage) => void; onRemove: (p: TripPackage) => void }) {
  const [editing, setEditing] = useState<TripPackage | null | undefined>(undefined);
  const active = items.filter((p) => p.active);
  return (
    <View style={{ gap: space.xs }}>
      {!active.length && <Note icon="pricetags-outline">Add at least one package with a price.</Note>}
      {active.map((p) => (
        <Card key={p.id}>
          <Row between><T v="title">{p.name}</T><T v="price">{money(p.price)}</T></Row>
          {!!p.description && <T v="small" muted>{p.description}</T>}
          <Row gap={space.xs}>
            <Button small variant="secondary" label="Edit" onPress={() => setEditing(p)} style={{ flex: 1 }} />
            <Button small variant="danger" label="Remove" onPress={() => onRemove(p)} style={{ flex: 1 }} />
          </Row>
        </Card>
      ))}
      <Button small variant="secondary" icon="add" label="Add package" onPress={() => setEditing(null)} />
      {editing !== undefined && <PackageSheet initial={editing} others={active} onSave={onSave} onClose={() => setEditing(undefined)} />}
    </View>
  );
}
