export type Role = 'customer' | 'vendor' | 'admin';
export type Session = { role: Role; id: string } | null;

export type AuthProvider = 'password' | 'google' | 'apple';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  city: string;
  country: string;
  status: 'active' | 'suspended';
  provider: AuthProvider;
  joinedAt: string;
}

export type VendorStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface VendorDocument {
  id: string;
  type: string;
  fileName: string;
  uploadedAt: string;
}

export interface Vendor {
  id: string;
  business: string;
  owner: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  description: string;
  documents: VendorDocument[];
  status: VendorStatus;
  statusReason?: string;
  appliedAt: string;
  /** Vendor specific commission, used when settings.commissionMode === 'vendor' */
  commissionRate?: number;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  password: string;
  role: string;
}

export const CATEGORIES = [
  'One-day trips',
  'Weekend trips',
  'Multi-day tours',
  'Sightseeing trips',
  'Adventure trips',
  'Hiking & trekking',
  'Camping',
  'Private/group tours',
  'International tours',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const DEPARTURE_CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Peshawar', 'Gilgit', 'Muzaffarabad'];

export const DESTINATIONS = [
  'Hunza Valley',
  'Skardu',
  'Fairy Meadows',
  'Naltar Valley',
  'Neelum Valley',
  'Arang Kel',
  'Khunjerab Pass',
  'Deosai Plains',
  'Phander Valley',
  'Ratti Gali Lake',
];

export interface Transport {
  mode: string;
  from: string;
  to: string;
  duration: string;
}

export interface ItineraryDay {
  title: string;
  activities: string[];
  transport?: Transport;
}

export type TripStatus = 'published' | 'cancelled' | 'removed';

export interface Trip {
  id: string;
  vendorId: string;
  title: string;
  destination: string;
  region: string;
  category: Category;
  extraCategories: Category[];
  description: string;
  departureCity: string;
  days: number;
  nights: number;
  images: string[];
  highlights: string[];
  weather: string;
  season: string;
  itinerary: ItineraryDay[];
  accommodation: string;
  transportation: string;
  included: string[];
  excluded: string[];
  cancellationPolicy: string;
  importantInfo: string;
  status: TripStatus;
  statusReason?: string;
  createdAt: string;
  popularity: number;
  featured: boolean;
}

export interface Departure {
  id: string;
  tripId: string;
  date: string;
  returnDate: string;
  capacity: number;
  /** Seats already confirmed outside the app's booking records */
  offlineBooked: number;
  status: 'open' | 'cancelled';
}

export interface TripPackage {
  id: string;
  tripId: string;
  name: string;
  price: number;
  description: string;
  active: boolean;
}

export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'awaiting_payment'
  | 'confirmed'
  | 'cancelled'
  | 'refund_requested'
  | 'refunded';

export interface BookingEvent {
  status: BookingStatus;
  at: string;
  note?: string;
}

export interface Booking {
  id: string;
  ref: string;
  customerId: string;
  vendorId: string;
  tripId: string;
  departureId: string;
  item: { packageId: string; packageName: string; seats: number; unitPrice: number };
  total: number;
  status: BookingStatus;
  createdAt: string;
  contactName: string;
  contactPhone: string;
  notes?: string;
  cancelledBy?: 'customer' | 'vendor' | 'admin';
  history: BookingEvent[];
}

export interface Payment {
  id: string;
  bookingId: string;
  customerId: string;
  vendorId: string;
  amount: number;
  method: string;
  status: 'success' | 'failed';
  at: string;
  receiptNo: string;
}

export type PayoutStatus = 'pending' | 'processing' | 'paid';

export interface Commission {
  id: string;
  bookingId: string;
  vendorId: string;
  rate: number;
  bookingAmount: number;
  amount: number;
  vendorEarnings: number;
  payoutStatus: PayoutStatus;
  at: string;
}

export type RefundStatus = 'pending' | 'approved' | 'rejected' | 'processing' | 'refunded';

export interface Refund {
  id: string;
  bookingId: string;
  customerId: string;
  vendorId: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  requestedAt: string;
  adminNote?: string;
  history: { status: RefundStatus; at: string }[];
}

export const REVIEW_TAGS = [
  'Transportation',
  'Accommodation',
  'Tour Experience',
  'Value for Money',
  'Good Location',
  'Poor Service',
] as const;
export type ReviewTag = (typeof REVIEW_TAGS)[number];

export interface Review {
  id: string;
  customerId: string;
  customerName: string;
  location: string;
  tripId: string;
  vendorId: string;
  bookingId?: string;
  rating: number;
  title: string;
  text: string;
  images: string[];
  tags: ReviewTag[];
  date: string;
  verified: boolean;
  status: 'visible' | 'hidden';
}

export type NotificationType = 'booking' | 'payment' | 'refund' | 'trip' | 'review' | 'vendor' | 'report' | 'message';

export interface AppNotification {
  id: string;
  /** customer id, vendor id, or 'admin' */
  recipientId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  at: string;
  bookingId?: string;
  tripId?: string;
}

export interface Favourite {
  customerId: string;
  tripId: string;
}

export interface Message {
  id: string;
  customerId: string;
  vendorId: string;
  bookingId?: string;
  from: 'customer' | 'vendor';
  text: string;
  at: string;
}

export interface ListingReport {
  id: string;
  tripId: string;
  customerId: string;
  reason: string;
  status: 'open' | 'dismissed' | 'removed';
  at: string;
}

export interface Complaint {
  id: string;
  customerId: string;
  vendorId: string;
  bookingId?: string;
  subject: string;
  text: string;
  status: 'open' | 'in_review' | 'resolved';
  resolution?: string;
  at: string;
}

/** Decisions pending finalisation in FRD section 23 — kept configurable. */
export interface Settings {
  commissionRate: number; // D-04
  commissionMode: 'global' | 'vendor'; // D-05
  vendorResponseHours: number; // D-01
  holdSeatsOn: 'approval' | 'payment'; // D-02
  paymentDeadlineHours: number; // D-03
  payoutDays: number; // D-06
  fullRefundDays: number; // D-07
  partialRefundDays: number; // D-07
  partialRefundPercent: number; // D-07
  reviewsRequireCompleted: boolean; // D-08
  allowEditingBookedTrips: boolean; // D-09
}
