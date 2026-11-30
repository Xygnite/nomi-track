// Safe for the browser. Palettes live in app/globals.css under [data-theme='<id>'].
export const THEMES = [
  { id: 'peach', name: 'Peach & mint', bar: '#fff6ef' },
  { id: 'lavender', name: 'Lavender & pink', bar: '#f7f2ff' },
  { id: 'mint', name: 'Mint & lemon', bar: '#f1fbf6' },
  { id: 'strawberry', name: 'Strawberry milk', bar: '#fff3f5' },
  { id: 'midnight', name: 'Midnight', bar: '#1f1b2e' },
] as const;

export type Theme = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: Theme = 'peach';
export const isTheme = (t: unknown): t is Theme => THEMES.some((x) => x.id === t);
