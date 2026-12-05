import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PhotoPicker } from '../components/pickers';
import { ReviewCard } from '../components/reviews';
import { Badge, Button, Card, ChipRow, EmptyState, Field, Header, Icon, IconButton, IconName, MenuItem, Note, Photo, Row, Screen, Section, Stars, T } from '../components/ui';
import { useUnread } from '../hooks';
import { isCompleted } from '../store/selectors';
import { recipientOf, useStore } from '../store/useStore';
import { confirm, toast } from '../store/useUI';
import { colors, font, radius, space } from '../theme';
import { AppNotification, NotificationType, REVIEW_TAGS, ReviewTag } from '../types';
import { isEmail, isPhone, timeAgo } from '../utils/format';
import { DemoAccounts } from './auth';
import { Bell, SignInGate } from './discover';
import { demoPassword } from '../data/seed';

const REVIEW_FILTERS = ['All Reviews', 'With Photos', ...REVIEW_TAGS] as const;

/** Review feed for a trip or a vendor (FRD 16.3). */
export function ReviewsScreen() {
  const nav = useNavigation<any>();
  const { tripId, vendorId } = useRoute<any>().params;
  const reviews = useStore((s) => s.reviews);
  const trips = useStore((s) => s.trips);
  const session = useStore((s) => s.session);
  const vendor = useStore((s) => s.vendors.find((v) => v.id === vendorId));
  const trip = trips.find((t) => t.id === tripId);
  const [filter, setFilter] = useState<(typeof REVIEW_FILTERS)[number]>('All Reviews');
  const all = useMemo(() => reviews.filter((r) => r.status === 'visible' && (tripId ? r.tripId === tripId : r.vendorId === vendorId)).sort((a, b) => b.date.localeCompare(a.date)), [reviews, tripId, vendorId]);
  const list = filter === 'All Reviews' ? all : filter === 'With Photos' ? all.filter((r) => r.images.length) : all.filter((r) => r.tags.includes(filter as ReviewTag));
  const avg = all.length ? all.reduce((n, r) => n + r.rating, 0) / all.length : 0;
  const thumb = trip?.images[0] ?? trips.find((t) => t.vendorId === vendorId)?.images[0];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <Row style={s.reviewHead} gap={space.xs}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => nav.goBack()} />
        <View style={{ flex: 1 }}>
          <T v="title" numberOfLines={1}>{trip?.title ?? vendor?.business}</T>
          <Row gap={4}>
            <T v="small">{all.length} reviews · {avg.toFixed(2)}</T>
            <Icon name="star" size={12} color={colors.warning} />
          </Row>
        </View>
        <Photo uri={thumb} style={{ width: 52, height: 52, borderRadius: radius.sm }} />
      </Row>
      <View style={{ paddingBottom: space.xs }}><ChipRow options={REVIEW_FILTERS} value={filter} onChange={setFilter} /></View>
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xxl }}
        ListHeaderComponent={
          all.length ? (
            <View style={{ gap: 4, paddingVertical: space.xs }}>
              {[5, 4, 3, 2, 1].map((n) => (
                <Row key={n} gap={space.xs}>
                  <T v="small" muted style={{ width: 12 }}>{n}</T>
                  <View style={s.track}><View style={[s.fill, { width: `${(all.filter((r) => r.rating === n).length / all.length) * 100}%` }]} /></View>
                </Row>
              ))}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => <ReviewCard review={item} tripTitle={vendorId ? trips.find((t) => t.id === item.tripId)?.title : undefined} />}
        ListEmptyComponent={<EmptyState icon="chatbox-ellipses-outline" title="No reviews here" message="Try another filter, or check back after more travellers return." />}
      />
      {tripId && (!session || session.role === 'customer') && (
        <View style={{ paddingHorizontal: space.md, paddingTop: space.xs }}>
          <Button label="Write a review" icon="create-outline" onPress={() => nav.navigate(session ? 'WriteReview' : 'Login', { tripId })} />
        </View>
      )}
    </SafeAreaView>
  );
}

export function WriteReviewScreen() {
  const nav = useNavigation<any>();
  const { tripId } = useRoute<any>().params;
  const state = useStore();
  const trip = state.trips.find((t) => t.id === tripId)!;
  const id = state.session?.id;
  const completed = state.bookings.some((b) => b.customerId === id && b.tripId === tripId && isCompleted(b, state.departures.find((d) => d.id === b.departureId)));
  const done = state.reviews.some((r) => r.customerId === id && r.tripId === tripId);
  const blocked = done ? 'You have already reviewed this trip.' : state.settings.reviewsRequireCompleted && !completed ? 'Reviews open after you complete a booking on this trip.' : '';
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState<ReviewTag[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    if (!rating) e.rating = 'Choose a star rating.';
    if (!title.trim()) e.title = 'Add a short title.';
    if (text.trim().length < 10) e.text = 'Write at least 10 characters.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const r = state.addReview({ tripId, rating, title: title.trim(), text: text.trim(), tags, images });
    if (!r.ok) return toast(r.error, 'error');
    toast('Review published');
    nav.goBack();
  };

  if (blocked) return <Screen title="Write a review"><EmptyState icon="star-outline" title="Not available yet" message={blocked} action="Go back" onAction={() => nav.goBack()} /></Screen>;
  return (
    <Screen title="Write a review" subtitle={trip.title} footer={<Button label="Publish review" onPress={submit} />}>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        <T v="h2">How was your trip?</T>
        <Stars value={rating} size={38} onChange={setRating} />
        {!!errors.rating && <T v="small" color={colors.error}>{errors.rating}</T>}
      </View>
      <Field label="Review title" value={title} onChangeText={setTitle} error={errors.title} />
      <Field label="Your experience" value={text} onChangeText={setText} error={errors.text} multiline />
      <Section title="Topics">
        <ChipRow wrap options={REVIEW_TAGS} value={tags} onChange={(t) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))} />
      </Section>
      <Section title="Photos (optional)"><PhotoPicker value={images} onChange={setImages} max={4} /></Section>
    </Screen>
  );
}

export function ChatScreen() {
  const { customerId, vendorId, bookingId } = useRoute<any>().params;
  const role = useStore((s) => s.session?.role);
  const messages = useStore((s) => s.messages);
  const vendor = useStore((s) => s.vendors.find((v) => v.id === vendorId));
  const customer = useStore((s) => s.customers.find((c) => c.id === customerId));
  const booking = useStore((s) => s.bookings.find((b) => b.id === bookingId));
  const thread = useMemo(() => messages.filter((m) => m.customerId === customerId && m.vendorId === vendorId).reverse(), [messages, customerId, vendorId]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const mine = role === 'vendor' ? 'vendor' : 'customer';

  const send = (body = text) => {
    if (!body.trim()) return;
    useStore.getState().sendMessage(customerId, vendorId, mine, body.trim(), bookingId);
    setText('');
    if (mine === 'customer') {
      setTyping(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setTyping(false);
        useStore.getState().sendMessage(customerId, vendorId, 'vendor', 'Thanks for your message! Our team will confirm the details shortly. (Simulated reply)', bookingId);
      }, 1400);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <Header title={(mine === 'customer' ? vendor?.business : customer?.name) ?? 'Chat'} subtitle={booking ? `Booking ${booking.ref}` : mine === 'customer' ? vendor?.phone : customer?.phone} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          inverted={thread.length > 0}
          data={thread}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: space.md, gap: space.xs }}
          renderItem={({ item }) => (
            <View style={[s.bubble, item.from === mine ? s.me : s.them]}>
              <T color={item.from === mine ? '#fff' : colors.text}>{item.text}</T>
              <T v="small" color={item.from === mine ? 'rgba(255,255,255,0.6)' : colors.textMuted}>{timeAgo(item.at)}</T>
            </View>
          )}
          ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title="Start the conversation" message="Messaging is simulated for this prototype." />}
        />
        {typing && <T v="small" muted style={{ paddingHorizontal: space.md }}>{vendor?.business} is typing…</T>}
        {mine === 'customer' && !thread.length && (
          <View style={{ paddingBottom: space.xs }}><ChipRow options={['Is there a pickup point?', 'Can children join?', 'What should I pack?']} onChange={send} /></View>
        )}
        <Row style={{ paddingHorizontal: space.md, paddingVertical: space.xs }} gap={space.xs}>
          <TextInput accessibilityLabel="Message" value={text} onChangeText={setText} onSubmitEditing={() => send()} placeholder="Write a message" placeholderTextColor="#A3A3A0" style={s.chatInput} />
          <View style={s.send}><IconButton icon="arrow-up" label="Send message" color="#fff" onPress={() => send()} /></View>
        </Row>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function MessagesScreen() {
  const nav = useNavigation<any>();
  const { session, messages, vendors, customers } = useStore();
  const threads = useMemo(() => {
    const seen = new Map<string, (typeof messages)[number]>();
    messages.filter((m) => (session?.role === 'vendor' ? m.vendorId === session.id : m.customerId === session?.id)).forEach((m) => seen.set(`${m.customerId}|${m.vendorId}`, m));
    return [...seen.values()].sort((a, b) => b.at.localeCompare(a.at));
  }, [messages, session]);
  return (
    <Screen title="Messages">
      {threads.length ? threads.map((m) => (
        <Card key={m.id} onPress={() => nav.navigate('Chat', { customerId: m.customerId, vendorId: m.vendorId, bookingId: m.bookingId })}>
          <Row between>
            <T v="title">{session?.role === 'vendor' ? customers.find((c) => c.id === m.customerId)?.name : vendors.find((v) => v.id === m.vendorId)?.business}</T>
            <T v="small" muted>{timeAgo(m.at)}</T>
          </Row>
          <T muted numberOfLines={1}>{m.text}</T>
        </Card>
      )) : <EmptyState icon="chatbubbles-outline" title="No messages" message="Conversations about trips and bookings appear here." />}
    </Screen>
  );
}

const NOTE_ICON: Record<NotificationType, IconName> = { booking: 'ticket-outline', payment: 'card-outline', refund: 'return-down-back-outline', trip: 'map-outline', review: 'star-outline', vendor: 'briefcase-outline', report: 'flag-outline', message: 'chatbubble-outline' };

export function NotificationsScreen() {
  const nav = useNavigation<any>();
  const session = useStore((s) => s.session);
  const all = useStore((s) => s.notifications);
  const rid = recipientOf(session);
  const list = useMemo(() => all.filter((n) => n.recipientId === rid).sort((a, b) => b.at.localeCompare(a.at)), [all, rid]);
  const unread = useUnread();
  const open = (n: AppNotification) => {
    useStore.getState().markRead(n.id);
    if (n.bookingId) return nav.navigate('BookingDetails', { bookingId: n.bookingId });
    if (n.type === 'message') return nav.navigate('Messages');
    if (n.tripId) return session?.role === 'admin' && n.type === 'report' ? nav.navigate('AdminReports') : nav.navigate(n.type === 'review' ? 'Reviews' : 'TripDetails', { tripId: n.tripId });
    if (session?.role === 'admin') nav.navigate(n.type === 'report' ? 'AdminReports' : 'Main', n.type === 'vendor' ? { screen: 'Vendors' } : undefined);
  };
  return (
    <Screen title="Notifications" scroll={false} right={unread ? <Button small variant="secondary" label="Mark all read" onPress={() => useStore.getState().markAllRead(rid)} /> : undefined}>
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: space.md, gap: space.xs }}
        renderItem={({ item }) => (
          <Card onPress={() => open(item)} style={!item.read && { backgroundColor: colors.bgAlt }}>
            <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
              <Icon name={NOTE_ICON[item.type]} size={20} color={colors.text} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="title">{item.title}</T>
                <T muted>{item.message}</T>
                <T v="small" muted>{timeAgo(item.at)}</T>
              </View>
              {!item.read && <View accessibilityLabel="Unread" style={s.unread} />}
            </Row>
          </Card>
        )}
        ListEmptyComponent={<EmptyState icon="notifications-off-outline" title="You're all caught up" message="New activity will show up here." />}
      />
    </Screen>
  );
}

export const signOut = () => confirm({ title: 'Sign out?', confirmLabel: 'Sign out', onConfirm: () => { useStore.getState().logout(); toast('Signed out'); } });

export function DemoSwitcher() {
  const nav = useNavigation<any>();
  return (
    <Section title="Switch demo account">
      <DemoAccounts onDone={(email) => {
        const r = useStore.getState().login(email, demoPassword(email));
        if (!r.ok) return toast(r.error, 'error');
        toast('Switched account');
        nav.reset({ index: 0, routes: [{ name: 'Main' }] });
      }} />
    </Section>
  );
}

export function ProfileScreen() {
  const nav = useNavigation<any>();
  const user = useStore((s) => (s.session?.role === 'customer' ? s.customers.find((c) => c.id === s.session!.id) : undefined));
  const bookings = useStore((s) => s.bookings);
  const favourites = useStore((s) => s.favourites);
  const unread = useUnread();
  if (!user) return <SignInGate title="Profile" message="Sign in to manage your account, bookings and payments." />;
  return (
    <Screen tab title="Profile" right={<Bell />}>
      <Card>
        <Row gap={space.sm}>
          <View style={s.avatar}><T v="h1" color="#fff">{user.name[0]}</T></View>
          <View style={{ flex: 1 }}>
            <T v="h2">{user.name}</T>
            <T v="small" muted>{user.email}</T>
            <T v="small" muted>{user.phone || 'Add a phone number'}</T>
          </View>
          {user.provider !== 'password' && <Badge status="active" label={user.provider === 'google' ? 'Google' : 'Apple'} />}
        </Row>
        <Button small variant="secondary" label="Edit profile" icon="create-outline" onPress={() => nav.navigate('EditProfile')} />
      </Card>
      <View>
        <MenuItem icon="ticket-outline" label="My bookings" value={bookings.filter((b) => b.customerId === user.id).length} onPress={() => nav.navigate('Bookings')} />
        <MenuItem icon="heart-outline" label="Favourites" value={favourites.filter((f) => f.customerId === user.id).length} onPress={() => nav.navigate('Favourites')} />
        <MenuItem icon="receipt-outline" label="Payments & receipts" onPress={() => nav.navigate('Payments')} />
        <MenuItem icon="return-down-back-outline" label="Refund requests" onPress={() => nav.navigate('Payments', { tab: 'Refunds' })} />
        <MenuItem icon="chatbubbles-outline" label="Messages" onPress={() => nav.navigate('Messages')} />
        <MenuItem icon="notifications-outline" label="Notifications" value={unread} onPress={() => nav.navigate('Notifications')} />
        <MenuItem icon="log-out-outline" label="Sign out" danger onPress={signOut} />
      </View>
      <DemoSwitcher />
    </Screen>
  );
}

export function EditProfileScreen() {
  const nav = useNavigation<any>();
  const user = useStore((s) => s.customers.find((c) => c.id === s.session?.id));
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', city: user?.city ?? '', country: user?.country ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!user) return <Screen title="Edit profile"><EmptyState icon="person-outline" title="Signed out" message="Sign in to edit your profile." /></Screen>;
  const bind = (k: keyof typeof form) => ({ value: form[k], onChangeText: (v: string) => setForm((f) => ({ ...f, [k]: v })), error: errors[k] });
  const save = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Full name is required.';
    if (!isEmail(form.email)) e.email = 'Enter a valid email address.';
    if (!isPhone(form.phone)) e.phone = 'Enter a valid phone number.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const r = useStore.getState().updateCustomer(user.id, form);
    if (!r.ok) return setErrors({ email: r.error });
    toast('Profile updated');
    nav.goBack();
  };
  return (
    <Screen title="Edit profile" footer={<Button label="Save changes" onPress={save} />}>
      <Field label="Full name" {...bind('name')} />
      <Field label="Email address" autoCapitalize="none" keyboardType="email-address" {...bind('email')} />
      <Field label="Phone number" keyboardType="phone-pad" {...bind('phone')} />
      <Field label="City" {...bind('city')} />
      <Field label="Country" {...bind('country')} />
    </Screen>
  );
}

const SUBJECTS = ['Pickup or timing', 'Accommodation', 'Payment or refund', 'Vendor conduct', 'Other'] as const;

export function ComplaintScreen() {
  const nav = useNavigation<any>();
  const { bookingId } = useRoute<any>().params;
  const booking = useStore((s) => s.bookings.find((b) => b.id === bookingId));
  const complaints = useStore((s) => s.complaints);
  const [subject, setSubject] = useState<(typeof SUBJECTS)[number]>('Other');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  if (!booking) return <Screen title="Report a problem"><EmptyState icon="alert-circle-outline" title="Booking not found" message="" /></Screen>;
  const previous = complaints.filter((c) => c.bookingId === bookingId);
  return (
    <Screen title="Report a problem" subtitle={booking.ref} footer={<Button label="Send complaint" onPress={() => {
      if (text.trim().length < 10) return setError('Describe the problem in at least 10 characters.');
      useStore.getState().fileComplaint({ vendorId: booking.vendorId, bookingId, subject, text: text.trim() });
      toast('Complaint sent to the marketplace team');
      nav.goBack();
    }} />}>
      <ChipRow wrap options={SUBJECTS} value={subject} onChange={setSubject} />
      <Field label="What happened?" multiline value={text} onChangeText={setText} error={error} />
      {previous.map((c) => (
        <Card key={c.id}>
          <Row between><T v="title">{c.subject}</T><Badge status={c.status} /></Row>
          <T muted>{c.text}</T>
          {!!c.resolution && <Note icon="checkmark-circle-outline" tone={colors.success}>{c.resolution}</Note>}
        </Card>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  reviewHead: { margin: space.md, marginTop: space.xs, marginBottom: space.sm, padding: space.xs, backgroundColor: colors.bgAlt, borderRadius: radius.lg },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.chip, overflow: 'hidden' },
  fill: { height: 5, backgroundColor: colors.warning },
  bubble: { maxWidth: '82%', padding: space.sm, borderRadius: radius.md, gap: 2 },
  me: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  them: { alignSelf: 'flex-start', backgroundColor: colors.chip },
  chatInput: { flex: 1, minWidth: 0, height: 46, borderRadius: radius.pill, backgroundColor: colors.bgAlt, paddingHorizontal: space.md, fontFamily: font.regular, color: colors.text },
  send: { backgroundColor: colors.primary, borderRadius: radius.pill },
  unread: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.coral, marginTop: 6 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
