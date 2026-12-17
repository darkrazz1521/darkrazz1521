export const DEFAULT_THEME = {
  light: {
    card: '#FBF3EC',
    cardFillOpacity: 0.65,
    border: '#EAD3CC',
    borderOpacity: 0.48,
    text: '#1E0B0C',
    secondaryText: '#7A5E5A',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    portraitShades: ['#F9D5CE', '#F5B2A8', '#EE877D', '#E4524E', '#D21B21', '#A10C11', '#680609'],
    tileBg: '#F6EAE2',
    badgeBg: '#F1E2DD',
    highlight: '#9A0B10',
    glow: '#FFECE9',
  },
  dark: {
    card: '#0D1117',
    cardFillOpacity: 0,
    border: '#2E1A1C',
    borderOpacity: 0.32,
    text: '#FBF3EC',
    secondaryText: '#A98F8B',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    portraitShades: ['#3B090C', '#5A0D12', '#7E1016', '#A71319', '#D6181F', '#F34449', '#FF8E91'],
    tileBg: '#141118',
    badgeBg: '#191217',
    highlight: '#FF5A5E',
    glow: '#FFB3B5',
  },
};

export function resolvePalette(configTheme, mode) {
  const base = DEFAULT_THEME[mode];
  const custom = configTheme?.[mode] || {};
  return {
    ...base,
    ...custom,
    squares: custom.squares?.length === 5 ? custom.squares : base.squares,
  };
}
