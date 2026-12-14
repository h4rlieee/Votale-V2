// The menu of guest parts. Plain data, shared by the browser and the server.
// A look is stored as five digits, "body-colour-face-hat-dance", for example "0-2-1-3-4".
// Only ever add to the end of a list: existing tickets point at these positions.

export const BODIES = ['Classic', 'Pear', 'Block', 'Cone', 'Round'];
// `features` is the colour of eyes and mouth.
const DARK = '#1c1417', PALE = '#fff5f4';
export const COLORS = [
  { name: 'Red', hex: '#c8102b', features: DARK, shoes: '#f6efee' },
  { name: 'Burgundy', hex: '#640c1f', features: PALE, shoes: '#f6efee' },
  { name: 'Black', hex: '#241b1e', features: PALE, shoes: '#c8102b' },
  { name: 'White', hex: '#f4ecea', features: DARK, shoes: '#241b1e' },
  { name: 'Blush', hex: '#efb3b6', features: DARK, shoes: '#640c1f' },
  { name: 'Stone', hex: '#a89a97', features: DARK, shoes: '#241b1e' },
];
export const FACES = ['Smile', 'Straight', 'Sunglasses', 'Calm', 'Wink'];
export const HATS = ['None', 'Beanie', 'Bucket hat', 'Headphones', 'Fedora', 'Cap'];
export const DANCES = ['Bounce', 'Shuffle', 'Twist', 'Hands up', 'Robot'];

export const PARTS = [
  { key: 'body', label: 'Body', options: BODIES },
  { key: 'color', label: 'Colour', options: COLORS.map((c) => c.name) },
  { key: 'face', label: 'Face', options: FACES },
  { key: 'hat', label: 'Headwear', options: HATS },
  { key: 'dance', label: 'Dance', options: DANCES },
];

export const NO_LOOK = '-'; // a ticket without a character
export const encode = (look) => PARTS.map((p) => look[p.key]).join('-');

export function decode(text) {
  const nums = typeof text === 'string' && /^\d(-\d){4}$/.test(text) ? text.split('-').map(Number) : null;
  if (!nums || nums.some((n, i) => n >= PARTS[i].options.length)) return null;
  return Object.fromEntries(PARTS.map((p, i) => [p.key, nums[i]]));
}

// The house line-up: picked by hand so the event page and new tickets always start from something good.
export const CAST = ['2-0-0-4-1', '0-3-2-0-0', '3-2-3-1-3', '4-4-0-5-2', '1-1-4-2-1', '0-5-1-3-4', '2-3-2-1-0'].map(decode);

export const randomLook = () => Object.fromEntries(
  PARTS.map((p) => [p.key, Math.floor(Math.random() * p.options.length)]));
