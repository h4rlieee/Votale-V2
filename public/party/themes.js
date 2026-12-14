// The light switch cycles through these. All red, at three brightness levels.
// The first group of colours is for the page, the second for the 3D room.
export const THEMES = {
  red: {
    bg: '#b50d26', ink: '#ffffff', scheme: 'light',
    tiles: ['#9c0a1f', '#7d0617'], glow: ['#e8203f', '#ffffff', '#f0405a'], foil: '#fbf7f8', foil2: '#1c1417', room: '#ffffff', shade: '#8d7f83', sun: '#fff4f1', rim: '#ffb3bb',
  },
  dark: {
    bg: '#1c070b', ink: '#f7eaec', scheme: 'dark',
    tiles: ['#3d0f18', '#270a10'], glow: ['#ff2744', '#ff6474', '#ffd5da'], foil: '#ff2b47', foil2: '#f4eef0', room: '#8c2233', shade: '#1c070b', sun: '#ffe1dd', rim: '#ff2f4c', glowPower: 1.8,
  },
  light: {
    bg: '#eee9ea', ink: '#1d0a0e', scheme: 'light',
    tiles: ['#f7f4f4', '#dcd4d6'], glow: ['#d3122d', '#f0526a', '#ffb3bd'], foil: '#d3122d', foil2: '#1c1417', room: '#f3e3e5', shade: '#b50d26', sun: '#ffffff', rim: '#ffd9dd',
  },
};
const NAMES = Object.keys(THEMES);
const KEY = 'votale-lights';

export const currentTheme = () => {
  const saved = localStorage.getItem(KEY);
  return THEMES[saved] ? saved : NAMES[0];
};
export const nextTheme = () => NAMES[(NAMES.indexOf(currentTheme()) + 1) % NAMES.length];

export function paintPage(name) {
  localStorage.setItem(KEY, name);
  const t = THEMES[name];
  const css = document.documentElement.style;
  css.setProperty('--bg', t.bg);
  css.setProperty('--ink', t.ink);
  css.colorScheme = t.scheme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg);
}
