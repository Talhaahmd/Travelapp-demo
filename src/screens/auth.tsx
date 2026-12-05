import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Card, Field, Icon, IconName, Info, Note, Photo, Row, Screen, Sheet, T } from '../components/ui';
import { demoPassword } from '../data/seed';
import { heroPhoto, photos } from '../data/images';
import { AUTH_ROUTES, leaveAuth } from '../navigation/auth';
import { uid, useStore } from '../store/useStore';
import { toast } from '../store/useUI';
import { colors, radius, space } from '../theme';
import { AuthProvider, VendorDocument } from '../types';
import { formatDate, isEmail, isPhone } from '../utils/format';

/** Simulated latency so buttons show a loading state. */
const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms));

const SOCIAL_ACCOUNTS = {
  google: [
    { name: 'Demo Traveller', email: 'demo@trip.com' },
    { name: 'Alex Morgan', email: 'alex.morgan@gmail.test' },
  ],
  apple: [
    { name: 'Jordan Lee', email: 'jordan.lee@icloud.test' },
    { name: 'Private Relay User', email: 'x7k2p9@privaterelay.test' },
  ],
};

/** Dummy Google / Apple sign-in: an account chooser backed by local state only. */
export function SocialButtons() {
  const nav = useNavigation<any>();
  const [provider, setProvider] = useState<Exclude<AuthProvider, 'password'> | null>(null);
  const [busy, setBusy] = useState('');
  const name = provider === 'apple' ? 'Apple' : 'Google';

  const choose = async (account: { name: string; email: string }) => {
    setBusy(account.email);
    await wait(800);
    setBusy('');
    const result = useStore.getState().socialLogin(provider!, account);
    setProvider(null);
    if (!result.ok) return toast(result.error, 'error');
    toast(`Signed in with ${name}`);
    if (nav.getState()?.routes.some((r: any) => AUTH_ROUTES.includes(r.name))) leaveAuth(nav, result.session);
  };

  return (
    <View style={{ gap: space.xs }}>
      <Button label="Continue with Apple" icon="logo-apple" onPress={() => setProvider('apple')} />
      <Button label="Continue with Google" icon="logo-google" variant="secondary" onPress={() => setProvider('google')} />
      <Sheet visible={!!provider} onClose={() => setProvider(null)} title={`Sign in with ${name}`}>
        <T muted>Choose an account to continue to TripKaro.</T>
        {provider &&
          SOCIAL_ACCOUNTS[provider].map((a) => (
            <Card key={a.email} onPress={busy ? undefined : () => choose(a)}>
              <Row gap={space.sm}>
                <View style={s.avatar}><T v="title" color="#fff">{a.name[0]}</T></View>
                <View style={{ flex: 1 }}>
                  <T v="title">{a.name}</T>
                  <T v="small" muted>{a.email}</T>
                </View>
                <Icon name={busy === a.email ? 'hourglass-outline' : 'chevron-forward'} size={18} color={colors.textMuted} />
              </Row>
            </Card>
          ))}
        <Note>Demo sign-in. Nothing is sent to {name}; the account is simulated on this device.</Note>
      </Sheet>
    </View>
  );
}

const Divider = ({ label }: { label: string }) => (
  <Row gap={space.sm}>
    <View style={s.line} />
    <T v="small" muted>{label}</T>
    <View style={s.line} />
  </Row>
);

export function WelcomeScreen() {
  const nav = useNavigation<any>();
  return (
    <View style={{ flex: 1, backgroundColor: '#1B2530' }}>
      <StatusBar style="light" />
      <Photo uri={heroPhoto} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.85)']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', padding: space.md }}>
        <Row gap={space.xs}>
          <View style={s.logo}><Icon name="paper-plane" size={16} color={colors.coral} /></View>
          <T v="h2" color="#fff">TripKaro</T>
        </Row>
        <View style={{ gap: space.md, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <T v="hero" color="#fff" style={{ fontSize: 34, lineHeight: 40 }}>The north is calling.</T>
          <T color="rgba(255,255,255,0.85)">Organised trips to Gilgit and Kashmir from verified Pakistani tour operators.</T>
          <View style={s.panel}>
            <SocialButtons />
            <Row gap={space.xs}>
              <Button label="Sign in" variant="secondary" icon="mail-outline" onPress={() => nav.navigate('Login')} style={{ flex: 1 }} />
              <Button label="Sign up" variant="secondary" onPress={() => nav.navigate('Register')} style={{ flex: 1 }} />
            </Row>
            <Pressable accessibilityRole="button" onPress={useStore.getState().finishWelcome} style={{ paddingVertical: space.xs }}>
              <T v="title" center>Explore trips without an account →</T>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const DEMOS: { label: string; email: string; icon: IconName; note: string }[] = [
  { label: 'Customer', email: 'demo@trip.com', icon: 'person-outline', note: 'Bookings, favourites, payments' },
  { label: 'Vendor', email: 'vendor@demo.test', icon: 'briefcase-outline', note: 'Karakoram Trails dashboard' },
  { label: 'Administrator', email: 'admin@demo.test', icon: 'shield-checkmark-outline', note: 'Approvals, refunds, commission' },
  { label: 'Pending vendor', email: 'pending@demo.test', icon: 'time-outline', note: 'Application awaiting review' },
  { label: 'Rejected vendor', email: 'rejected@demo.test', icon: 'close-circle-outline', note: 'Rejection reason and re-apply' },
];

export function DemoAccounts({ onDone }: { onDone: (email: string) => void }) {
  return (
    <View style={{ gap: space.xs }}>
      {DEMOS.map((d) => (
        <Card key={d.email} onPress={() => onDone(d.email)} style={{ padding: space.sm }}>
          <Row gap={space.sm}>
            <View style={s.demoIcon}><Icon name={d.icon} size={17} color={colors.text} /></View>
            <View style={{ flex: 1 }}>
              <T v="title">{d.label}</T>
              <T v="small" muted>{d.note}</T>
            </View>
            <Icon name="arrow-forward" size={16} color={colors.textMuted} />
          </Row>
        </Card>
      ))}
    </View>
  );
}

export function LoginScreen() {
  const nav = useNavigation<any>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const signIn = async (mail = email, pass = password) => {
    const e: Record<string, string> = {};
    if (!mail.trim()) e.email = 'Email is required.';
    else if (!isEmail(mail)) e.email = 'Enter a valid email address.';
    if (!pass) e.password = 'Password is required.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    await wait();
    setLoading(false);
    const result = useStore.getState().login(mail, pass);
    if (!result.ok) return setErrors({ form: result.error });
    toast('Welcome back');
    leaveAuth(nav, result.session);
  };

  return (
    <Screen title="">
      <View style={{ gap: 6 }}>
        <T v="hero">Welcome back</T>
        <T muted>Sign in as a traveller, vendor or administrator.</T>
      </View>
      {!!errors.form && <Note icon="alert-circle" tone={colors.error}>{errors.form}</Note>}
      <Field label="Email address" icon="mail-outline" value={email} onChangeText={setEmail} error={errors.email} placeholder="you@example.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Field label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} error={errors.password} placeholder="Your password" secureTextEntry autoCapitalize="none" onSubmitEditing={() => signIn()} />
      <Pressable accessibilityRole="button" onPress={() => nav.navigate('ForgotPassword')} style={{ alignSelf: 'flex-end' }}>
        <T v="label">Forgot password?</T>
      </Pressable>
      <Button label="Sign in" loading={loading} onPress={() => signIn()} />
      <Divider label="or" />
      <SocialButtons />
      <Row style={{ justifyContent: 'center' }} gap={4}>
        <T muted>New to TripKaro?</T>
        <Pressable accessibilityRole="button" onPress={() => nav.navigate('Register')}><T v="title">Create an account</T></Pressable>
      </Row>
      <Button label="Apply as a vendor" variant="secondary" icon="briefcase-outline" onPress={() => nav.navigate('VendorRegister')} />
      <Divider label="one-tap demo accounts" />
      <DemoAccounts onDone={(m) => signIn(m, demoPassword(m))} />
    </Screen>
  );
}

function useForm<K extends string>(initial: Record<K, string>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<K | 'form' | 'docs', string>>>({});
  const bind = (k: K) => ({ value: values[k], onChangeText: (v: string) => setValues((s) => ({ ...s, [k]: v })), error: errors[k] });
  return { values, errors, setErrors, bind };
}

const commonErrors = (v: { email: string; phone: string; password: string; confirm: string }) => {
  const e: Record<string, string> = {};
  if (!isEmail(v.email)) e.email = v.email ? 'Enter a valid email address.' : 'Email is required.';
  if (!isPhone(v.phone)) e.phone = v.phone ? 'Enter a valid phone number.' : 'Phone number is required.';
  if (v.password.length < 8) e.password = 'Use at least 8 characters.';
  if (v.confirm !== v.password || !v.confirm) e.confirm = 'Passwords do not match.';
  return e;
};

export function RegisterScreen() {
  const nav = useNavigation<any>();
  const f = useForm({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    const e = commonErrors(f.values);
    if (!f.values.name.trim()) e.name = 'Full name is required.';
    f.setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    await wait();
    setLoading(false);
    const { confirm: _, ...data } = f.values;
    const result = useStore.getState().register(data);
    if (!result.ok) return f.setErrors({ form: result.error });
    toast('Account created');
    leaveAuth(nav, useStore.getState().session);
  };
  return (
    <Screen title="">
      <View style={{ gap: 6 }}>
        <T v="hero">Create your account</T>
        <T muted>Book trips, save favourites and track every booking.</T>
      </View>
      {!!f.errors.form && <Note icon="alert-circle" tone={colors.error}>{f.errors.form}</Note>}
      <Field label="Full name" icon="person-outline" placeholder="Ayesha Khan" autoComplete="name" {...f.bind('name')} />
      <Field label="Email address" icon="mail-outline" placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" {...f.bind('email')} />
      <Field label="Phone number" icon="call-outline" placeholder="+92 300 1234567" keyboardType="phone-pad" {...f.bind('phone')} />
      <Field label="Password" icon="lock-closed-outline" placeholder="At least 8 characters" secureTextEntry autoCapitalize="none" {...f.bind('password')} />
      <Field label="Confirm password" icon="lock-closed-outline" placeholder="Repeat password" secureTextEntry autoCapitalize="none" {...f.bind('confirm')} />
      <Button label="Create account" loading={loading} onPress={submit} />
      <Divider label="or" />
      <SocialButtons />
      <Row style={{ justifyContent: 'center' }} gap={4}>
        <T muted>Already registered?</T>
        <Pressable accessibilityRole="button" onPress={() => nav.navigate('Login')}><T v="title">Sign in</T></Pressable>
      </Row>
    </Screen>
  );
}

export function ForgotPasswordScreen() {
  const nav = useNavigation<any>();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <Screen title="Reset password">
      {sent ? (
        <>
          <Note icon="mail-open-outline" tone={colors.success}>If an account exists for {email}, reset instructions have been sent. This is simulated; no email is delivered.</Note>
          <Button label="Back to sign in" onPress={() => nav.goBack()} />
        </>
      ) : (
        <>
          <T muted>Enter your email and we will send reset instructions.</T>
          <Field label="Email address" icon="mail-outline" value={email} onChangeText={setEmail} error={error} autoCapitalize="none" keyboardType="email-address" />
          <Button label="Send reset link" onPress={() => (isEmail(email) ? setSent(true) : setError('Enter a valid email address.'))} />
        </>
      )}
    </Screen>
  );
}

const DOC_TYPES = [
  { type: 'Business registration', required: true },
  { type: 'Owner CNIC', required: true },
  { type: 'Tourism licence', required: false },
];

export function VendorRegisterScreen() {
  const nav = useNavigation<any>();
  const resubmitId: string | undefined = useRoute<any>().params?.resubmitId;
  const existing = useStore((s) => s.vendors.find((v) => v.id === resubmitId));
  const f = useForm({
    business: existing?.business ?? '', owner: existing?.owner ?? '', email: existing?.email ?? '', phone: existing?.phone ?? '',
    address: existing?.address ?? '', description: existing?.description ?? '', password: existing?.password ?? '', confirm: existing?.password ?? '',
  });
  const [docs, setDocs] = useState<VendorDocument[]>(existing?.documents ?? []);
  const [loading, setLoading] = useState(false);

  const toggleDoc = (type: string) =>
    setDocs((d) =>
      d.some((x) => x.type === type)
        ? d.filter((x) => x.type !== type)
        : [...d, { id: uid('d'), type, fileName: `${type.toLowerCase().replace(/\s+/g, '_')}.pdf`, uploadedAt: new Date().toISOString() }],
    );

  const submit = async () => {
    const v = f.values;
    const e = commonErrors(v);
    const need: [keyof typeof v, string][] = [['business', 'Business name'], ['owner', 'Owner name'], ['address', 'Business address'], ['description', 'Business description']];
    need.forEach(([k, label]) => { if (!v[k].trim()) e[k] = `${label} is required.`; });
    if (DOC_TYPES.some((t) => t.required && !docs.some((d) => d.type === t.type))) e.docs = 'Attach the required verification documents.';
    f.setErrors(e);
    if (Object.keys(e).length) return toast('Please fix the highlighted fields', 'error');
    setLoading(true);
    await wait(800);
    setLoading(false);
    const { confirm: _, ...data } = v;
    if (existing) {
      useStore.getState().resubmitVendor(existing.id, { ...data, documents: docs });
      toast('Application resubmitted');
      return nav.goBack();
    }
    const result = useStore.getState().registerVendor({ ...data, documents: docs });
    if (!result.ok) {
      f.setErrors({ form: result.error });
      return toast(result.error, 'error');
    }
    toast('Application submitted');
    leaveAuth(nav, useStore.getState().session);
  };

  return (
    <Screen title={existing ? 'Update application' : 'Become a vendor'} footer={<Button label="Submit application" loading={loading} onPress={submit} />}>
      <T muted>Tell us about your agency. An administrator reviews every application before you can publish trips.</T>
      {!!f.errors.form && <Note icon="alert-circle" tone={colors.error}>{f.errors.form}</Note>}
      <Field label="Agency / business name" {...f.bind('business')} />
      <Field label="Owner or representative name" {...f.bind('owner')} />
      <Field label="Email address" autoCapitalize="none" keyboardType="email-address" editable={!existing} {...f.bind('email')} />
      <Field label="Phone number" keyboardType="phone-pad" placeholder="+92 300 1234567" {...f.bind('phone')} />
      <Field label="Business address" {...f.bind('address')} />
      <Field label="Business description" multiline {...f.bind('description')} />
      <Field label="Password" secureTextEntry autoCapitalize="none" {...f.bind('password')} />
      <Field label="Confirm password" secureTextEntry autoCapitalize="none" {...f.bind('confirm')} />
      <View style={{ gap: space.xs }}>
        <T v="h2">Verification documents</T>
        <T v="small" muted>Uploads are simulated. Tap to attach a sample file.</T>
        {DOC_TYPES.map((t) => {
          const file = docs.find((d) => d.type === t.type);
          return (
            <Card key={t.type} onPress={() => toggleDoc(t.type)} style={{ padding: space.sm }}>
              <Row gap={space.sm}>
                <Icon name={file ? 'document-attach' : 'cloud-upload-outline'} size={20} color={file ? colors.success : colors.text} />
                <View style={{ flex: 1 }}>
                  <T v="title">{t.type}{t.required ? ' *' : ' (optional)'}</T>
                  <T v="small" muted>{file ? `${file.fileName} · tap to remove` : 'Tap to attach'}</T>
                </View>
                {file && <Icon name="checkmark-circle" size={20} color={colors.success} />}
              </Row>
            </Card>
          );
        })}
        {!!f.errors.docs && <T v="small" color={colors.error}>{f.errors.docs}</T>}
      </View>
    </Screen>
  );
}

/** Shown to vendors who are not approved: pending, rejected or suspended. */
export function VendorStatusScreen() {
  const nav = useNavigation<any>();
  const v = useStore((s) => s.vendors.find((x) => x.id === s.session?.id));
  if (!v) return null;
  const copy = {
    pending: ['time-outline', 'Application under review', 'An administrator is checking your details. You will get access to the vendor dashboard once approved.'],
    rejected: ['close-circle-outline', 'Application rejected', 'Review the reason below, update your details and submit again.'],
    suspended: ['pause-circle-outline', 'Account suspended', 'Your listings are hidden from travellers. Contact the marketplace team.'],
    approved: ['checkmark-circle-outline', 'Approved', ''],
  } as const;
  const [icon, title, message] = copy[v.status];
  return (
    <Screen title="Vendor application" back={false}>
      <Photo uri={photos.karakoram} style={{ height: 160, borderRadius: radius.lg }} />
      <View style={{ alignItems: 'center', gap: space.xs }}>
        <Icon name={icon} size={40} color={colors.coral} />
        <T v="h1" center>{title}</T>
        <Badge status={v.status} />
        <T muted center>{message}</T>
      </View>
      {!!v.statusReason && <Note icon="alert-circle" tone={colors.error}>{v.statusReason}</Note>}
      <Card>
        <Info label="Business" value={v.business} />
        <Info label="Owner" value={v.owner} />
        <Info label="Applied" value={formatDate(v.appliedAt, true)} />
        <Info label="Documents" value={`${v.documents.length} attached`} />
      </Card>
      {v.status === 'rejected' && <Button label="Update and resubmit" onPress={() => nav.navigate('VendorRegister', { resubmitId: v.id })} />}
      <Button label="Sign out" variant="secondary" icon="log-out-outline" onPress={useStore.getState().logout} />
    </Screen>
  );
}

const s = StyleSheet.create({
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  logo: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  panel: { backgroundColor: colors.bg, borderRadius: radius.xl, padding: space.md, gap: space.xs },
  demoIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.bgAlt, alignItems: 'center', justifyContent: 'center' },
});
