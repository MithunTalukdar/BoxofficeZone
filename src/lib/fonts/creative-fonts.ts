// Bundle the editor fonts locally under the family names used by canvas and SVG.
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/oswald/400.css";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/600.css";
import "@fontsource/oswald/700.css";
import "@fontsource/merriweather/400.css";
import "@fontsource/merriweather/700.css";
import "@fontsource/merriweather/900.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800.css";
import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/cinzel/900.css";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";

// Literal family names (with system fallbacks) rather than CSS var() refs —
// these strings need to work both as inline React styles and embedded
// verbatim in a downloadable standalone SVG, which has no access to the
// page's CSS custom properties.
export const CREATIVE_FONT_OPTIONS = [
  { label: "Playfair Display", value: "'Playfair Display', Georgia, serif" },
  { label: "Inter", value: "Inter, sans-serif" },
  { label: "Cormorant Garamond", value: "'Cormorant Garamond', Georgia, serif" },
  { label: "Cinzel", value: "Cinzel, Georgia, serif" },
  { label: "Merriweather", value: "Merriweather, Georgia, serif" },
  { label: "Bebas Neue", value: "'Bebas Neue', sans-serif" },
  { label: "Oswald", value: "Oswald, sans-serif" },
  { label: "Montserrat", value: "Montserrat, sans-serif" },
  { label: "Courier Prime", value: "'Courier Prime', 'Courier New', monospace" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
] as const;
