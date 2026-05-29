/**
 * SproutScan theme — strict tokens from design_guidelines.json.
 */
export const colors = {
  primary: "#6B9E7A",
  background: "#FAFAF7",
  headers: "#2D4A3E",
  body: "#4A4A4A",
  muted: "#8E8E93",
  safeGreen: "#4CAF50",
  warningAmber: "#FF9800",
  dangerCrimson: "#E53935",
  white: "#FFFFFF",
  border: "#E5E7E1",
  surface: "#FFFFFF",
  primaryDim: "#E8F0EA",
  amberDim: "#FFF3E0",
  crimsonDim: "#FFEBEE",
  greenDim: "#E8F5E9",
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, full: 9999 } as const;

export const shadow = {
  card: {
    shadowColor: "#2D4A3E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

export const font = {
  h1: { fontSize: 28, fontWeight: "700" as const, color: colors.headers },
  h2: { fontSize: 22, fontWeight: "700" as const, color: colors.headers },
  h3: { fontSize: 18, fontWeight: "600" as const, color: colors.headers },
  body: { fontSize: 15, color: colors.body },
  small: { fontSize: 13, color: colors.muted },
  label: { fontSize: 13, fontWeight: "600" as const, color: colors.headers },
};
