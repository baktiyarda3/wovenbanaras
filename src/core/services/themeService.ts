/**
 * Woven Banaras - Premium Luxury Theme Service
 * Dynamic Theme Customization and Real-time Storefront Application
 */

export interface ThemeColors {
  luxuryBlack: string;
  luxuryGold: string;
  luxuryGoldLight: string;
  luxuryCream: string;
  luxuryGrayDark: string;
  luxuryGrayLight: string;
  luxuryBorder: string;
}

export interface ThemeFonts {
  sans: string;
  serif: string;
}

export interface Theme {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  logoUrl?: string; // Custom theme logo override
  colors: ThemeColors;
  fonts: ThemeFonts;
  buttonStyle: "sharp" | "rounded" | "pill" | "outline" | "classic-serif" | "modern";
  cardStyle: "sharp-border" | "soft-shadow" | "bordered-shadow" | "flat-minimal" | "royal" | "classic-shadow";
  borderRadius: number; // in pixels
  iconStyle: "thin" | "medium" | "bold" | "muted" | "gold";
  headerStyle: "classic" | "minimal" | "centered" | "overlay" | "glassmorphism";
  footerStyle: "classic" | "minimal" | "detailed" | "centered";
}

export const DEFAULT_THEMES: Theme[] = [
  {
    id: "woven-banaras-default",
    name: "Woven Banaras Default",
    description: "The permanent original design of the Woven Banaras storefront. Elegant ivory backgrounds, deep black accents, and golden borders.",
    colors: {
      luxuryBlack: "#111111",
      luxuryGold: "#C8A96A",
      luxuryGoldLight: "#DFCDA6",
      luxuryCream: "#FAF9F6",
      luxuryGrayDark: "#222222",
      luxuryGrayLight: "#F9F9F9",
      luxuryBorder: "#E5E5E5"
    },
    fonts: {
      sans: '"Helvetica Neue", Arial, "Inter", system-ui, sans-serif',
      serif: '"Georgia", "Cormorant Garamond", serif'
    },
    buttonStyle: "classic-serif",
    cardStyle: "classic-shadow",
    borderRadius: 0,
    iconStyle: "medium",
    headerStyle: "classic",
    footerStyle: "classic"
  },
  {
    id: "royal-banaras-classic",
    name: "Royal Banaras Classic",
    description: "The timeless heritage of Banaras. Elegant ivory, high-contrast dark accents, and rich gold borders.",
    colors: {
      luxuryBlack: "#111111",
      luxuryGold: "#C8A96A",
      luxuryGoldLight: "#DFCDA6",
      luxuryCream: "#FAF9F6",
      luxuryGrayDark: "#222222",
      luxuryGrayLight: "#F9F9F9",
      luxuryBorder: "#E5E5E5"
    },
    fonts: {
      sans: '"Helvetica Neue", Arial, "Inter", system-ui, sans-serif',
      serif: '"Georgia", "Cormorant Garamond", serif'
    },
    buttonStyle: "classic-serif",
    cardStyle: "classic-shadow",
    borderRadius: 0,
    iconStyle: "medium",
    headerStyle: "classic",
    footerStyle: "classic"
  },
  {
    id: "maharaja-heritage",
    name: "Maharaja Heritage",
    description: "Inspired by the royal courts. Rich imperial maroon, warm sand, and antique gold accents.",
    colors: {
      luxuryBlack: "#3D0C11",
      luxuryGold: "#D4AF37",
      luxuryGoldLight: "#E6C280",
      luxuryCream: "#FDFBF7",
      luxuryGrayDark: "#4A151B",
      luxuryGrayLight: "#FAF3EC",
      luxuryBorder: "#EAD5C3"
    },
    fonts: {
      sans: '"Inter", "Helvetica Neue", sans-serif',
      serif: '"Playfair Display", "Georgia", serif'
    },
    buttonStyle: "sharp",
    cardStyle: "royal",
    borderRadius: 4,
    iconStyle: "bold",
    headerStyle: "centered",
    footerStyle: "detailed"
  },
  {
    id: "modern-luxury",
    name: "Modern Luxury",
    description: "A minimal, high-end contemporary aesthetic. Dark slate charcoal, clean pure whites, and bronze gold.",
    colors: {
      luxuryBlack: "#1A1A1A",
      luxuryGold: "#AF9053",
      luxuryGoldLight: "#D1BE9B",
      luxuryCream: "#FAF9F5",
      luxuryGrayDark: "#2B2B2B",
      luxuryGrayLight: "#FFFFFF",
      luxuryBorder: "#E0E0E0"
    },
    fonts: {
      sans: '"Plus Jakarta Sans", "Inter", sans-serif',
      serif: '"Montserrat", "Arial", sans-serif'
    },
    buttonStyle: "rounded",
    cardStyle: "flat-minimal",
    borderRadius: 8,
    iconStyle: "thin",
    headerStyle: "minimal",
    footerStyle: "minimal"
  },
  {
    id: "midnight-black-luxury",
    name: "Midnight Black Luxury",
    description: "A deep, rich dark-mode atmosphere. Coal black surfaces, dark brass bronze, and platinum details.",
    colors: {
      luxuryBlack: "#080808",
      luxuryGold: "#A87C43",
      luxuryGoldLight: "#D4AF37",
      luxuryCream: "#121212",
      luxuryGrayDark: "#1C1C1C",
      luxuryGrayLight: "#1A1A1A",
      luxuryBorder: "#2D2D2D"
    },
    fonts: {
      sans: '"Space Grotesk", "Inter", sans-serif',
      serif: '"Cinzel", "Georgia", serif'
    },
    buttonStyle: "sharp",
    cardStyle: "soft-shadow",
    borderRadius: 2,
    iconStyle: "medium",
    headerStyle: "overlay",
    footerStyle: "centered"
  },
  {
    id: "ivory-gold-premium",
    name: "Ivory Gold Premium",
    description: "A delicate, radiant premium design. Gentle ivory backdrop, champagne gold, and soft tan contours.",
    colors: {
      luxuryBlack: "#1F1E1A",
      luxuryGold: "#D4AF37",
      luxuryGoldLight: "#EAD5C3",
      luxuryCream: "#FAF8F5",
      luxuryGrayDark: "#2D2B24",
      luxuryGrayLight: "#FDFCFA",
      luxuryBorder: "#F0EAE1"
    },
    fonts: {
      sans: '"Outfit", "Inter", sans-serif',
      serif: '"Cormorant Infant", "Georgia", serif'
    },
    buttonStyle: "pill",
    cardStyle: "bordered-shadow",
    borderRadius: 12,
    iconStyle: "gold",
    headerStyle: "glassmorphism",
    footerStyle: "classic"
  }
];

/**
 * Generates runtime CSS string representing the given theme
 */
export function generateThemeStyles(theme: Theme): string {
  const { colors, fonts, borderRadius, buttonStyle, cardStyle, iconStyle, headerStyle, footerStyle } = theme;

  // Set up button style-specific styles
  let btnRadius = `${borderRadius}px`;
  let btnBorder = "1px solid var(--color-luxury-gold)";
  let btnPadding = "10px 20px";
  let btnTransform = "uppercase";
  let btnWeight = "font-bold";
  let btnLetterSpacing = "0.15em";

  if (buttonStyle === "pill") {
    btnRadius = "9999px";
  } else if (buttonStyle === "sharp") {
    btnRadius = "0px";
  } else if (buttonStyle === "outline") {
    btnBorder = "1.5px solid var(--color-luxury-gold)";
  } else if (buttonStyle === "classic-serif") {
    btnTransform = "uppercase";
    btnRadius = "0px";
    btnBorder = "1px solid var(--color-luxury-black)";
  } else if (buttonStyle === "modern") {
    btnRadius = `${Math.max(4, borderRadius)}px`;
    btnBorder = "none";
  }

  // Set up card style-specific variables
  let cardBorder = "1px solid var(--color-luxury-border)";
  let cardShadow = "none";
  let cardHoverShadow = "0 10px 25px -5px rgba(0, 0, 0, 0.08)";
  let cardHoverTransform = "translateY(-4px)";

  if (cardStyle === "sharp-border") {
    cardBorder = "1.5px solid var(--color-luxury-black)";
    cardShadow = "none";
    cardHoverShadow = "none";
    cardHoverTransform = "none";
  } else if (cardStyle === "soft-shadow") {
    cardBorder = "none";
    cardShadow = "0 4px 20px rgba(0, 0, 0, 0.03)";
    cardHoverShadow = "0 12px 30px rgba(0, 0, 0, 0.08)";
  } else if (cardStyle === "bordered-shadow") {
    cardBorder = "1px solid var(--color-luxury-border)";
    cardShadow = "0 2px 8px rgba(0, 0, 0, 0.02)";
    cardHoverShadow = "0 15px 30px rgba(0, 0, 0, 0.06)";
  } else if (cardStyle === "flat-minimal") {
    cardBorder = "1px solid var(--color-luxury-border)";
    cardShadow = "none";
    cardHoverShadow = "none";
    cardHoverTransform = "none";
  } else if (cardStyle === "royal") {
    cardBorder = "3px double var(--color-luxury-gold)";
    cardShadow = "0 4px 12px rgba(168, 124, 67, 0.05)";
    cardHoverShadow = "0 8px 24px rgba(168, 124, 67, 0.12)";
  } else if (cardStyle === "classic-shadow") {
    cardBorder = "1px solid var(--color-luxury-border)";
    cardShadow = "none";
    cardHoverShadow = "0 10px 20px rgba(0,0,0,0.05)";
  }

  // Set up icon style adjustments
  let iconStrokeWidth = "1.5px";
  let iconColor = "var(--color-luxury-black)";
  if (iconStyle === "thin") {
    iconStrokeWidth = "1px";
  } else if (iconStyle === "bold") {
    iconStrokeWidth = "2px";
  } else if (iconStyle === "muted") {
    iconColor = "var(--color-luxury-gold-light)";
  } else if (iconStyle === "gold") {
    iconColor = "var(--color-luxury-gold)";
  }

  // Header specific styles
  let headerBg = "var(--color-luxury-cream)";
  let headerBackdrop = "none";
  let headerBorder = "1px solid var(--color-luxury-border)";
  if (headerStyle === "overlay") {
    headerBg = "transparent";
    headerBorder = "none";
  } else if (headerStyle === "glassmorphism") {
    headerBg = "rgba(255, 255, 255, 0.7)";
    headerBackdrop = "blur(12px)";
    headerBorder = "1px solid rgba(255, 255, 255, 0.3)";
  }

  // Font families selection
  const sansFont = fonts.sans;
  const serifFont = fonts.serif;

  return `
    :root {
      /* Dynamic Theme Override Variables */
      --font-sans-custom: ${sansFont};
      --font-serif-custom: ${serifFont};
      
      --color-luxury-black-custom: ${colors.luxuryBlack};
      --color-luxury-gold-custom: ${colors.luxuryGold};
      --color-luxury-gold-light-custom: ${colors.luxuryGoldLight};
      --color-luxury-cream-custom: ${colors.luxuryCream};
      --color-luxury-gray-dark-custom: ${colors.luxuryGrayDark};
      --color-luxury-gray-light-custom: ${colors.luxuryGrayLight};
      --color-luxury-border-custom: ${colors.luxuryBorder};

      /* Component Specific Tokens */
      --theme-radius: ${borderRadius}px;
      --theme-btn-radius: ${btnRadius};
      --theme-btn-border: ${btnBorder};
      --theme-btn-padding: ${btnPadding};
      --theme-btn-transform: ${btnTransform};
      --theme-btn-weight: ${btnWeight};
      --theme-btn-letter-spacing: ${btnLetterSpacing};

      --theme-card-border: ${cardBorder};
      --theme-card-shadow: ${cardShadow};
      --theme-card-hover-shadow: ${cardHoverShadow};
      --theme-card-hover-transform: ${cardHoverTransform};

      --theme-icon-stroke: ${iconStrokeWidth};
      --theme-icon-color: ${iconColor};

      --theme-header-bg: ${headerBg};
      --theme-header-backdrop: ${headerBackdrop};
      --theme-header-border: ${headerBorder};
    }

    /* Target specific classes across components */
    .theme-button {
      border-radius: var(--theme-btn-radius) !important;
      border: var(--theme-btn-border) !important;
      padding: var(--theme-btn-padding) !important;
      text-transform: var(--theme-btn-transform) !important;
      letter-spacing: var(--theme-btn-letter-spacing) !important;
      transition: all 0.3s ease !important;
    }
    
    .theme-card {
      border: var(--theme-card-border) !important;
      box-shadow: var(--theme-card-shadow) !important;
      border-radius: var(--theme-radius)px !important;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
    }
    
    .theme-card:hover {
      box-shadow: var(--theme-card-hover-shadow) !important;
      transform: var(--theme-card-hover-transform) !important;
    }

    .theme-header {
      background: var(--theme-header-bg) !important;
      backdrop-filter: var(--theme-header-backdrop) !important;
      border-bottom: var(--theme-header-border) !important;
    }

    /* Global Body Font Style Overrides */
    body {
      font-family: var(--font-sans-custom) !important;
      background-color: var(--color-luxury-cream-custom) !important;
    }

    h1, h2, h3, h4, h5, h6 {
      font-family: var(--font-serif-custom) !important;
    }
  `;
}

/**
 * Validates a theme object
 */
export function validateTheme(theme: any): boolean {
  if (!theme || typeof theme !== 'object') return false;
  if (typeof theme.name !== 'string' || !theme.name) return false;
  if (!theme.colors || typeof theme.colors !== 'object') return false;
  
  const requiredColors = ['luxuryBlack', 'luxuryGold', 'luxuryGoldLight', 'luxuryCream', 'luxuryGrayDark', 'luxuryGrayLight', 'luxuryBorder'];
  for (const c of requiredColors) {
    if (typeof theme.colors[c] !== 'string' || !theme.colors[c]) return false;
  }
  
  return true;
}
