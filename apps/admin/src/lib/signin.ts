/** The look of the sign-in service's own form: no card, our colours. It loads from their server, so only these names reach it. */
export const SIGN_IN_LOOK = {
  variables: { colorPrimary: "#0B1512", colorForeground: "#0B1512", colorMutedForeground: "#4F5D57", colorBackground: "#FFFFFF", colorInput: "#FFFFFF", colorDanger: "#B91C1C", borderRadius: "10px", fontFamily: "var(--font-inter), sans-serif", fontSize: "15px" },
  elements: {
    footerAction: { display: "none" },
    rootBox: { width: "100%" },
    cardBox: { width: "100%", maxWidth: "400px", margin: "0 auto", boxShadow: "none", border: "0", background: "transparent" },
    card: { background: "transparent", boxShadow: "none", border: "0", padding: "8px 4px", gap: "24px" },
    header: { textAlign: "left", alignItems: "flex-start" },
    headerTitle: { fontSize: "28px", fontWeight: "700", letterSpacing: "-0.03em", textAlign: "left" },
    headerSubtitle: { textAlign: "left" },
    socialButtonsIconButton: { minHeight: "46px", background: "#fff" },
    socialButtonsBlockButton: { minHeight: "46px", background: "#fff" },
    formFieldInput: { minHeight: "46px" },
    formButtonPrimary: { minHeight: "46px", fontWeight: "600" },
    footer: { background: "transparent" },
  },
} as const;
