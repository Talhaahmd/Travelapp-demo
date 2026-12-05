import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stepper } from '../components/pickers';
import { Lightbox, ReviewCard, Thumbs } from '../components/reviews';
import { FavouriteButton, GridCard } from '../components/TripCard';
import { Badge, Button, Card, Chip, EmptyState, Field, Icon, Info, Note, Photo, Row, Screen, Section, Sheet, Stars, T } from '../components/ui';
import { useCards } from '../hooks';
import { isFuture, seatsLeft } from '../store/selectors';
import { useStore } from '../store/useStore';
import { confirm, toast } from '../store/useUI';
import { colors, radius, space } from '../theme';
import { Departure, ItineraryDay } from '../types';
import { dateRange, duration, formatDate, isPhone, money } from '../utils/format';

function useTrip(tripId: string) {
  const cards = useCards();
  return cards.find((c) => c.trip.id === tripId);
}

/** All upcoming departures including cancelled ones, so sold-out and cancelled dates stay visible. */
function useDepartures(tripId: string) {
  const departures = useStore((s) => s.departures);
  const bookings = useStore((s) => s.bookings);
  const settings = useStore((s) => s.settings);
  return useMemo(
    () =>
      departures
        .filter((d) => d.tripId === tripId && isFuture(d.date))
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((d) => ({ ...d, left: seatsLeft({ bookings, settings }, d) })),
    [departures, bookings, settings, tripId],
  );
}
type Dep = Departure & { left: number };
const bookable = (d: Dep) => d.status === 'open' && d.left > 0;

function DepartureList({ items, value, onChange }: { items: Dep[]; value?: string; onChange: (id: string) => void }) {
  if (!items.length) return <Note icon="calendar-outline">No upcoming departures have been scheduled.</Note>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
      {items.map((d) => {
        const on = value === d.id;
        const ok = bookable(d);
        return (
          <Pressable key={d.id} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !ok }} disabled={!ok} onPress={() => onChange(d.id)} style={[s.dep, on && s.selected, !ok && { backgroundColor: colors.bgAlt }]}>
            <T v="title">{dateRange(d.date, d.returnDate)}</T>
            <T v="small" muted>Capacity {d.capacity}</T>
            {d.status === 'cancelled' ? <Badge status="cancelled" /> : d.left === 0 ? <Badge status="sold out" /> : <Badge status={d.left <= 4 ? 'few seats' : 'available'} label={`${d.left} seats left`} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function PackageList({ tripId, value, onChange }: { tripId: string; value?: string; onChange: (id: string) => void }) {
  const packages = useStore((s) => s.packages);
  return (
    <View style={{ gap: space.xs }}>
      {packages.filter((p) => p.tripId === tripId && p.active).map((p) => (
        <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: value === p.id }} onPress={() => onChange(p.id)} style={[s.pack, value === p.id && s.selected]}>
          <Icon name={value === p.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={value === p.id ? colors.coral : colors.textMuted} />
          <View style={{ flex: 1 }}>
            <T v="title">{p.name}</T>
            <T v="small" muted>{p.description}</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T v="price">{money(p.price)}</T>
            <T v="small" muted>per person</T>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function Connector({ label, value }: { label: string; value: string }) {
  return (
    <Row style={s.connector} gap={space.sm}>
      <Icon name="arrow-down" size={17} color={colors.text} />
      <T v="title" style={{ flex: 1 }}>{label}</T>
      <T v="label">{value}</T>
    </Row>
  );
}

function Itinerary({ days }: { days: ItineraryDay[] }) {
  return (
    <View style={{ gap: space.sm }}>
      {days.map((d, i) => (
        <View key={i} style={{ gap: space.sm }}>
          {d.transport && <Connector label={`${d.transport.mode}: ${d.transport.from} → ${d.transport.to}`} value={d.transport.duration} />}
          <Row style={{ alignItems: 'flex-start' }} gap={space.sm}>
            <View style={s.dayDot}><T v="label" color="#fff">{i + 1}</T></View>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="title">Day {i + 1} – {d.title}</T>
              {d.activities.map((a) => <T key={a} muted>• {a}</T>)}
            </View>
          </Row>
        </View>
      ))}
    </View>
  );
}

const Bullets = ({ items, ok }: { items: string[]; ok: boolean }) => (
  <View style={{ gap: 6 }}>
    {items.map((x) => (
      <Row key={x} gap={space.xs} style={{ alignItems: 'flex-start' }}>
        <Icon name={ok ? 'checkmark' : 'close'} size={17} color={ok ? colors.success : colors.error} />
        <T style={{ flex: 1 }}>{x}</T>
      </Row>
    ))}
  </View>
);

const REPORT_REASONS = ['Misleading photos', 'Incorrect price or details', 'Suspected scam', 'Inappropriate content'];

export function TripDetailsScreen() {
  const nav = useNavigation<any>();
  const { tripId } = useRoute<any>().params;
  const data = useTrip(tripId);
  const departures = useDepartures(tripId);
  const packages = useStore((s) => s.packages);
  const reviews = useStore((s) => s.reviews);
  const vendor = useStore((s) => s.vendors.find((v) => v.id === data?.trip.vendorId));
  const session = useStore((s) => s.session);
  const [depId, setDepId] = useState<string>();
  const [pkgId, setPkgId] = useState<string>();
  const [preview, setPreview] = useState<number | null>(null);
  const [report, setReport] = useState(false);

  if (!data || !vendor) return <Screen title="Trip"><EmptyState icon="alert-circle-outline" title="Trip not found" message="This listing is no longer available." /></Screen>;
  const { trip } = data;
  const dep = departures.find((d) => d.id === depId && bookable(d)) ?? departures.find(bookable);
  const active = packages.filter((p) => p.tripId === trip.id && p.active);
  const pkg = active.find((p) => p.id === pkgId) ?? active[0];
  const shown = reviews.filter((r) => r.tripId === trip.id && r.status === 'visible');
  const mine = session?.role === 'vendor' && session.id === trip.vendorId;
  const live = trip.status === 'published' && vendor.status === 'approved';
  const customerView = !session || session.role === 'customer';

  const contact = () => {
    if (!session) {
      toast('Sign in to contact the vendor', 'info');
      return nav.navigate('Login');
    }
    nav.navigate('Chat', { customerId: session.id, vendorId: vendor.id });
  };

  const footer = customerView ? (
    <Row gap={space.sm}>
      <View style={{ flex: 1 }}>
        <T v="price">{pkg ? money(pkg.price) : '—'}</T>
        <T v="small" muted numberOfLines={1}>{pkg?.name} · {dep ? formatDate(dep.date) : 'no seats available'}</T>
      </View>
      <Button label={!live ? 'Unavailable' : dep ? 'Book now' : departures.length ? 'Sold out' : 'No dates'} disabled={!live || !dep || !pkg} onPress={() => nav.navigate('BookTrip', { tripId, departureId: dep!.id, packageId: pkg!.id })} style={{ flex: 1 }} />
    </Row>
  ) : mine ? (
    <Row gap={space.xs}>
      <Button label="Edit trip" icon="create-outline" onPress={() => nav.navigate('TripForm', { tripId })} style={{ flex: 1 }} />
      <Button label="Departures" variant="secondary" onPress={() => nav.navigate('Departures', { tripId })} style={{ flex: 1 }} />
    </Row>
  ) : session?.role === 'admin' ? (
    trip.status === 'removed' ? (
      <Button label="Restore listing" onPress={() => { useStore.getState().restoreTrip(trip.id); toast('Listing restored'); }} />
    ) : (
      <Button label="Remove listing" variant="danger" icon="trash-outline" onPress={() => confirm({ title: 'Remove this listing?', message: 'It disappears from search and upcoming bookings are cancelled with full refund eligibility.', confirmLabel: 'Remove', destructive: true, input: { placeholder: 'Reason for removal', required: true }, onConfirm: (r) => { useStore.getState().removeTrip(trip.id, r); toast('Listing removed'); } })} />
    )
  ) : undefined;

  return (
    <Screen title={trip.title} subtitle={dep ? `${trip.destination} · ${dateRange(dep.date, dep.returnDate)}` : trip.destination} right={<FavouriteButton tripId={trip.id} size={38} />} footer={footer}>
      {trip.status !== 'published' && <Note icon="alert-circle" tone={colors.error}>This listing is {trip.status}. {trip.statusReason}</Note>}

      <Pressable accessibilityRole="imagebutton" accessibilityLabel="Open photo gallery" onPress={() => setPreview(0)} style={s.cover}>
        <Photo uri={trip.images[0]} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={s.coverShade}>
          <T v="hero" color="#fff" style={{ flex: 1 }} numberOfLines={2}>{trip.destination}</T>
          {dep && <View style={s.datePill}><T v="label">{dateRange(dep.date, dep.returnDate)}</T></View>}
        </LinearGradient>
      </Pressable>
      <Lightbox images={trip.images} index={preview} onClose={() => setPreview(null)} />
      {trip.images.length > 1 && <Thumbs images={trip.images} size={76} />}

      <Row style={{ flexWrap: 'wrap' }} gap={6}>
        <Chip label={trip.weather} icon="thermometer-outline" />
        <Chip label={trip.season} icon="partly-sunny-outline" />
        <Chip label={trip.category} icon="pricetag-outline" />
        {trip.highlights.map((h) => <Chip key={h} label={h} />)}
      </Row>

      <View style={s.stats}>
        {[['Budget from', money(data.fromPrice)], ['Duration', duration(trip.days, trip.nights)], ['Departs', trip.departureCity], ['Seats', String(dep?.left ?? 0)]].map(([k, v]) => (
          <View key={k} style={{ width: '50%', paddingVertical: space.xs }}>
            <T v="small" muted>{k}</T>
            <T v="h2">{v}</T>
          </View>
        ))}
      </View>

      <Pressable accessibilityRole="button" onPress={() => nav.navigate('Reviews', { tripId })}>
        <Row gap={space.xs}>
          <Stars value={data.rating} />
          <T v="label">{data.reviewCount ? `${data.rating.toFixed(2)} · ${data.reviewCount} reviews` : 'No reviews yet'}</T>
        </Row>
      </Pressable>

      <Section title="About this trip">
        <T>{trip.description}</T>
      </Section>

      <Section title="Departure dates">
        <DepartureList items={departures} value={dep?.id} onChange={setDepId} />
      </Section>

      <Section title="Package options">
        <PackageList tripId={trip.id} value={pkg?.id} onChange={setPkgId} />
      </Section>

      <Section title="Day-by-day itinerary">
        <Itinerary days={trip.itinerary} />
      </Section>

      <Section title="Accommodation">
        <Card><Row gap={space.sm}><Icon name="bed-outline" size={22} color={colors.coral} /><T style={{ flex: 1 }}>{trip.accommodation}</T></Row></Card>
      </Section>
      <Section title="Transportation">
        <Card><Row gap={space.sm}><Icon name="bus-outline" size={22} color={colors.coral} /><T style={{ flex: 1 }}>{trip.transportation}</T></Row></Card>
      </Section>
      <Section title="Included"><Bullets items={trip.included} ok /></Section>
      <Section title="Not included"><Bullets items={trip.excluded} ok={false} /></Section>
      <Section title="Cancellation policy"><Note icon="refresh-circle-outline">{trip.cancellationPolicy}</Note></Section>
      <Section title="Important travel instructions"><Note icon="warning-outline" tone={colors.warning}>{trip.importantInfo}</Note></Section>

      <Section title="Your tour operator">
        <Card onPress={() => nav.navigate('VendorPublic', { vendorId: vendor.id })}>
          <Row gap={space.sm}>
            <View style={s.vendorDot}><T v="h2" color="#fff">{vendor.business[0]}</T></View>
            <View style={{ flex: 1 }}>
              <Row gap={4}><T v="title">{vendor.business}</T>{vendor.status === 'approved' && <Icon name="checkmark-circle" size={15} color={colors.info} />}</Row>
              <T v="small" muted>{vendor.address}</T>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.textMuted} />
          </Row>
        </Card>
        {customerView && (
          <Row gap={space.xs}>
            <Button small label="Contact vendor" icon="chatbubble-outline" onPress={contact} style={{ flex: 1 }} />
            <Button small label="Call" icon="call-outline" variant="secondary" onPress={() => Linking.openURL(`tel:${vendor.phone.replace(/\s/g, '')}`).catch(() => toast(vendor.phone, 'info'))} />
          </Row>
        )}
      </Section>

      <Section title="Reviews" action={shown.length ? `See all ${shown.length}` : undefined} onAction={() => nav.navigate('Reviews', { tripId })}>
        {shown.length ? shown.slice(0, 2).map((r) => <ReviewCard key={r.id} review={r} />) : <Note>Be the first to review after completing this trip.</Note>}
        <Button small variant="secondary" label="Read and write reviews" onPress={() => nav.navigate('Reviews', { tripId })} />
      </Section>

      {customerView && (
        <Pressable accessibilityRole="button" onPress={() => (session ? setReport(true) : nav.navigate('Login'))}>
          <Row style={{ justifyContent: 'center' }} gap={6}><Icon name="flag-outline" size={15} color={colors.textMuted} /><T v="label" muted>Report this listing</T></Row>
        </Pressable>
      )}
      <Sheet visible={report} onClose={() => setReport(false)} title="Report listing">
        {REPORT_REASONS.map((r) => <Button key={r} variant="secondary" label={r} onPress={() => { useStore.getState().reportTrip(trip.id, r); setReport(false); toast('Report sent to the marketplace team'); }} />)}
      </Sheet>
    </Screen>
  );
}

/** Departure → package → seats → review → submit (FRD 6.1). */
export function BookTripScreen() {
  const nav = useNavigation<any>();
  const params = useRoute<any>().params;
  const data = useTrip(params.tripId);
  const departures = useDepartures(params.tripId);
  const packages = useStore((s) => s.packages);
  const user = useStore((s) => (s.session?.role === 'customer' ? s.customers.find((c) => c.id === s.session!.id) : undefined));
  const session = useStore((s) => s.session);
  const responseHours = useStore((s) => s.settings.vendorResponseHours);
  const [depId, setDepId] = useState<string>(params.departureId);
  const [pkgId, setPkgId] = useState<string>(params.packageId);
  const [seats, setSeats] = useState(1);
  const [review, setReview] = useState(false);
  const [name, setName] = useState<string>();
  const [phone, setPhone] = useState<string>();
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (!data) return <Screen title="Book"><EmptyState icon="alert-circle-outline" title="Trip not found" message="This listing is no longer available." /></Screen>;
  const dep = departures.find((d) => d.id === depId && bookable(d));
  const pkg = packages.find((p) => p.id === pkgId && p.active);
  const count = Math.max(1, Math.min(seats, dep?.left ?? 1));
  const total = (pkg?.price ?? 0) * count;
  const contactName = name ?? user?.name ?? '';
  const contactPhone = phone ?? user?.phone ?? '';

  const submit = () => {
    const e: Record<string, string> = {};
    if (!contactName.trim()) e.name = 'Contact name is required.';
    if (!isPhone(contactPhone)) e.phone = 'Enter a valid phone number.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    setTimeout(() => {
      const result = useStore.getState().createBooking({ tripId: params.tripId, departureId: dep!.id, packageId: pkg!.id, seats: count, contactName, contactPhone, notes: notes.trim() || undefined });
      setLoading(false);
      if (!result.ok) return toast(result.error, 'error');
      toast('Booking request submitted');
      nav.replace('BookingDetails', { bookingId: result.id });
    }, 700);
  };

  const footer = (
    <>
      <Row between>
        <T muted>{count} × {pkg ? money(pkg.price) : '—'}</T>
        <T v="h1">{money(total)}</T>
      </Row>
      {!review ? (
        <Button label="Review booking" disabled={!dep || !pkg} onPress={() => setReview(true)} />
      ) : !session ? (
        <>
          <Button label="Log in to submit" onPress={() => nav.navigate('Login')} />
          <Button label="Create an account" variant="secondary" onPress={() => nav.navigate('Register')} />
        </>
      ) : session.role !== 'customer' ? (
        <Button label="Sign in as a customer to book" disabled />
      ) : (
        <Button label="Submit booking request" loading={loading} disabled={!dep || !pkg} onPress={submit} />
      )}
    </>
  );

  return (
    <Screen title={review ? 'Review booking' : 'Select your trip'} subtitle={data.trip.title} footer={footer}>
      {!review ? (
        <>
          <Section title="1. Departure date"><DepartureList items={departures} value={depId} onChange={setDepId} /></Section>
          <Section title="2. Package"><PackageList tripId={params.tripId} value={pkgId} onChange={setPkgId} /></Section>
          <Section title="3. Seats">
            <Row between>
              <T muted>{dep ? `${dep.left} available on this date` : 'Choose an available date'}</T>
              <Stepper label="seats" value={count} max={dep?.left ?? 1} onChange={setSeats} />
            </Row>
          </Section>
        </>
      ) : (
        <>
          <Card>
            <Row gap={space.sm}>
              <Photo uri={data.trip.images[0]} style={s.mini} />
              <View style={{ flex: 1 }}><T v="title">{data.trip.title}</T><T v="small" muted>{data.vendorName}</T></View>
            </Row>
            <Info label="Departure" value={dep ? dateRange(dep.date, dep.returnDate) : 'Unavailable'} />
            <Info label="Departs from" value={data.trip.departureCity} />
            <Info label="Package" value={pkg?.name ?? '—'} />
            <Info label="Seats" value={count} />
            <Info label="Price per person" value={money(pkg?.price ?? 0)} />
            <Info label="Total amount" value={money(total)} bold />
          </Card>
          {!dep && <Note icon="alert-circle" tone={colors.error}>This departure is no longer available. Go back and choose another date.</Note>}
          {!session && <Note icon="lock-closed-outline">You can browse freely, but an account is needed to book.</Note>}
          {user && (
            <>
              <Field label="Contact name" value={contactName} onChangeText={setName} error={errors.name} />
              <Field label="Contact phone" value={contactPhone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" placeholder="+92 300 1234567" />
              <Field label="Notes for the vendor (optional)" value={notes} onChangeText={setNotes} multiline />
            </>
          )}
          <Note>No payment now. The vendor reviews your request (usually within {responseHours} hours); you pay only after approval.</Note>
          <Section title="Cancellation policy"><T muted>{data.trip.cancellationPolicy}</T></Section>
          <Button small variant="secondary" label="Change selection" onPress={() => setReview(false)} />
        </>
      )}
    </Screen>
  );
}

export function VendorPublicScreen() {
  const nav = useNavigation<any>();
  const { vendorId } = useRoute<any>().params;
  const vendor = useStore((s) => s.vendors.find((v) => v.id === vendorId));
  const reviews = useStore((s) => s.reviews);
  const session = useStore((s) => s.session);
  const cards = useCards();
  if (!vendor) return <Screen title="Vendor"><EmptyState icon="business-outline" title="Not found" message="This operator is unavailable." /></Screen>;
  const trips = cards.filter((c) => c.trip.vendorId === vendorId && c.trip.status === 'published' && vendor.status === 'approved');
  const rs = reviews.filter((r) => r.vendorId === vendorId && r.status === 'visible');
  const avg = rs.length ? rs.reduce((n, r) => n + r.rating, 0) / rs.length : 0;
  return (
    <Screen title={vendor.business} subtitle="Tour operator">
      <T>{vendor.description}</T>
      <Row gap={space.xs}><Stars value={avg} /><T v="label">{avg.toFixed(2)} · {rs.length} reviews</T></Row>
      <Card>
        <Info label="Representative" value={vendor.owner} />
        <Info label="Phone" value={vendor.phone} />
        <Info label="Email" value={vendor.email} />
        <Info label="Office" value={vendor.address} />
      </Card>
      <Row gap={space.xs}>
        {(!session || session.role === 'customer') && <Button small label="Contact vendor" icon="chatbubble-outline" onPress={() => (session ? nav.navigate('Chat', { customerId: session.id, vendorId }) : nav.navigate('Login'))} style={{ flex: 1 }} />}
        <Button small variant="secondary" label="All reviews" onPress={() => nav.navigate('Reviews', { vendorId })} style={{ flex: 1 }} />
      </Row>
      <Section title={`Trips (${trips.length})`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.lg }}>
          {trips.map((c) => <View key={c.trip.id} style={{ width: '48.5%' }}><GridCard data={c} /></View>)}
        </View>
      </Section>
    </Screen>
  );
}

const s = StyleSheet.create({
  dep: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: space.sm, gap: 4, minWidth: 140 },
  selected: { borderColor: colors.primary, backgroundColor: colors.bg },
  pack: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: space.sm },
  connector: { backgroundColor: colors.chip, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  dayDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  cover: { height: 250, borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end' },
  coverShade: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, padding: space.md, paddingTop: 60 },
  datePill: { backgroundColor: '#fff', paddingHorizontal: space.sm, paddingVertical: 7, borderRadius: radius.pill },
  stats: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: space.xs },
  vendorDot: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  mini: { width: 64, height: 64, borderRadius: radius.md },
});
