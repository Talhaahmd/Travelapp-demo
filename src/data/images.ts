/**
 * Placeholder photography from Pexels, loaded by URL and cached by expo-image.
 * These are stock landscapes, not photos of the named destinations — swap the ids
 * (or point these at local assets) when real photography is available.
 */
const pexels = (id: number, w = 900) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const photos = {
  hunza: pexels(417074),
  attabad: pexels(1366909),
  passu: pexels(1287145),
  karimabad: pexels(933054),
  skardu: pexels(572897),
  kachura: pexels(618833),
  deosai: pexels(1624496),
  katpana: pexels(2662116),
  fairy: pexels(2387873),
  nanga: pexels(355465),
  karakoram: pexels(1054218),
  naltar: pexels(1261728),
  phander: pexels(3225517),
  neelum: pexels(1423600),
  sharda: pexels(414171),
  arangkel: pexels(247599),
  khunjerab: pexels(691668),
  rattigali: pexels(1666021),
  forest: pexels(1578750),
  camp: pexels(2662116),
  hotel: pexels(271624),
  room: pexels(164595),
  peaks: pexels(1266810),
  road: pexels(1624438),
};

export const destinationPhoto: Record<string, string> = {
  'Hunza Valley': photos.hunza,
  Skardu: photos.skardu,
  'Fairy Meadows': photos.fairy,
  'Naltar Valley': photos.naltar,
  'Neelum Valley': photos.neelum,
  'Arang Kel': photos.arangkel,
  'Khunjerab Pass': photos.khunjerab,
  'Deosai Plains': photos.deosai,
  'Phander Valley': photos.phander,
  'Ratti Gali Lake': photos.rattigali,
};

export const heroPhoto = pexels(1287145, 1200);

export const gallery = Array.from(new Set(Object.values(photos)));
