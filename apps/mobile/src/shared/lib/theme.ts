export const CONNECTED_COLORS = {
  paper: "#fffaf5",
  cream: "#fbf5ed",
  paperSoft: "#f6eadf",
  ink: "#302821",
  muted: "#8a786b",
  line: "#eadfd4",
  clay: "#c86f4f",
  clayDeep: "#a94f39",
  amber: "#dca548",
  sage: "#8fa78c",
  blue: "#86a9b8",
  walnut: "#6d5041",
  white: "#ffffff",
  primaryForeground: "#fff8f0",
  secondary: "#f5e9df"
} as const;

const light = {
  background: CONNECTED_COLORS.paper,
  foreground: CONNECTED_COLORS.ink,
  card: CONNECTED_COLORS.white,
  cardForeground: CONNECTED_COLORS.ink,
  popover: CONNECTED_COLORS.white,
  popoverForeground: CONNECTED_COLORS.ink,
  primary: CONNECTED_COLORS.ink,
  primaryForeground: CONNECTED_COLORS.primaryForeground,
  secondary: CONNECTED_COLORS.secondary,
  secondaryForeground: CONNECTED_COLORS.ink,
  muted: CONNECTED_COLORS.paperSoft,
  mutedForeground: CONNECTED_COLORS.muted,
  accent: CONNECTED_COLORS.clay,
  accentForeground: CONNECTED_COLORS.primaryForeground,
  destructive: CONNECTED_COLORS.clayDeep,
  destructiveForeground: CONNECTED_COLORS.primaryForeground,
  border: CONNECTED_COLORS.line,
  input: CONNECTED_COLORS.line,
  ring: CONNECTED_COLORS.clay,
  chart1: CONNECTED_COLORS.clay,
  chart2: CONNECTED_COLORS.amber,
  chart3: CONNECTED_COLORS.sage,
  chart4: CONNECTED_COLORS.blue,
  chart5: CONNECTED_COLORS.walnut,
  sidebar: CONNECTED_COLORS.cream,
  sidebarForeground: CONNECTED_COLORS.ink,
  sidebarPrimary: CONNECTED_COLORS.ink,
  sidebarPrimaryForeground: CONNECTED_COLORS.primaryForeground,
  sidebarAccent: CONNECTED_COLORS.paperSoft,
  sidebarAccentForeground: CONNECTED_COLORS.ink,
  sidebarBorder: CONNECTED_COLORS.line,
  sidebarRing: CONNECTED_COLORS.clay,
  radius: "1rem"
};

// Token names stay available for future expansion, but active UI is warm light only.
const dark = light;

export const CONNECTED_THEME = {
  colors: CONNECTED_COLORS,
  semantic: light,
  radius: {
    sm: 10,
    md: 14,
    lg: 18,
    xl: 24,
    full: 999
  },
  shadow: {
    color: CONNECTED_COLORS.walnut,
    opacity: 0.12,
    radius: 18,
    offset: { width: 0, height: 8 }
  }
} as const;

export const THEME = {
  light,
  dark
};

export const NAV_THEME = {
  light: {
    background: light.background,
    border: light.border,
    card: light.card,
    notification: light.destructive,
    primary: light.primary,
    text: light.foreground
  },
  dark: {
    background: dark.background,
    border: dark.border,
    card: dark.card,
    notification: dark.destructive,
    primary: dark.primary,
    text: dark.foreground
  }
};
