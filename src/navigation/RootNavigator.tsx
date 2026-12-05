import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Platform } from 'react-native';
import { Icon, IconName } from '../components/ui';
import * as admin from '../screens/admin';
import { ForgotPasswordScreen, LoginScreen, RegisterScreen, VendorRegisterScreen, VendorStatusScreen, WelcomeScreen } from '../screens/auth';
import { BookingDetailsScreen, BookingsScreen, CheckoutScreen, PaymentsScreen, ReceiptScreen } from '../screens/bookings';
import { ExploreScreen, FavouritesScreen, HomeScreen } from '../screens/discover';
import { ChatScreen, ComplaintScreen, EditProfileScreen, MessagesScreen, NotificationsScreen, ProfileScreen, ReviewsScreen, WriteReviewScreen } from '../screens/shared';
import { BookTripScreen, TripDetailsScreen, VendorPublicScreen } from '../screens/trip';
import * as vendor from '../screens/vendor';
import { useStore } from '../store/useStore';
import { colors, font } from '../theme';

type TabDef = [name: string, icon: string, component: React.ComponentType];

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function Tabs({ tabs }: { tabs: TabDef[] }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 10 },
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, ...(Platform.OS === 'web' && { height: 62, paddingBottom: 6 }) },
        tabBarIcon: ({ focused, color }) => {
          const icon = tabs.find((t) => t[0] === route.name)![1];
          return <Icon name={(focused ? icon : `${icon}-outline`) as IconName} size={21} color={color} />;
        },
      })}>
      {tabs.map(([name, , component]) => <Tab.Screen key={name} name={name} component={component} />)}
    </Tab.Navigator>
  );
}

const customerTabs: TabDef[] = [['Home', 'home', HomeScreen], ['Explore', 'compass', ExploreScreen], ['Favourites', 'heart', FavouritesScreen], ['Bookings', 'ticket', BookingsScreen], ['Profile', 'person', ProfileScreen]];
const vendorTabs: TabDef[] = [['Dashboard', 'grid', vendor.VendorDashboardScreen], ['My Trips', 'map', vendor.MyTripsScreen], ['Bookings', 'ticket', vendor.VendorBookingsScreen], ['Earnings', 'wallet', vendor.EarningsScreen], ['Profile', 'person', vendor.VendorAccountScreen]];
const adminTabs: TabDef[] = [['Dashboard', 'grid', admin.AdminDashboardScreen], ['Vendors', 'business', admin.AdminVendorsScreen], ['Trips', 'map', admin.AdminTripsScreen], ['Bookings', 'ticket', admin.AdminBookingsScreen], ['More', 'menu', admin.AdminMoreScreen]];

/** Role-based home (FRD 20.4). Demo-level access control only. */
function Main() {
  const session = useStore((s) => s.session);
  const welcomed = useStore((s) => s.welcomed);
  const vendorStatus = useStore((s) => (s.session?.role === 'vendor' ? s.vendors.find((v) => v.id === s.session!.id)?.status : undefined));
  if (!session && !welcomed) return <WelcomeScreen />;
  if (session?.role === 'admin') return <Tabs key="admin" tabs={adminTabs} />;
  if (session?.role === 'vendor') return vendorStatus === 'approved' ? <Tabs key="vendor" tabs={vendorTabs} /> : <VendorStatusScreen />;
  return <Tabs key="customer" tabs={customerTabs} />;
}

export function RootNavigator() {
  const role = useStore((s) => s.session?.role);
  const approved = useStore((s) => s.session?.role === 'vendor' && s.vendors.find((v) => v.id === s.session!.id)?.status === 'approved');
  const signedIn = !!role;
  const isCustomer = !role || role === 'customer';
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="Main" component={Main} options={{ title: 'TripKaro' }} />
      <Stack.Group screenOptions={{ animation: 'slide_from_bottom' }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="VendorRegister" component={VendorRegisterScreen} />
      </Stack.Group>
      <Stack.Screen name="TripDetails" component={TripDetailsScreen} />
      <Stack.Screen name="Reviews" component={ReviewsScreen} />
      <Stack.Screen name="VendorPublic" component={VendorPublicScreen} />
      {isCustomer && <Stack.Screen name="BookTrip" component={BookTripScreen} />}
      {signedIn && (
        <>
          <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
          <Stack.Screen name="Receipt" component={ReceiptScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Messages" component={MessagesScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
        </>
      )}
      {role === 'customer' && (
        <>
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen name="Payments" component={PaymentsScreen} />
          <Stack.Screen name="WriteReview" component={WriteReviewScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="Complaint" component={ComplaintScreen} />
        </>
      )}
      {approved && (
        <>
          <Stack.Screen name="TripForm" component={vendor.TripFormScreen} />
          <Stack.Screen name="Departures" component={vendor.DeparturesScreen} />
          <Stack.Screen name="Packages" component={vendor.PackagesScreen} />
          <Stack.Screen name="VendorReviews" component={vendor.VendorReviewsScreen} />
          <Stack.Screen name="EditBusiness" component={vendor.EditBusinessScreen} />
        </>
      )}
      {role === 'admin' && (
        <>
          <Stack.Screen name="AdminVendor" component={admin.AdminVendorScreen} />
          <Stack.Screen name="AdminCustomers" component={admin.AdminCustomersScreen} />
          <Stack.Screen name="AdminCustomer" component={admin.AdminCustomerScreen} />
          <Stack.Screen name="AdminTransactions" component={admin.AdminTransactionsScreen} />
          <Stack.Screen name="AdminRefunds" component={admin.AdminRefundsScreen} />
          <Stack.Screen name="AdminSettings" component={admin.AdminSettingsScreen} />
          <Stack.Screen name="AdminReviews" component={admin.AdminReviewsScreen} />
          <Stack.Screen name="AdminReports" component={admin.AdminReportsScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
