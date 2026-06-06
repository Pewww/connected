const light = {
  background: "hsl(0 0% 100%)",
  foreground: "hsl(0 0% 9%)",
  card: "hsl(0 0% 100%)",
  cardForeground: "hsl(0 0% 9%)",
  popover: "hsl(0 0% 100%)",
  popoverForeground: "hsl(0 0% 9%)",
  primary: "hsl(174 72% 28%)",
  primaryForeground: "hsl(0 0% 98%)",
  secondary: "hsl(0 0% 96%)",
  secondaryForeground: "hsl(0 0% 9%)",
  muted: "hsl(0 0% 96%)",
  mutedForeground: "hsl(0 0% 45%)",
  accent: "hsl(174 55% 94%)",
  accentForeground: "hsl(174 72% 20%)",
  destructive: "hsl(0 84% 60%)",
  destructiveForeground: "hsl(0 0% 98%)",
  border: "hsl(0 0% 83%)",
  input: "hsl(0 0% 83%)",
  ring: "hsl(174 72% 28%)",
  chart1: "hsl(174 72% 28%)",
  chart2: "hsl(221 83% 53%)",
  chart3: "hsl(43 96% 56%)",
  chart4: "hsl(262 83% 58%)",
  chart5: "hsl(0 84% 60%)",
  sidebar: "hsl(0 0% 98%)",
  sidebarForeground: "hsl(0 0% 9%)",
  sidebarPrimary: "hsl(174 72% 28%)",
  sidebarPrimaryForeground: "hsl(0 0% 98%)",
  sidebarAccent: "hsl(174 55% 94%)",
  sidebarAccentForeground: "hsl(174 72% 20%)",
  sidebarBorder: "hsl(0 0% 83%)",
  sidebarRing: "hsl(174 72% 28%)",
  radius: "0.5rem"
};

const dark = {
  background: "hsl(0 0% 9%)",
  foreground: "hsl(0 0% 98%)",
  card: "hsl(0 0% 12%)",
  cardForeground: "hsl(0 0% 98%)",
  popover: "hsl(0 0% 12%)",
  popoverForeground: "hsl(0 0% 98%)",
  primary: "hsl(174 72% 38%)",
  primaryForeground: "hsl(0 0% 98%)",
  secondary: "hsl(0 0% 18%)",
  secondaryForeground: "hsl(0 0% 98%)",
  muted: "hsl(0 0% 18%)",
  mutedForeground: "hsl(0 0% 64%)",
  accent: "hsl(174 35% 22%)",
  accentForeground: "hsl(0 0% 98%)",
  destructive: "hsl(0 72% 51%)",
  destructiveForeground: "hsl(0 0% 98%)",
  border: "hsl(0 0% 24%)",
  input: "hsl(0 0% 24%)",
  ring: "hsl(174 72% 38%)",
  chart1: "hsl(174 72% 38%)",
  chart2: "hsl(217 91% 60%)",
  chart3: "hsl(48 96% 53%)",
  chart4: "hsl(263 70% 50%)",
  chart5: "hsl(0 72% 51%)",
  sidebar: "hsl(0 0% 12%)",
  sidebarForeground: "hsl(0 0% 98%)",
  sidebarPrimary: "hsl(174 72% 38%)",
  sidebarPrimaryForeground: "hsl(0 0% 98%)",
  sidebarAccent: "hsl(174 35% 22%)",
  sidebarAccentForeground: "hsl(0 0% 98%)",
  sidebarBorder: "hsl(0 0% 24%)",
  sidebarRing: "hsl(174 72% 38%)",
  radius: "0.5rem"
};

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
