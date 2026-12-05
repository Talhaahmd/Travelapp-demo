import {
  Admin, AppNotification, Booking, BookingStatus, Commission, Complaint, Customer, Departure, Favourite,
  ListingReport, Message, Payment, Refund, RefundStatus, Review, Settings, Trip, TripPackage, Vendor,
} from '../types';
import { photos } from './images';

/** All dates are generated relative to "today" so the demo never goes stale. */
const DAY = 86400000;
export const daysFromNow = (n: number) => {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  return new Date(d.getTime() + n * DAY).toISOString();
};

export const DEMO_PASSWORD = 'demo1234';
/** Primary sign-in for the demo. */
export const MAIN_DEMO = { email: 'demo@trip.com', password: 'password' };
export const demoPassword = (email: string) => (email === MAIN_DEMO.email ? MAIN_DEMO.password : DEMO_PASSWORD);

const customers: Customer[] = [
  { id: 'c1', name: 'Demo Traveller', email: MAIN_DEMO.email, phone: '+92 300 1234567', password: MAIN_DEMO.password, city: 'Islamabad', country: 'Pakistan', status: 'active', provider: 'password', joinedAt: daysFromNow(-240) },
  { id: 'c2', name: 'Bilal Ahmed', email: 'bilal@demo.test', phone: '+92 321 7654321', password: DEMO_PASSWORD, city: 'Lahore', country: 'Pakistan', status: 'active', provider: 'password', joinedAt: daysFromNow(-180) },
  { id: 'c3', name: 'Sara Malik', email: 'sara@demo.test', phone: '+92 333 9988776', password: DEMO_PASSWORD, city: 'Karachi', country: 'Pakistan', status: 'active', provider: 'password', joinedAt: daysFromNow(-90) },
  { id: 'c4', name: 'Daniel Weber', email: 'daniel@demo.test', phone: '+49 151 2223344', password: DEMO_PASSWORD, city: 'Berlin', country: 'Germany', status: 'active', provider: 'google', joinedAt: daysFromNow(-45) },
  { id: 'c5', name: 'Hamza Tariq', email: 'hamza@demo.test', phone: '+92 345 1112223', password: DEMO_PASSWORD, city: 'Peshawar', country: 'Pakistan', status: 'suspended', provider: 'password', joinedAt: daysFromNow(-300) },
];

const doc = (id: string, type: string, fileName: string, ago: number) => ({ id, type, fileName, uploadedAt: daysFromNow(-ago) });

const vendors: Vendor[] = [
  {
    id: 'v1', business: 'Karakoram Trails', owner: 'Imran Shah', email: 'vendor@demo.test', phone: '+92 311 5550101', password: DEMO_PASSWORD,
    address: 'Office 12, Jinnah Super Market, F-7, Islamabad', description: 'Small-group expeditions across Hunza, Skardu and the high Karakoram since 2014.',
    documents: [doc('d1', 'Business registration', 'karakoram_registration.pdf', 300), doc('d2', 'Owner CNIC', 'imran_cnic.jpg', 300), doc('d3', 'Tourism licence', 'dts_licence_2026.pdf', 120)],
    status: 'approved', appliedAt: daysFromNow(-300), commissionRate: 10,
  },
  {
    id: 'v2', business: 'Northern Nomads', owner: 'Mehwish Ali', email: 'nomads@demo.test', phone: '+92 312 5550202', password: DEMO_PASSWORD,
    address: '45-B, Model Town, Lahore', description: 'Camping, trekking and family tours in Gilgit-Baltistan.',
    documents: [doc('d4', 'Business registration', 'nomads_secp.pdf', 200), doc('d5', 'Owner CNIC', 'mehwish_cnic.jpg', 200)],
    status: 'approved', appliedAt: daysFromNow(-200), commissionRate: 12,
  },
  {
    id: 'v3', business: 'Kashmir Escapes', owner: 'Faisal Mir', email: 'kashmir@demo.test', phone: '+92 313 5550303', password: DEMO_PASSWORD,
    address: 'Upper Adda, Muzaffarabad, AJK', description: 'Local hosts for Neelum Valley, Arang Kel and Ratti Gali.',
    documents: [doc('d6', 'Business registration', 'escapes_registration.pdf', 150), doc('d7', 'Tourism licence', 'ajk_licence.pdf', 150)],
    status: 'approved', appliedAt: daysFromNow(-150), commissionRate: 8,
  },
  {
    id: 'v4', business: 'Summit Seekers', owner: 'Zain Raza', email: 'pending@demo.test', phone: '+92 314 5550404', password: DEMO_PASSWORD,
    address: 'Airport Road, Gilgit', description: 'New operator focused on high-altitude trekking.',
    documents: [doc('d8', 'Business registration', 'summit_registration.pdf', 3), doc('d9', 'Owner CNIC', 'zain_cnic.jpg', 3)],
    status: 'pending', appliedAt: daysFromNow(-3),
  },
  {
    id: 'v5', business: 'Quick Tours PK', owner: 'Usman Javed', email: 'rejected@demo.test', phone: '+92 315 5550505', password: DEMO_PASSWORD,
    address: 'Saddar, Rawalpindi', description: 'Weekend bus tours.',
    documents: [doc('d10', 'Owner CNIC', 'usman_cnic.jpg', 30)],
    status: 'rejected', statusReason: 'Business registration certificate is missing. Please re-apply with complete documents.', appliedAt: daysFromNow(-30),
  },
  {
    id: 'v6', business: 'Valley Riders', owner: 'Nida Qureshi', email: 'suspended@demo.test', phone: '+92 316 5550606', password: DEMO_PASSWORD,
    address: 'Blue Area, Islamabad', description: 'Bike and jeep tours.',
    documents: [doc('d11', 'Business registration', 'riders_registration.pdf', 260)],
    status: 'suspended', statusReason: 'Suspended after repeated unresolved customer complaints.', appliedAt: daysFromNow(-260),
  },
];

const admins: Admin[] = [{ id: 'a1', name: 'Platform Admin', email: 'admin@demo.test', password: DEMO_PASSWORD, role: 'Super administrator' }];

const POLICY = 'Free cancellation with full refund up to 14 days before departure. 50% refund 7–13 days before departure. No refund within 7 days. Trips cancelled by the operator are refunded in full.';
const INFO = 'Carry your original CNIC or passport. Pack warm layers even in summer. Road conditions in the north can change travel times. Foreign nationals may need additional permits for some areas.';

type TripSeed = Pick<Trip, 'id' | 'vendorId' | 'title' | 'destination' | 'region' | 'category' | 'extraCategories' | 'departureCity' | 'days' | 'nights' | 'images' | 'highlights' | 'weather' | 'season' | 'description' | 'popularity' | 'featured'> & {
  created: number;
  stops: [string, string[]][];
  stay: string;
  ride: string;
  road: string;
};

const buildTrip = (s: TripSeed): Trip => {
  const { created, stops, stay, ride, road, ...rest } = s;
  return {
    ...rest,
    itinerary: stops.map(([title, activities], i) => ({
      title,
      activities,
      transport:
        i === 0
          ? { mode: ride.split(',')[0], from: s.departureCity, to: s.destination, duration: road }
          : i === stops.length - 1 && stops.length > 1
            ? { mode: ride.split(',')[0], from: s.destination, to: s.departureCity, duration: road }
            : undefined,
    })),
    accommodation: stay,
    transportation: ride,
    included: s.days > 1 ? ['Round-trip transport', 'Accommodation', 'Daily breakfast and dinner', 'Local guide', 'Tolls and fuel'] : ['Round-trip transport', 'Breakfast', 'Local guide', 'Tolls and fuel'],
    excluded: ['Lunch and snacks', 'Entry tickets to forts and parks', 'Jeep rides not listed', 'Personal expenses', 'Travel insurance'],
    cancellationPolicy: POLICY,
    importantInfo: INFO,
    status: 'published',
    createdAt: daysFromNow(-created),
  };
};

const trips: Trip[] = [
  buildTrip({
    id: 't1', vendorId: 'v1', title: 'Hunza Valley – 5 Days', destination: 'Hunza Valley', region: 'Gilgit-Baltistan', category: 'Multi-day tours', extraCategories: ['Sightseeing trips'],
    departureCity: 'Islamabad', days: 5, nights: 4, images: [photos.hunza, photos.attabad, photos.passu, photos.karimabad], popularity: 98, featured: true, created: 60,
    highlights: ['Attabad Lake', 'Passu Cones', 'Baltit Fort', 'Eagle’s Nest sunset'], weather: '+12°C', season: 'Autumn colours',
    description: 'A relaxed journey up the Karakoram Highway to the terraces of Karimabad, the turquoise water of Attabad Lake and the jagged skyline of Passu.',
    stay: '3-star hotels with mountain-view twin rooms in Besham and Karimabad.', ride: 'Coaster, air-conditioned with experienced mountain driver', road: '14h over 2 legs',
    stops: [
      ['Islamabad to Besham', ['Early departure from Islamabad', 'Drive along the Karakoram Highway', 'Hotel check-in at Besham']],
      ['Besham to Karimabad', ['Nanga Parbat viewpoint', 'Rakaposhi view lunch stop', 'Evening walk in Karimabad bazaar']],
      ['Hunza exploration', ['Baltit and Altit forts', 'Sunset at Eagle’s Nest', 'Return to accommodation']],
      ['Attabad & Passu', ['Boating on Attabad Lake', 'Passu Cones viewpoint', 'Hussaini suspension bridge']],
      ['Return to Islamabad', ['Breakfast in Hunza', 'Drive back with scenic stops']],
    ],
  }),
  buildTrip({
    id: 't2', vendorId: 'v1', title: 'Skardu & Shangrila – 6 Days', destination: 'Skardu', region: 'Gilgit-Baltistan', category: 'Multi-day tours', extraCategories: ['Sightseeing trips', 'Private/group tours'],
    departureCity: 'Islamabad', days: 6, nights: 5, images: [photos.skardu, photos.kachura, photos.deosai, photos.katpana], popularity: 91, featured: true, created: 35,
    highlights: ['Shangrila Resort', 'Upper Kachura', 'Katpana cold desert', 'Deosai Plains'], weather: '+9°C', season: 'Crisp and clear',
    description: 'Cold deserts, mirror lakes and the high plateau of Deosai — Baltistan at an unhurried pace.',
    stay: 'Lake-side resort in Skardu with heated rooms.', ride: 'Coaster, plus 4x4 jeeps for Deosai', road: '18h over 2 legs',
    stops: [
      ['Islamabad to Chilas', ['Departure from Islamabad', 'Travel via Babusar or KKH', 'Hotel check-in']],
      ['Chilas to Skardu', ['Indus gorge drive', 'Evening at the resort']],
      ['Lakes of Skardu', ['Shangrila Lake', 'Upper Kachura boating']],
      ['Deosai Plains', ['Jeep safari', 'Sheosar Lake picnic']],
      ['Katpana & Shigar', ['Cold desert walk', 'Shigar Fort visit']],
      ['Return journey', ['Drive back to Islamabad']],
    ],
  }),
  buildTrip({
    id: 't3', vendorId: 'v2', title: 'Fairy Meadows Trek – 4 Days', destination: 'Fairy Meadows', region: 'Gilgit-Baltistan', category: 'Hiking & trekking', extraCategories: ['Adventure trips', 'Camping'],
    departureCity: 'Islamabad', days: 4, nights: 3, images: [photos.fairy, photos.nanga, photos.karakoram], popularity: 87, featured: true, created: 20,
    highlights: ['Nanga Parbat views', 'Beyal Camp hike', 'Wooden cabins', 'Raikot jeep track'], weather: '+4°C', season: 'Cold nights',
    description: 'Jeep up the Raikot track, hike through pine forest and wake beneath the north face of Nanga Parbat.',
    stay: 'Wooden cabins and insulated tents at Fairy Meadows.', ride: 'Coaster, jeep and a 3h guided hike', road: '16h including trek',
    stops: [
      ['Islamabad to Chilas', ['Overnight drive', 'Rest at Chilas']],
      ['Raikot to Fairy Meadows', ['Jeep to Tato village', 'Hike to the meadows', 'Bonfire dinner']],
      ['Beyal Camp', ['Morning hike', 'Nanga Parbat viewpoint']],
      ['Descend and return', ['Hike down', 'Drive back to Islamabad']],
    ],
  }),
  buildTrip({
    id: 't4', vendorId: 'v2', title: 'Naltar Lakes Weekend', destination: 'Naltar Valley', region: 'Gilgit-Baltistan', category: 'Weekend trips', extraCategories: ['Adventure trips'],
    departureCity: 'Gilgit', days: 2, nights: 1, images: [photos.naltar, photos.phander], popularity: 64, featured: false, created: 8,
    highlights: ['Satrangi Lake', 'Pine forests', '4x4 jeep ride'], weather: '+2°C', season: 'Early snow',
    description: 'A short, vivid escape from Gilgit to the multi-coloured lakes of Naltar.',
    stay: 'Cosy guest house in Naltar Bala.', ride: '4x4 jeep from Gilgit', road: '2h 30m',
    stops: [
      ['Gilgit to Naltar', ['Jeep ride into the valley', 'Forest walk', 'Dinner at guest house']],
      ['Satrangi Lake', ['Morning excursion to the lake', 'Return to Gilgit']],
    ],
  }),
  buildTrip({
    id: 't5', vendorId: 'v3', title: 'Neelum Valley – 3 Days', destination: 'Neelum Valley', region: 'Azad Kashmir', category: 'Weekend trips', extraCategories: ['Sightseeing trips'],
    departureCity: 'Islamabad', days: 3, nights: 2, images: [photos.neelum, photos.sharda, photos.arangkel], popularity: 93, featured: true, created: 75,
    highlights: ['Keran riverside', 'Sharda ruins', 'Kutton waterfall'], weather: '+14°C', season: 'Mild days',
    description: 'Follow the Neelum river past waterfalls and timber villages to Keran and Sharda.',
    stay: 'Riverside huts in Keran and a guest house in Sharda.', ride: 'Saloon coaster', road: '8h',
    stops: [
      ['Islamabad to Keran', ['Departure from Islamabad', 'Dhani waterfall stop', 'Riverside check-in']],
      ['Keran to Sharda', ['Sharda ruins', 'River walk']],
      ['Return', ['Kutton waterfall', 'Drive back']],
    ],
  }),
  buildTrip({
    id: 't6', vendorId: 'v3', title: 'Arang Kel Village Escape', destination: 'Arang Kel', region: 'Azad Kashmir', category: 'Adventure trips', extraCategories: ['Hiking & trekking', 'Weekend trips'],
    departureCity: 'Muzaffarabad', days: 3, nights: 2, images: [photos.arangkel, photos.neelum, photos.sharda], popularity: 72, featured: false, created: 12,
    highlights: ['Chairlift crossing', 'Forest hike', 'Meadow village stay'], weather: '+10°C', season: 'Cool and green',
    description: 'Cross the river by cable car and climb through deodar forest to the meadow village of Arang Kel.',
    stay: 'Family-run wooden lodges in Arang Kel.', ride: 'Jeep, cable car and a short hike', road: '6h',
    stops: [
      ['Muzaffarabad to Kel', ['Scenic drive', 'Night in Kel']],
      ['Kel to Arang Kel', ['Cable car', '40 minute forest hike', 'Village stay']],
      ['Return', ['Morning in the meadows', 'Drive back']],
    ],
  }),
  buildTrip({
    id: 't7', vendorId: 'v1', title: 'Khunjerab Pass Day Trip', destination: 'Khunjerab Pass', region: 'Gilgit-Baltistan', category: 'One-day trips', extraCategories: ['Sightseeing trips'],
    departureCity: 'Gilgit', days: 1, nights: 0, images: [photos.khunjerab, photos.karakoram, photos.passu], popularity: 58, featured: false, created: 4,
    highlights: ['Pak–China border', 'Ibex country', 'Passu viewpoint'], weather: '-3°C', season: 'Freezing at the top',
    description: 'Drive to one of the highest paved border crossings on earth and back in a single long day.',
    stay: 'No overnight stay.', ride: 'Private car or van', road: '5h each way',
    stops: [['Gilgit – Khunjerab – Gilgit', ['5:00 departure', 'Passu viewpoint', 'Khunjerab top', 'Evening return']]],
  }),
  buildTrip({
    id: 't8', vendorId: 'v3', title: 'Ratti Gali Lake Camping', destination: 'Ratti Gali Lake', region: 'Azad Kashmir', category: 'Camping', extraCategories: ['Hiking & trekking'],
    departureCity: 'Islamabad', days: 3, nights: 2, images: [photos.rattigali, photos.deosai, photos.neelum], popularity: 80, featured: false, created: 48,
    highlights: ['Alpine lake', 'Base camp bonfire', 'Wildflower trail'], weather: '+6°C', season: 'Alpine',
    description: 'Camp below an alpine lake ringed by snow patches and wildflowers.',
    stay: 'Two-person tents with sleeping bags at base camp.', ride: 'Coaster and jeep from Dowarian', road: '10h',
    stops: [
      ['Islamabad to Dowarian', ['Drive to Neelum Valley', 'Guest house stay']],
      ['Base camp', ['Jeep ride', 'Hike to the lake', 'Camping night']],
      ['Return', ['Sunrise by the lake', 'Drive back']],
    ],
  }),
  buildTrip({
    id: 't9', vendorId: 'v2', title: 'Phander Valley Private Tour', destination: 'Phander Valley', region: 'Gilgit-Baltistan', category: 'Private/group tours', extraCategories: ['Multi-day tours'],
    departureCity: 'Lahore', days: 7, nights: 6, images: [photos.phander, photos.attabad, photos.naltar], popularity: 41, featured: false, created: 2,
    highlights: ['Trout fishing', 'Phander Lake', 'Shandur road'], weather: '+7°C', season: 'Golden autumn',
    description: 'A private week for families and groups in the quiet upper Ghizer valley.',
    stay: 'Boutique lodges and rest houses.', ride: 'Private van from Lahore', road: '22h over 2 legs',
    stops: [
      ['Lahore to Naran', ['Departure', 'Night in Naran']],
      ['Naran to Gilgit', ['Babusar Pass', 'Check-in']],
      ['Gilgit to Phander', ['Ghizer river drive']],
      ['Phander Lake', ['Fishing and picnic']],
      ['Valley walks', ['Village visits']],
      ['Back to Naran', ['Return leg']],
      ['Lahore', ['Arrive home']],
    ],
  }),
];

const dep = (id: string, tripId: string, start: number, days: number, capacity: number, offlineBooked: number): Departure => ({
  id, tripId, date: daysFromNow(start), returnDate: daysFromNow(start + days - 1), capacity, offlineBooked, status: 'open',
});

const departures: Departure[] = [
  dep('p1', 't1', 15, 5, 20, 11), dep('p2', 't1', 20, 5, 20, 20), dep('p3', 't1', 27, 5, 20, 4), dep('p4', 't1', -40, 5, 20, 14),
  dep('p5', 't2', 18, 6, 16, 6), dep('p6', 't2', 39, 6, 16, 2), dep('p7', 't2', -60, 6, 16, 9),
  dep('p8', 't3', 11, 4, 14, 9), dep('p9', 't3', 32, 4, 14, 0),
  dep('p10', 't4', 6, 2, 8, 5), dep('p11', 't4', 13, 2, 8, 1),
  dep('p12', 't5', 9, 3, 24, 12), dep('p13', 't5', 23, 3, 24, 3), dep('p14', 't5', -25, 3, 24, 18),
  dep('p15', 't6', 17, 3, 12, 12), dep('p16', 't6', 45, 3, 12, 12),
  dep('p17', 't7', 5, 1, 10, 3), dep('p18', 't7', 12, 1, 10, 0),
  dep('p19', 't8', 29, 3, 18, 7), dep('p20', 't8', -15, 3, 18, 10),
  dep('p21', 't9', 50, 7, 10, 0), dep('p22', 't9', 65, 7, 10, 2),
];

const basePrice: Record<string, number> = { t1: 30000, t2: 45000, t3: 28000, t4: 16000, t5: 18000, t6: 22000, t7: 9000, t8: 21000, t9: 65000 };
const round = (n: number) => Math.round(n / 500) * 500;

const packages: TripPackage[] = Object.entries(basePrice).flatMap(([tripId, price]) => [
  { id: `${tripId}-std`, tripId, name: 'Standard', price, description: 'Shared twin rooms, coaster transport, set menu meals.', active: true },
  { id: `${tripId}-dlx`, tripId, name: 'Deluxe', price: tripId === 't1' ? 40000 : round(price * 1.33), description: 'Better hotels, front-row seating and one extra excursion.', active: true },
  { id: `${tripId}-prm`, tripId, name: 'Premium', price: tripId === 't1' ? 55000 : round(price * 1.83), description: 'Best available rooms, small-vehicle transport and all entry tickets.', active: true },
]);

interface BSeed { id: string; c: string; trip: string; dep: string; pkg: 'std' | 'dlx' | 'prm'; seats: number; status: BookingStatus; ago: number; by?: 'customer' | 'vendor' }

const bookingSeeds: BSeed[] = [
  { id: 'b1', c: 'c1', trip: 't1', dep: 'p1', pkg: 'std', seats: 2, status: 'confirmed', ago: 12 },
  { id: 'b2', c: 'c1', trip: 't3', dep: 'p9', pkg: 'dlx', seats: 1, status: 'approved', ago: 2 },
  { id: 'b3', c: 'c1', trip: 't5', dep: 'p13', pkg: 'std', seats: 3, status: 'pending', ago: 1 },
  { id: 'b4', c: 'c1', trip: 't5', dep: 'p14', pkg: 'dlx', seats: 2, status: 'confirmed', ago: 48 },
  { id: 'b5', c: 'c1', trip: 't2', dep: 'p6', pkg: 'prm', seats: 1, status: 'refund_requested', ago: 20, by: 'customer' },
  { id: 'b6', c: 'c1', trip: 't7', dep: 'p18', pkg: 'std', seats: 2, status: 'rejected', ago: 6 },
  { id: 'b7', c: 'c2', trip: 't1', dep: 'p1', pkg: 'dlx', seats: 4, status: 'pending', ago: 0 },
  { id: 'b8', c: 'c2', trip: 't2', dep: 'p5', pkg: 'std', seats: 2, status: 'confirmed', ago: 8 },
  { id: 'b9', c: 'c3', trip: 't1', dep: 'p3', pkg: 'std', seats: 2, status: 'awaiting_payment', ago: 3 },
  { id: 'b10', c: 'c3', trip: 't3', dep: 'p8', pkg: 'std', seats: 2, status: 'confirmed', ago: 16 },
  { id: 'b11', c: 'c4', trip: 't1', dep: 'p4', pkg: 'prm', seats: 2, status: 'confirmed', ago: 70 },
  { id: 'b12', c: 'c4', trip: 't8', dep: 'p19', pkg: 'std', seats: 1, status: 'cancelled', ago: 9, by: 'customer' },
  { id: 'b13', c: 'c2', trip: 't7', dep: 'p17', pkg: 'std', seats: 3, status: 'refunded', ago: 25, by: 'customer' },
  { id: 'b14', c: 'c3', trip: 't2', dep: 'p7', pkg: 'dlx', seats: 1, status: 'confirmed', ago: 85 },
];

const paidStatuses: BookingStatus[] = ['confirmed', 'refund_requested', 'refunded'];

const bookings: Booking[] = bookingSeeds.map((s, i) => {
  const trip = trips.find((t) => t.id === s.trip)!;
  const pkg = packages.find((p) => p.id === `${s.trip}-${s.pkg}`)!;
  const customer = customers.find((c) => c.id === s.c)!;
  const history: Booking['history'] = [{ status: 'pending', at: daysFromNow(-s.ago) }];
  const later = daysFromNow(-Math.max(s.ago - 1, 0));
  if (s.status === 'rejected') history.push({ status: 'rejected', at: later, note: 'This departure is reserved for a private group.' });
  else if (s.status !== 'pending') history.push({ status: 'approved', at: later });
  if (s.status === 'awaiting_payment') history.push({ status: 'awaiting_payment', at: later });
  if (paidStatuses.includes(s.status)) history.push({ status: 'confirmed', at: later, note: 'Payment received' });
  if (s.status === 'cancelled' || s.status === 'refund_requested' || s.status === 'refunded') history.push({ status: 'cancelled', at: later });
  if (s.status === 'refund_requested' || s.status === 'refunded') history.push({ status: 'refund_requested', at: later });
  if (s.status === 'refunded') history.push({ status: 'refunded', at: later });
  return {
    id: s.id, ref: `TK-${24101 + i * 37}`, customerId: s.c, vendorId: trip.vendorId, tripId: s.trip, departureId: s.dep,
    item: { packageId: pkg.id, packageName: pkg.name, seats: s.seats, unitPrice: pkg.price }, total: pkg.price * s.seats,
    status: s.status, createdAt: daysFromNow(-s.ago), contactName: customer.name, contactPhone: customer.phone, cancelledBy: s.by, history,
  };
});

const paid = bookings.filter((b) => paidStatuses.includes(b.status));
const payments: Payment[] = paid.map((b, i) => ({
  id: `pay-${b.id}`, bookingId: b.id, customerId: b.customerId, vendorId: b.vendorId, amount: b.total,
  method: i % 2 ? 'Mastercard •••• 4444' : 'Visa •••• 4242', status: 'success', at: b.history.find((h) => h.status === 'confirmed')!.at, receiptNo: `RCPT-${90210 + i}`,
}));
payments.push({ id: 'pay-fail-1', bookingId: 'b9', customerId: 'c3', vendorId: 'v1', amount: bookings.find((b) => b.id === 'b9')!.total, method: 'Test card (declines) •••• 0002', status: 'failed', at: daysFromNow(-1), receiptNo: '—' });

const commissions: Commission[] = paid.map((b, i) => {
  const rate = 10;
  const amount = Math.round((b.total * rate) / 100);
  return { id: `com-${b.id}`, bookingId: b.id, vendorId: b.vendorId, rate, bookingAmount: b.total, amount, vendorEarnings: b.total - amount, payoutStatus: (['paid', 'pending', 'processing'] as const)[i % 3], at: payments[i].at };
});
// Completed trips have been paid out.
commissions.forEach((c) => {
  if (['b4', 'b11', 'b14'].includes(c.bookingId)) c.payoutStatus = 'paid';
  if (['b5', 'b13'].includes(c.bookingId)) c.payoutStatus = 'pending';
});

const refund = (id: string, bookingId: string, status: RefundStatus, reason: string, ago: number): Refund => {
  const b = bookings.find((x) => x.id === bookingId)!;
  return { id, bookingId, customerId: b.customerId, vendorId: b.vendorId, amount: b.total, reason, status, requestedAt: daysFromNow(-ago), history: status === 'pending' ? [{ status, at: daysFromNow(-ago) }] : [{ status: 'pending', at: daysFromNow(-ago) }, { status, at: daysFromNow(-Math.max(ago - 2, 0)) }] };
};
const refunds: Refund[] = [
  refund('r1', 'b5', 'pending', 'A family emergency means we can no longer travel on these dates.', 2),
  refund('r2', 'b13', 'refunded', 'Booked the wrong date by mistake.', 21),
];

const rv = (id: string, customerId: string, customerName: string, location: string, tripId: string, rating: number, title: string, text: string, tags: Review['tags'], ago: number, images: string[] = []): Review => ({
  id, customerId, customerName, location, tripId, vendorId: trips.find((t) => t.id === tripId)!.vendorId, rating, title, text, tags, images, date: daysFromNow(-ago), verified: true, status: 'visible',
});

const reviews: Review[] = [
  rv('rv1', 'c4', 'Daniel Weber', 'Germany', 't1', 5, 'The best week in the mountains', 'The pace was perfect and our guide knew every viewpoint. Sunset at Eagle’s Nest is something I will not forget.', ['Tour Experience', 'Good Location'], 30, [photos.attabad, photos.karimabad, photos.passu]),
  rv('rv2', 'x1', 'Patricia Davis', 'USA', 't1', 5, 'Authentic and peaceful', 'Staff were incredibly helpful and the hotel in Karimabad had a view straight across the valley.', ['Accommodation', 'Good Location'], 55, [photos.hunza]),
  rv('rv3', 'x2', 'Michele Ortiz', 'Italy', 't1', 4, 'Rooms are a bit dated', 'Excellent route and friendly team. The Besham stopover rooms could use an upgrade.', ['Accommodation', 'Value for Money'], 80, [photos.karakoram, photos.passu]),
  rv('rv4', 'x3', 'Omar Siddiqui', 'Pakistan', 't1', 2, 'Long delays on the way back', 'The coaster broke down and we waited four hours with little communication from the office.', ['Transportation', 'Poor Service'], 95),
  rv('rv5', 'c3', 'Sara Malik', 'Pakistan', 't2', 5, 'Deosai was unreal', 'Jeeps were well maintained and lunch by Sheosar Lake was a highlight.', ['Tour Experience', 'Transportation'], 40, [photos.deosai]),
  rv('rv6', 'x4', 'Kenji Sato', 'Japan', 't2', 4, 'Great value', 'Well organised for the price. Bring warm clothes for the evenings.', ['Value for Money'], 66),
  rv('rv7', 'x5', 'Hira Noor', 'Pakistan', 't3', 5, 'Worth every step', 'The hike is manageable and the view of Nanga Parbat at sunrise is staggering.', ['Tour Experience', 'Good Location'], 22, [photos.fairy, photos.nanga]),
  rv('rv8', 'x10', 'Mariam Yousaf', 'Pakistan', 't5', 5, 'Calm, green and beautiful', 'Keran riverside huts were lovely. Our family felt looked after throughout.', ['Accommodation', 'Good Location'], 18, [photos.neelum, photos.sharda]),
  rv('rv9', 'x6', 'Liam Carter', 'UK', 't5', 3, 'Good scenery, average food', 'The valley is stunning but meals were repetitive.', ['Value for Money'], 33),
  rv('rv10', 'x7', 'Sana Rafiq', 'Pakistan', 't6', 5, 'A village in the clouds', 'The cable car and forest walk were so much fun.', ['Tour Experience'], 27, [photos.arangkel]),
  rv('rv11', 'x8', 'Ali Raza', 'Pakistan', 't8', 4, 'Cold but magical', 'Tents were warm enough. Pack a good jacket.', ['Accommodation', 'Tour Experience'], 12),
  rv('rv12', 'x9', 'Noor Fatima', 'UAE', 't4', 2, 'Itinerary changed last minute', 'We only reached one of the lakes and nobody explained why until the evening.', ['Poor Service'], 19),
];

const favourites: Favourite[] = [{ customerId: 'c1', tripId: 't2' }, { customerId: 'c1', tripId: 't3' }];

const note = (id: string, recipientId: string, type: AppNotification['type'], title: string, message: string, ago: number, extra: Partial<AppNotification> = {}): AppNotification => ({
  id, recipientId, type, title, message, at: daysFromNow(-ago), read: ago > 3, ...extra,
});

const notifications: AppNotification[] = [
  note('n1', 'c1', 'booking', 'Booking approved', 'Northern Nomads approved your Fairy Meadows request. Complete payment to confirm.', 1, { bookingId: 'b2' }),
  note('n2', 'c1', 'trip', 'Departure reminder', 'Your Hunza Valley trip departs in 15 days. Check the important travel instructions.', 0, { bookingId: 'b1' }),
  note('n3', 'c1', 'booking', 'Booking request submitted', 'Your Neelum Valley request is waiting for the vendor.', 1, { bookingId: 'b3' }),
  note('n4', 'c1', 'payment', 'Payment successful', 'We received your payment for Hunza Valley – 5 Days.', 11, { bookingId: 'b1' }),
  note('n5', 'v1', 'booking', 'New booking request', 'Bilal Ahmed requested 4 Deluxe seats on Hunza Valley – 5 Days.', 0, { bookingId: 'b7' }),
  note('n6', 'v1', 'refund', 'Refund requested', 'Demo Traveller requested a refund for Skardu & Shangrila.', 2, { bookingId: 'b5' }),
  note('n7', 'v1', 'review', 'New customer review', 'Daniel Weber rated Hunza Valley 5 stars.', 30, { tripId: 't1' }),
  note('n8', 'v3', 'booking', 'New booking request', 'Demo Traveller requested 3 seats on Neelum Valley – 3 Days.', 1, { bookingId: 'b3' }),
  note('n9', 'admin', 'vendor', 'New vendor application', 'Summit Seekers applied to join the marketplace.', 3),
  note('n10', 'admin', 'refund', 'New refund request', 'Demo Traveller requested a refund on Skardu & Shangrila.', 2, { bookingId: 'b5' }),
  note('n11', 'admin', 'report', 'Listing reported', 'A customer reported Naltar Lakes Weekend.', 4, { tripId: 't4' }),
  note('n12', 'admin', 'report', 'Customer complaint', 'Sara Malik filed a complaint about pickup timing.', 5),
];

const messages: Message[] = [
  { id: 'm1', customerId: 'c1', vendorId: 'v1', bookingId: 'b1', from: 'customer', text: 'Hi! What time is pickup in Islamabad?', at: daysFromNow(-5) },
  { id: 'm2', customerId: 'c1', vendorId: 'v1', bookingId: 'b1', from: 'vendor', text: 'We leave from F-9 Park gate at 6:00 am. Please arrive 15 minutes early.', at: daysFromNow(-5) },
];

const reports: ListingReport[] = [{ id: 'rep1', tripId: 't4', customerId: 'c2', reason: 'Photos may not match the actual accommodation.', status: 'open', at: daysFromNow(-4) }];

const complaints: Complaint[] = [{ id: 'cmp1', customerId: 'c3', vendorId: 'v1', bookingId: 'b10', subject: 'Pickup timing changed', text: 'The pickup time was moved without notice.', status: 'open', at: daysFromNow(-5) }];

const settings: Settings = {
  commissionRate: 10, commissionMode: 'global', vendorResponseHours: 24, holdSeatsOn: 'payment', paymentDeadlineHours: 48, payoutDays: 7,
  fullRefundDays: 14, partialRefundDays: 7, partialRefundPercent: 50, reviewsRequireCompleted: true, allowEditingBookedTrips: true,
};

export const createSeed = () =>
  JSON.parse(
    JSON.stringify({ customers, vendors, admins, trips, departures, packages, bookings, payments, commissions, refunds, reviews, favourites, notifications, messages, reports, complaints, settings }),
  ) as {
    customers: Customer[]; vendors: Vendor[]; admins: Admin[]; trips: Trip[]; departures: Departure[]; packages: TripPackage[];
    bookings: Booking[]; payments: Payment[]; commissions: Commission[]; refunds: Refund[]; reviews: Review[]; favourites: Favourite[];
    notifications: AppNotification[]; messages: Message[]; reports: ListingReport[]; complaints: Complaint[]; settings: Settings;
  };

export type SeedData = ReturnType<typeof createSeed>;
