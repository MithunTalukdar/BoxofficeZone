export type TestimonialTranslations = Record<string, { quote: string }>;

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  location: string;
  image: string;
  quote: string;
  targetLabel: string;
  targetValue: string;
  category: "filmmaker" | "screenwriter" | "organizer";
  iconType: "trophy" | "camera" | "pen" | "clapper" | "document" | "globe";
  rating?: number;
  featured?: boolean;
  isOnHome?: boolean;
  /** Manually-entered quote translations keyed by locale. Missing/empty locale falls back to `quote`. */
  translations?: TestimonialTranslations;
}

export const showCategoryBar = false;

/** Resolves a testimonial's quote for the given locale, falling back to the base English quote. */
export function resolveTestimonialQuote(testimonial: Testimonial, locale: string): string {
  const translated = testimonial.translations?.[locale]?.quote?.trim();
  return translated || testimonial.quote;
}

export const testimonialsData: Testimonial[] = [
  {
    id: "1",
    name: "Marcus Reid",
    role: "Director, Sundance Laureate 2024",
    location: "United States",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "BoxOfficeZone didn't just connect me to Sundance — it changed the trajectory of my entire career. Submitting was so seamless that I focused 100% on my film, not the paperwork. I won the Grand Jury Prize and signed my first studio deal the same week.",
    targetLabel: "Film",
    targetValue: "Echoes of Light (2024) · Sundance Grand Jury Prize",
    category: "filmmaker",
    iconType: "trophy",
    rating: 5,
    featured: true,
    isOnHome: true,
  },
  {
    id: "2",
    name: "Priya Nair",
    role: "Documentary Filmmaker",
    location: "India",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "I submitted to 40 festivals in a single afternoon. Within 6 months, my documentary had screened in 18 countries. Unreal efficiency and reach.",
    targetLabel: "Accolade",
    targetValue: "IDFA Official Selection",
    category: "filmmaker",
    iconType: "camera",
    rating: 5,
    isOnHome: true,
  },
  {
    id: "3",
    name: "David Cho",
    role: "Festival Producer",
    location: "South Korea",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "The event management tools on BoxOfficeZone let us run our entire festival submission pipeline — 3,000 entries handled with zero chaos.",
    targetLabel: "Platform Use",
    targetValue: "Festival Director, BusanIFF",
    category: "organizer",
    iconType: "clapper",
    rating: 5,
    isOnHome: true,
  },
  {
    id: "4",
    name: "Sofia Alcantara",
    role: "Screenwriter",
    location: "Mexico",
    image: "https://images.unsplash.com/photo-1494790108755-2616b612b786?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "I won the Tribeca screenplay contest after submitting through BoxOfficeZone. The automatic deadline reminders alone saved me from missing my shot.",
    targetLabel: "Result",
    targetValue: "Tribeca Screenplay Winner",
    category: "screenwriter",
    iconType: "pen",
    rating: 5,
    isOnHome: true,
  },
  {
    id: "5",
    name: "Elena Rostova",
    role: "Indie Animator",
    location: "Czech Republic",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "As an indie animator, managing festival fees is tough. BOZ's bulk discounts and waiver tracking saved me thousands of dollars this season alone.",
    targetLabel: "Selection",
    targetValue: "Annecy Animated Feature Selection",
    category: "filmmaker",
    iconType: "document",
    rating: 5,
    isOnHome: false,
  },
  {
    id: "6",
    name: "Liam Gallagher",
    role: "London Short Film Fest Director",
    location: "United Kingdom",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "Jury voting used to take weeks of back-and-forth emails. Now, our entire international panel scores submissions inside the BOZ dashboard in real-time.",
    targetLabel: "Efficiency",
    targetValue: "London Shorts Organizer",
    category: "organizer",
    iconType: "trophy",
    rating: 5,
    isOnHome: false,
  },
  {
    id: "7",
    name: "Amina Diop",
    role: "Screenwriter",
    location: "Senegal",
    image: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "Getting constructive feedback from top-tier judges is rare. The written feedback feature on BoxOfficeZone helped me rewrite my third act and secure US representation.",
    targetLabel: "Award",
    targetValue: "Black Star Film Festival Best Script",
    category: "screenwriter",
    iconType: "pen",
    rating: 5,
    isOnHome: false,
  },
  {
    id: "8",
    name: "Yuki Tanaka",
    role: "Narrative Director",
    location: "Japan",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
    quote: "The translation tool automatically formatted my subtitles and submission sheets. I successfully reached European audiences without hiring local distributors.",
    targetLabel: "Global Screening",
    targetValue: "Venice Biennale Nominee",
    category: "filmmaker",
    iconType: "globe",
    rating: 5,
    isOnHome: false,
  },
];
