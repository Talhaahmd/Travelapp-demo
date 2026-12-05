import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { DepartureEditor, PackageEditor } from '../components/editors';
import { PhotoPicker, Stepper } from '../components/pickers';
import { ReviewCard } from '../components/reviews';
import { Badge, Button, Card, ChipRow, EmptyState, Field, Grid, Icon, Info, MenuItem, Note, Photo, Row, Screen, Section, Stat, T } from '../components/ui';
import { useCards, useUnread } from '../hooks';
import { isFuture, ledger, seatsLeft, totals } from '../store/selectors';
import { TripDraft, useStore } from '../store/useStore';
import { confirm, toast } from '../store/useUI';
import { colors, radius, space } from '../theme';
import { CATEGORIES, Category, Departure, DEPARTURE_CITIES, DESTINATIONS, ItineraryDay, TripPackage } from '../types';
import { compactMoney, dateRange, duration, formatDate, isPhone, lines, money, timeAgo } from '../utils/format';
import { BookingCard } from './bookings';
import { Bell } from './discover';
import { DemoSwitcher, signOut } from './shared';

const useMe = () => useStore((s) => s.vendors.find((v) => v.id === s.session?.id));

export function VendorDashboardScreen() {
  const nav = useNavigation<any>();
  const me = useMe();
  const state = useStore();
  if (!me) return null;
  const trips = state.trips.filter((t) => t.vendorId === me.id);
  const bookings = state.bookings.filter((b) => b.vendorId === me.id);
  const t = totals(ledger(state, me.id));
  const upcoming = state.departures
    .filter((d) => d.status === 'open' && isFuture(d.date) && trips.some((x) => x.id === d.tripId && x.status === 'published'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const lastChange = (b: (typeof bookings)[number]) => b.history[b.history.length - 1].at;
  const recent = [...bookings].sort((a, b) => lastChange(b).localeCompare(lastChange(a))).slice(0, 4);

  return (
    <Screen tab title="Dashboard" subtitle={me.business} right={<Bell />}>
      <Card style={s.earn} onPress={() => nav.navigate('Earnings')}>
        <T v="label" color="rgba(255,255,255,0.7)">Total net earnings</T>
        <T v="hero" color="#fff">{money(t.net)}</T>
        <T v="small" color="rgba(255,255,255,0.7)">{money(t.gross)} booking value · {money(t.commission)} commission</T>
      </Card>
      <Grid>
        <Stat icon="map-outline" label="Active trips" value={trips.filter((x) => x.status === 'published').length} onPress={() => nav.navigate('My Trips')} />
        <Stat icon="ticket-outline" label="Total bookings" value={bookings.length} onPress={() => nav.navigate('Bookings')} />
        <Stat icon="time-outline" label="Pending requests" value={bookings.filter((b) => b.status === 'pending').length} onPress={() => nav.navigate('Bookings')} />
        <Stat icon="checkmark-circle-outline" label="Confirmed bookings" value={bookings.filter((b) => b.status === 'confirmed').length} onPress={() => nav.navigate('Bookings')} />
      </Grid>
      <Button label="Create new trip" icon="add" onPress={() => nav.navigate('TripForm')} />
      <Section title="Upcoming departures">
        {upcoming.length ? upcoming.map((d) => {
          const trip = trips.find((x) => x.id === d.tripId)!;
          const left = seatsLeft(state, d);
          return (
            <Card key={d.id} onPress={() => nav.navigate('Departures', { tripId: trip.id })}>
              <Row between><T v="title" style={{ flex: 1 }} numberOfLines={1}>{trip.title}</T>{left ? <Badge status="available" label={`${left} left`} /> : <Badge status="sold out" />}</Row>
              <T v="small" muted>{dateRange(d.date, d.returnDate)} · {d.capacity - left}/{d.capacity} seats filled</T>
              <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, ((d.capacity - left) / d.capacity) * 100)}%` }]} /></View>
            </Card>
          );
        }) : <Note icon="calendar-outline">No upcoming departures.</Note>}
      </Section>
      <Section title="Recent booking activity" action="View all" onAction={() => nav.navigate('Bookings')}>
        {recent.length ? recent.map((b) => (
          <View key={b.id} style={{ gap: 4 }}>
            <BookingCard booking={b} who="customer" />
            <T v="small" muted>Updated {timeAgo(lastChange(b))}</T>
          </View>
        )) : <Note>No bookings yet.</Note>}
      </Section>
    </Screen>
  );
}

export function MyTripsScreen() {
  const nav = useNavigation<any>();
  const id = useStore((s) => s.session?.id);
  const cards = useCards();
  const mine = useMemo(() => cards.filter((c) => c.trip.vendorId === id).sort((a, b) => b.trip.createdAt.localeCompare(a.trip.createdAt)), [cards, id]);
  const cancel = (tripId: string) => {
    const state = useStore.getState();
    const future = new Set(state.departures.filter((d) => d.tripId === tripId && isFuture(d.date)).map((d) => d.id));
    const affected = state.bookings.filter((b) => future.has(b.departureId) && b.status === 'confirmed');
    const names = affected.map((b) => `${b.contactName} (${b.item.seats})`).join(', ');
    confirm({
      title: 'Cancel this trip?',
      message: `${affected.length ? `Confirmed customers affected: ${names}.` : 'No confirmed customers are affected.'} Everyone with an active booking is notified, refunds become available, and no new requests are accepted.`,
      confirmLabel: 'Cancel trip',
      destructive: true,
      onConfirm: () => { state.cancelTrip(tripId); toast(`Trip cancelled · ${affected.length} confirmed booking(s) affected`); },
    });
  };
  return (
    <Screen tab scroll={false} title="My trips" subtitle={`${mine.length} listings`} right={<Button small label="Create" icon="add" onPress={() => nav.navigate('TripForm')} style={{ marginRight: space.xs }} />}>
      <FlatList
        data={mine}
        keyExtractor={(c) => c.trip.id}
        contentContainerStyle={{ padding: space.md, gap: space.sm }}
        renderItem={({ item: c }) => (
          <Card>
            <Card onPress={() => nav.navigate('TripDetails', { tripId: c.trip.id })} style={{ borderWidth: 0, padding: 0 }}>
              <Photo uri={c.trip.images[0]} style={{ height: 130, borderRadius: radius.md }} />
              <Row between><T v="h2" style={{ flex: 1 }} numberOfLines={1}>{c.trip.title}</T><Badge status={c.trip.status} /></Row>
              <T v="small" muted>{duration(c.trip.days, c.trip.nights)} · From {money(c.fromPrice)} · {c.upcoming.length} upcoming · {c.seats} seats open</T>
            </Card>
            {c.trip.status !== 'removed' ? (
              <>
                <Row gap={space.xs}>
                  <Button small label="Edit" onPress={() => nav.navigate('TripForm', { tripId: c.trip.id })} style={{ flex: 1 }} />
                  <Button small variant="secondary" label="Dates" onPress={() => nav.navigate('Departures', { tripId: c.trip.id })} style={{ flex: 1 }} />
                  <Button small variant="secondary" label="Packages" onPress={() => nav.navigate('Packages', { tripId: c.trip.id })} style={{ flex: 1.2 }} />
                </Row>
                {c.trip.status === 'published' && <Button small variant="danger" label="Cancel trip" onPress={() => cancel(c.trip.id)} />}
              </>
            ) : (
              <Note icon="alert-circle" tone={colors.error}>Removed by the marketplace: {c.trip.statusReason}</Note>
            )}
          </Card>
        )}
        ListEmptyComponent={<EmptyState icon="map-outline" title="No trips yet" message="Create your first package and publish it instantly." action="Create trip" onAction={() => nav.navigate('TripForm')} />}
      />
    </Screen>
  );
}

type DayDraft = { title: string; activities: string; mode: string; from: string; to: string; duration: string };
const toDraftDay = (d?: ItineraryDay): DayDraft => ({ title: d?.title ?? '', activities: d?.activities.join('\n') ?? '', mode: d?.transport?.mode ?? '', from: d?.transport?.from ?? '', to: d?.transport?.to ?? '', duration: d?.transport?.duration ?? '' });

/** Create and edit share one form containing every field listed in FRD 5.2. */
export function TripFormScreen() {
  const nav = useNavigation<any>();
  const tripId: string | undefined = useRoute<any>().params?.tripId;
  const [initial] = useState(() => {
    const s = useStore.getState();
    return { trip: s.trips.find((t) => t.id === tripId), departures: s.departures.filter((d) => d.tripId === tripId), packages: s.packages.filter((p) => p.tripId === tripId) };
  });
  const t = initial.trip;
  const [f, setF] = useState({
    title: t?.title ?? '', destination: t?.destination ?? '', description: t?.description ?? '', departureCity: t?.departureCity ?? '',
    accommodation: t?.accommodation ?? '', transportation: t?.transportation ?? '', included: t?.included.join('\n') ?? '', excluded: t?.excluded.join('\n') ?? '',
    cancellationPolicy: t?.cancellationPolicy ?? '', importantInfo: t?.importantInfo ?? '', highlights: t?.highlights.join('\n') ?? '', weather: t?.weather ?? '', season: t?.season ?? '',
  });
  const [category, setCategory] = useState<Category | ''>(t?.category ?? '');
  const [days, setDays] = useState(t?.days ?? 3);
  const [nights, setNights] = useState(t?.nights ?? 2);
  const [itinerary, setItinerary] = useState<DayDraft[]>(t?.itinerary.length ? t.itinerary.map(toDraftDay) : [toDraftDay()]);
  const [images, setImages] = useState<string[]>(t?.images ?? []);
  const [departures, setDepartures] = useState<Departure[]>(initial.departures);
  const [packages, setPackages] = useState<TripPackage[]>(initial.packages);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const bind = (k: keyof typeof f) => ({ value: f[k], onChangeText: (v: string) => setF((x) => ({ ...x, [k]: v })), error: errors[k] });
  const setDay = (i: number, patch: Partial<DayDraft>) => setItinerary((l) => l.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const err = (k: string) => (errors[k] ? <T v="small" color={colors.error}>{errors[k]}</T> : null);

  const publish = () => {
    const e: Record<string, string> = {};
    const required: [keyof typeof f, string][] = [['title', 'Trip title'], ['destination', 'Destination'], ['description', 'Description'], ['departureCity', 'Departure city'], ['accommodation', 'Accommodation'], ['transportation', 'Transportation'], ['included', 'Included services'], ['excluded', 'Excluded services'], ['cancellationPolicy', 'Cancellation policy'], ['importantInfo', 'Important information']];
    required.forEach(([k, label]) => { if (!f[k].trim()) e[k] = `${label} is required.`; });
    if (!category) e.category = 'Choose a category.';
    if (nights > days) e.duration = 'Nights cannot exceed days.';
    if (itinerary.some((d) => !d.title.trim() || !d.activities.trim())) e.itinerary = 'Every itinerary day needs a title and at least one activity.';
    if (!departures.length) e.departures = 'Add at least one departure date.';
    if (!packages.some((p) => p.active)) e.packages = 'Add at least one package.';
    if (!images.length) e.images = 'Add at least one photo.';
    setErrors(e);
    const first = Object.values(e)[0];
    if (first) return toast(first, 'error');
    const draft: TripDraft = {
      title: f.title.trim(), destination: f.destination.trim(), description: f.description.trim(), departureCity: f.departureCity.trim(),
      region: /neelum|arang|ratti|kashmir|muzaffarabad/i.test(f.destination) ? 'Azad Kashmir' : 'Gilgit-Baltistan',
      category: category as Category, extraCategories: (t?.extraCategories ?? []).filter((c) => c !== category), days, nights, images,
      highlights: lines(f.highlights), weather: f.weather.trim() || 'Seasonal', season: f.season.trim() || 'Check forecast',
      itinerary: itinerary.map((d) => ({ title: d.title.trim(), activities: lines(d.activities), transport: d.mode.trim() ? { mode: d.mode.trim(), from: d.from.trim(), to: d.to.trim(), duration: d.duration.trim() } : undefined })),
      accommodation: f.accommodation.trim(), transportation: f.transportation.trim(), included: lines(f.included), excluded: lines(f.excluded),
      cancellationPolicy: f.cancellationPolicy.trim(), importantInfo: f.importantInfo.trim(),
    };
    setLoading(true);
    setTimeout(() => {
      const r = useStore.getState().saveTrip(draft, departures, packages, tripId);
      setLoading(false);
      if (!r.ok) return toast(r.error, 'error');
      toast(tripId ? 'Changes saved' : 'Trip published');
      nav.goBack();
    }, 600);
  };

  return (
    <Screen title={tripId ? 'Edit trip' : 'Create trip'} footer={<Button label={tripId ? 'Save changes' : 'Publish trip'} loading={loading} onPress={publish} />}>
      <Note icon="flash-outline" tone={colors.success}>{tripId ? 'Changes apply immediately. Existing bookings keep their original price.' : 'Approved vendors publish instantly. No listing review is required.'}</Note>
      <Section title="Basics">
        <Field label="Trip title" placeholder="Hunza Valley – 5 Days" {...bind('title')} />
        <Field label="Destination" placeholder="Choose below or type" {...bind('destination')} />
        <ChipRow inset={0} options={DESTINATIONS} value={f.destination} onChange={(v) => setF((x) => ({ ...x, destination: v }))} />
        <T v="label">Trip category</T>
        <ChipRow wrap options={CATEGORIES} value={category || undefined} onChange={setCategory} />
        {err('category')}
        <Field label="Description" multiline {...bind('description')} />
        <Field label="Departure city" {...bind('departureCity')} />
        <ChipRow inset={0} options={DEPARTURE_CITIES} value={f.departureCity} onChange={(v) => setF((x) => ({ ...x, departureCity: v }))} />
        <Row between><T v="title">Duration (days)</T><Stepper label="days" value={days} max={30} onChange={setDays} /></Row>
        <Row between><T v="title">Nights</T><Stepper label="nights" value={nights} min={0} max={30} onChange={setNights} /></Row>
        {err('duration')}
      </Section>
      <Section title="Departure and return dates">
        <DepartureEditor
          items={departures}
          tripDays={days}
          onSave={(d) => {
            const taken = d.offlineBooked + useStore.getState().bookings.filter((b) => b.departureId === d.id && b.status === 'confirmed').reduce((n, b) => n + b.item.seats, 0);
            if (d.capacity < taken) return `Capacity cannot be lower than the ${taken} seats already booked.`;
            setDepartures((l) => (l.some((x) => x.id === d.id) ? l.map((x) => (x.id === d.id ? d : x)) : [...l, d]));
          }}
          onRemove={(d) => (useStore.getState().bookings.some((b) => b.departureId === d.id) ? toast('This date has bookings. Cancel it from Departure management.', 'error') : setDepartures((l) => l.filter((x) => x.id !== d.id)))}
        />
        {err('departures')}
      </Section>
      <Section title="Packages and pricing">
        <PackageEditor
          items={packages}
          onSave={(p) => setPackages((l) => (l.some((x) => x.id === p.id) ? l.map((x) => (x.id === p.id ? p : x)) : [...l, p]))}
          onRemove={(p) => setPackages((l) => (useStore.getState().bookings.some((b) => b.item.packageId === p.id) ? l.map((x) => (x.id === p.id ? { ...x, active: false } : x)) : l.filter((x) => x.id !== p.id)))}
        />
        {err('packages')}
      </Section>
      <Section title="Day-by-day itinerary">
        {itinerary.map((d, i) => (
          <Card key={i}>
            <Row between>
              <T v="title">Day {i + 1}</T>
              {itinerary.length > 1 && <Button small variant="danger" label="Remove" onPress={() => setItinerary((l) => l.filter((_, j) => j !== i))} />}
            </Row>
            <Field label="Day title" value={d.title} onChangeText={(v) => setDay(i, { title: v })} />
            <Field label="Activities (one per line)" multiline value={d.activities} onChangeText={(v) => setDay(i, { activities: v })} />
            <Field label="Transport leg (optional)" placeholder="e.g. Coaster" value={d.mode} onChangeText={(v) => setDay(i, { mode: v })} />
            {!!d.mode && (
              <>
                <Field label="From" value={d.from} onChangeText={(v) => setDay(i, { from: v })} />
                <Field label="To" value={d.to} onChangeText={(v) => setDay(i, { to: v })} />
                <Field label="Approximate travel time" placeholder="e.g. 7h" value={d.duration} onChangeText={(v) => setDay(i, { duration: v })} />
              </>
            )}
          </Card>
        ))}
        <Button small variant="secondary" icon="add" label="Add day" onPress={() => setItinerary((l) => [...l, toDraftDay()])} />
        {err('itinerary')}
      </Section>
      <Section title="Stay and travel">
        <Field label="Accommodation details" multiline {...bind('accommodation')} />
        <Field label="Transportation arrangements" multiline {...bind('transportation')} />
        <Field label="Included services (one per line)" multiline {...bind('included')} />
        <Field label="Excluded services (one per line)" multiline {...bind('excluded')} />
      </Section>
      <Section title="Trip photos">
        <PhotoPicker value={images} onChange={setImages} max={8} />
        {err('images')}
      </Section>
      <Section title="Policies">
        <Field label="Cancellation policy" multiline {...bind('cancellationPolicy')} />
        <Field label="Important information and restrictions" multiline {...bind('importantInfo')} />
      </Section>
      <Section title="Optional highlights">
        <Field label="Highlights (one per line)" multiline {...bind('highlights')} />
        <Field label="Weather" placeholder="+12°C" {...bind('weather')} />
        <Field label="Season note" placeholder="Autumn colours" {...bind('season')} />
      </Section>
    </Screen>
  );
}

export function DeparturesScreen() {
  const { tripId } = useRoute<any>().params;
  const trip = useStore((s) => s.trips.find((t) => t.id === tripId));
  const departures = useStore((s) => s.departures);
  const items = useMemo(() => departures.filter((d) => d.tripId === tripId), [departures, tripId]);
  if (!trip) return null;
  return (
    <Screen title="Departure management" subtitle={trip.title}>
      <DepartureEditor
        items={items}
        tripDays={trip.days}
        onSave={(d) => {
          const r = useStore.getState().saveDeparture({ ...d, tripId });
          if (!r.ok) return r.error;
          toast('Departure saved');
        }}
        onRemove={(d) => confirm({ title: 'Remove this departure?', confirmLabel: 'Remove', destructive: true, onConfirm: () => { const r = useStore.getState().removeDeparture(d.id); toast(r.ok ? 'Departure removed' : r.error, r.ok ? 'success' : 'error'); } })}
        onCancelDeparture={(d) => {
          const affected = useStore.getState().bookings.filter((b) => b.departureId === d.id && b.status === 'confirmed');
          confirm({ title: `Cancel the ${formatDate(d.date)} departure?`, message: `${affected.length} confirmed booking(s)${affected.length ? `: ${affected.map((b) => b.contactName).join(', ')}` : ''}. Customers are notified and can request refunds.`, confirmLabel: 'Cancel date', destructive: true, onConfirm: () => { useStore.getState().cancelDeparture(d.id); toast('Departure cancelled'); } });
        }}
      />
    </Screen>
  );
}

export function PackagesScreen() {
  const { tripId } = useRoute<any>().params;
  const trip = useStore((s) => s.trips.find((t) => t.id === tripId));
  const packages = useStore((s) => s.packages);
  const items = useMemo(() => packages.filter((p) => p.tripId === tripId), [packages, tripId]);
  if (!trip) return null;
  return (
    <Screen title="Package management" subtitle={trip.title}>
      <PackageEditor
        items={items}
        onSave={(p) => { useStore.getState().savePackage({ ...p, tripId }); toast('Package saved'); }}
        onRemove={(p) => confirm({ title: `Remove ${p.name}?`, confirmLabel: 'Remove', destructive: true, onConfirm: () => { const r = useStore.getState().removePackage(p.id); toast(r.ok ? 'Package removed' : r.error, r.ok ? 'success' : 'error'); } })}
      />
      <Note>Existing bookings keep the price they were made at.</Note>
    </Screen>
  );
}

const V_FILTERS = ['Requests', 'Awaiting payment', 'Confirmed', 'Cancelled', 'All'] as const;
const V_MATCH: Record<(typeof V_FILTERS)[number], string[] | null> = { Requests: ['pending'], 'Awaiting payment': ['approved', 'awaiting_payment'], Confirmed: ['confirmed'], Cancelled: ['cancelled', 'rejected', 'refund_requested', 'refunded'], All: null };

export function VendorBookingsScreen() {
  const id = useStore((s) => s.session?.id);
  const bookings = useStore((s) => s.bookings);
  const [filter, setFilter] = useState<(typeof V_FILTERS)[number]>('Requests');
  const list = useMemo(() => bookings.filter((b) => b.vendorId === id && (!V_MATCH[filter] || V_MATCH[filter]!.includes(b.status))).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [bookings, id, filter]);
  const act = useStore.getState;
  return (
    <Screen tab scroll={false} title="Bookings" right={<Bell />}>
      <View style={{ paddingBottom: space.xs }}><ChipRow options={V_FILTERS} value={filter} onChange={setFilter} /></View>
      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: space.md, gap: space.sm }}
        renderItem={({ item: b }) => (
          <BookingCard booking={b} who="customer">
            {b.status === 'pending' && (
              <Row gap={space.xs}>
                <Button small variant="danger" label="Reject" style={{ flex: 1 }} onPress={() => confirm({ title: 'Reject this booking?', message: 'The customer is notified and no payment is taken.', confirmLabel: 'Reject', destructive: true, input: { placeholder: 'Reason for rejection', required: true }, onConfirm: (t) => { act().rejectBooking(b.id, t); toast('Booking rejected'); } })} />
                <Button small variant="success" label="Accept" style={{ flex: 1 }} onPress={() => { const r = act().acceptBooking(b.id); toast(r.ok ? 'Booking accepted' : r.error, r.ok ? 'success' : 'error'); }} />
              </Row>
            )}
          </BookingCard>
        )}
        ListEmptyComponent={<EmptyState icon="ticket-outline" title="Nothing here" message="Bookings with this status will appear here." />}
      />
    </Screen>
  );
}

export function EarningsScreen() {
  const nav = useNavigation<any>();
  const state = useStore();
  const id = state.session?.id;
  const rows = ledger(state, id);
  const t = totals(rows);
  const [view, setView] = useState<'By booking' | 'Transactions'>('By booking');
  const payments = state.payments.filter((p) => p.vendorId === id).sort((a, b) => b.at.localeCompare(a.at));
  const title = (bid: string) => state.trips.find((x) => x.id === state.bookings.find((b) => b.id === bid)?.tripId)?.title ?? '';
  return (
    <Screen tab title="Earnings">
      <Grid>
        <Stat icon="cash-outline" label="Booking revenue" value={compactMoney(t.gross)} />
        <Stat icon="remove-circle-outline" label="Commission deducted" value={compactMoney(t.commission)} />
        <Stat icon="wallet-outline" label="Net earnings" value={compactMoney(t.net)} />
        <Stat icon="checkmark-done-outline" label="Paid out" value={compactMoney(t.paidOut)} />
      </Grid>
      <Note>Payouts are simulated and scheduled about {state.settings.payoutDays} days after trip completion.</Note>
      <ChipRow wrap options={['By booking', 'Transactions'] as const} value={view} onChange={setView} />
      {view === 'By booking' ? (
        rows.length ? rows.map((r) => (
          <Card key={r.id} onPress={() => nav.navigate('BookingDetails', { bookingId: r.bookingId })}>
            <Row between><T v="title" style={{ flex: 1 }} numberOfLines={1}>{title(r.bookingId)}</T><Badge status={r.refunded >= r.bookingAmount ? 'refunded' : r.onHold ? 'on hold' : r.payoutStatus} /></Row>
            <T v="small" muted>{r.booking?.ref} · {formatDate(r.at, true)}</T>
            <Info label="Booking value" value={money(r.bookingAmount)} />
            {r.refunded > 0 && <Info label="Refunded" value={`– ${money(r.refunded)}`} />}
            <Info label={`Commission (${r.rate}%)`} value={`– ${money(r.commission)}`} />
            <Info label="Your earnings" value={money(r.net)} bold />
          </Card>
        )) : <EmptyState icon="wallet-outline" title="No earnings yet" message="Paid bookings appear here." />
      ) : payments.length ? (
        payments.map((p) => (
          <Card key={p.id} onPress={() => nav.navigate('BookingDetails', { bookingId: p.bookingId })}>
            <Row between><T v="title">{money(p.amount)}</T><Badge status={p.status} /></Row>
            <T v="small" muted>{title(p.bookingId)} · {p.method} · {formatDate(p.at, true)}</T>
          </Card>
        ))
      ) : (
        <EmptyState icon="swap-horizontal-outline" title="No transactions" message="Payment attempts appear here." />
      )}
    </Screen>
  );
}

export function VendorAccountScreen() {
  const nav = useNavigation<any>();
  const me = useMe();
  const reviews = useStore((s) => s.reviews);
  const unread = useUnread();
  if (!me) return null;
  return (
    <Screen tab title="Profile" right={<Bell />}>
      <Card>
        <Row between><T v="h2" style={{ flex: 1 }}>{me.business}</T><Badge status={me.status} /></Row>
        <T v="small" muted>{me.owner} · {me.email}</T>
        <T>{me.description}</T>
        <Button small variant="secondary" label="Edit business profile" onPress={() => nav.navigate('EditBusiness')} />
      </Card>
      <View>
        <MenuItem icon="star-outline" label="Reviews on my trips" value={reviews.filter((r) => r.vendorId === me.id && r.status === 'visible').length} onPress={() => nav.navigate('VendorReviews')} />
        <MenuItem icon="chatbubbles-outline" label="Customer messages" onPress={() => nav.navigate('Messages')} />
        <MenuItem icon="notifications-outline" label="Notifications" value={unread} onPress={() => nav.navigate('Notifications')} />
        <MenuItem icon="storefront-outline" label="View public profile" onPress={() => nav.navigate('VendorPublic', { vendorId: me.id })} />
        <MenuItem icon="log-out-outline" label="Sign out" danger onPress={signOut} />
      </View>
      <Section title="Verification documents">
        {me.documents.map((d) => (
          <Card key={d.id}><Row gap={space.sm}><Icon name="document-text-outline" size={20} color={colors.text} /><View style={{ flex: 1 }}><T v="title">{d.type}</T><T v="small" muted>{d.fileName} · {formatDate(d.uploadedAt, true)}</T></View></Row></Card>
        ))}
      </Section>
      <DemoSwitcher />
    </Screen>
  );
}

export function VendorReviewsScreen() {
  const id = useStore((s) => s.session?.id);
  const reviews = useStore((s) => s.reviews);
  const trips = useStore((s) => s.trips);
  const list = reviews.filter((r) => r.vendorId === id && r.status === 'visible');
  return (
    <Screen title="Reviews" subtitle={list.length ? `${(list.reduce((n, r) => n + r.rating, 0) / list.length).toFixed(2)} average · ${list.length} reviews` : undefined}>
      {list.length ? <View>{list.map((r) => <ReviewCard key={r.id} review={r} tripTitle={trips.find((t) => t.id === r.tripId)?.title} />)}</View> : <EmptyState icon="star-outline" title="No reviews yet" message="Reviews from travellers appear here." />}
    </Screen>
  );
}

export function EditBusinessScreen() {
  const nav = useNavigation<any>();
  const me = useMe();
  const [f, setF] = useState({ business: me?.business ?? '', owner: me?.owner ?? '', phone: me?.phone ?? '', address: me?.address ?? '', description: me?.description ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!me) return null;
  const bind = (k: keyof typeof f) => ({ value: f[k], onChangeText: (v: string) => setF((x) => ({ ...x, [k]: v })), error: errors[k] });
  const save = () => {
    const e: Record<string, string> = {};
    (Object.keys(f) as (keyof typeof f)[]).forEach((k) => { if (!f[k].trim()) e[k] = 'This field is required.'; });
    if (f.phone && !isPhone(f.phone)) e.phone = 'Enter a valid phone number.';
    setErrors(e);
    if (Object.keys(e).length) return;
    useStore.getState().updateVendor(me.id, f);
    toast('Profile updated');
    nav.goBack();
  };
  return (
    <Screen title="Business profile" footer={<Button label="Save changes" onPress={save} />}>
      <Field label="Business name" {...bind('business')} />
      <Field label="Owner or representative" {...bind('owner')} />
      <Field label="Phone number" keyboardType="phone-pad" {...bind('phone')} />
      <Field label="Business address" {...bind('address')} />
      <Field label="Description" multiline {...bind('description')} />
    </Screen>
  );
}

const s = StyleSheet.create({
  earn: { backgroundColor: colors.primary, borderColor: colors.primary, gap: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.chip, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.coral },
});
