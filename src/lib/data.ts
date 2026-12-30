export type CategoryDeadline = {
  // The underlying FestivalDeadline's id — lets checkout tell the server
  // exactly which round was picked, so it can price by (category, deadline)
  // instead of trusting the client's own price. Absent for mock/demo data.
  id?: string;
  label: string;
  date: string;
  fee: string;
  subPrices?: {
    label: string;
    fee: string;
  }[];
};

export type CategoryEligibility = {
  runtimeType?: "under" | "over" | "between" | string;
  runtimeValue?: string;
  runtimeMax?: string;
  projectOriginCity?: string;
  projectOriginState?: string;
  projectOriginCountry?: string;
  projectTypes?: string[];
  completionDate?: string;
};

export type FestivalCategory = {
  id?: string;
  name: string;
  description?: string;
  deadlinesTitle?: string;
  deadlines?: CategoryDeadline[];
  /** Whether a submitter must enter a password to submit here — never the
   * password itself, which stays server-side (see /api/v1/submissions). */
  hasPassword?: boolean;
  /** Student Project Only — only student creators (with an institute ID card) may submit. */
  studentOnly?: boolean;
  eligibility?: CategoryEligibility;
};

export type FestivalAward = {
  title: string;
  description: string;
  icon?: string;
};

export type FestivalAttachment = {
  title: string;
  description?: string;
  url: string;
  fileSize?: string;
  fileType?: string;
};

export type FestivalResult = {
  edition?: string;
  image: string;
  title: string;
  description: string;
  selections?: number;
  awards?: number;
  downloadUrl?: string;
  attachments?: FestivalAttachment[];
};

export type FestivalReview = {
  name: string;
  rating: number; // 1–5
  text: string;
  date: string;
  avatar?: string;
  // Keyed by the admin-configured ReviewCriterion.key that was active when
  // this review was submitted — see /api/v1/review-criteria.
  subRatings?: Record<string, number>;
  response?: string;
  responseDate?: string;
  visibility?: "public" | "private" | "anonymous";
};

export type Organizer = {
  name: string;
  designation: string;
  image?: string;
};

export type FestivalSponsor = {
  title?: string;
  logo: string;
};

export type SocialLink = {
  platform: "Twitter" | "Facebook" | "Instagram" | "YouTube" | "LinkedIn" | "Website" | "Pinterest" | "Vimeo" | "Threads" | "X" | "Snapchat" | "Reddit";
  url: string;
};

export type StatusUpdate = {
  date: string;
  text: string;
  type?: "info" | "success" | "warning";
};

export type FestivalRule = {
  title: string;
  description: string;
};

export type FestivalVenue = {
  name: string;
  address?: string;
  mapUrl?: string;
};

export type FestivalProspective = {
  attendance?: string;
  submissions?: string;
  projectsSelected?: string;
  awardsPresented?: string;
  prizeAmount?: string;
  venues?: string;
};

export type FestivalAccreditation = {
  title: string;
  subtitle?: string;
  logo?: string;
  accentFrom?: string;
  accentTo?: string;
};

export type Festival = {
  id: number | string;
  name: string;
  isOnline?: boolean;
  shortDescription?: string;
  promoVideo?: string;
  externalScreening?:boolean;
  location: string;
  category: string;
  deadline: string;
  openDate: string;
  badge: string;
  badgeColor: string;
  image: string;
  logo: string;
  tags: string[];
  daysLeft?: number;
  accrredited?: boolean;
  yearsRunning: number;
  membership: "Free" | "Pro" | "Premium";
  eventTypes: string[];
  eventDate: string;
  nextDeadline: string;
  isOnHome?: boolean;
  isSponsored: boolean;
  isOnSponsoredGrid?: boolean;
  onHero?: boolean;
  hasTickets: boolean;
  // Bare ISO currency code (e.g. "INR") the organizer set for this festival's
  // tickets/submission fees — see src/lib/currency.ts.
  currency?: string;
  submissionDeadlinePassed?: boolean;
  submissionState?: "open" | "soon" | "closed";
  // Owning organizer's user id — lets the public festival page tell whether
  // the current viewer is this festival's own organizer.
  organizerId?: string;
  // Whether the festival's event dates have already begun.
  eventHasStarted?: boolean;
  votingStartAt?: string;
  votingEndAt?: string;
  showVoting?: boolean;
  acceptDonation?: boolean;
  creatorCouponCode?: string;
  creatorCouponDiscount?: number;
  buyerCouponCode?: string;
  buyerCouponDiscount?: number;
  isVerified?: boolean;
  fromTime?: string;
  toTime?: string;
  timezone?: string;
  language?: string;
  // ── Detail page fields ────────────────────────────────────────
  slug?: string;
  description?: string;
  submissionDate?: string;
  notificationDate?: string;
  publishDate?: string;
  // Festival-level submission deadlines (Early Bird / Regular / Late / …), in
  // the order the organizer set them. Populated from FestivalDeadline rows.
  deadlines?: { label: string; date: string }[];
  categories?: FestivalCategory[];
  eventYear?: string;
  result?: FestivalResult;
  prospective?: FestivalProspective;
  attachmentsLabel?: string;
  attachments?: FestivalAttachment[];
  accreditations?: FestivalAccreditation[];
  awards?: FestivalAward[];
  awardsDescription?: string;
  rules?: FestivalRule[];
  rulesDescription?: string;
  gallery?: string[];
  /** Gallery images shown up front (organizer's picks, else the first 4). */
  galleryFeatured?: string[];
  reviews?: FestivalReview[];
  socialLinks?: SocialLink[];
  phone?: string;
  email?: string;
  address?: string;
  website?: string;
  companyName?: string;
  companyRegistrationNumber?: string;
  venueName?: string;
  venueMapUrl?: string;
  venueAddress?: string;
  venues?: FestivalVenue[];
  organizers?: Organizer[];
  sponsors?: FestivalSponsor[];
  news?: ProjectNews[];
  statusUpdates?: StatusUpdate[];
};

export type ProjectCredit = {
  role: string;
  name: string;
};

export type ProjectAward = {
  festival: string;
  category: string;
  year: string;
  type: "won" | "nominated" | "official-selection";
  country?: string;
  place?: string;
  date?: string;
};

export type ProjectSpec = {
  label: string;
  value: string;
};

export type ProjectNews = {
  title: string;
  source: string;
  url: string;
  date: string;
  imageUrl?: string;
};

export type ProjectAttachment = {
  title: string;
  url: string;
  fileSize?: string;
  fileType?: string;
};


export type Project = {
  id: number | string;
  creatorId?: string; // real DB user id, used for ownership checks on live (non-mock) projects
  title: string;
  coverImage: string;
  creatorName: string;
  category: string;
  projectType: string;
  // badge: string;
  // badgeColor: string;
  isVerified: boolean;
  membership: "Free" | "Pro" | "Premium";
  duration: string;
  language: string;
  country: string;
  city?: string;
  tags: string[];
  description?: string;
  isSponsored: boolean;
  isOnHome?: boolean;
  // ── Detail page fields ────────────────────────────────────────
  slug?: string;
  about?: string;
  titleOriginal?: string;
  hasOriginalTitle?: boolean;
  showOriginalTitle?: boolean;
  synopsisOriginal?: string;
  hasOriginalSynopsis?: boolean;
  showOriginalSynopsis?: boolean;
  creatorAvatar?: string;
  creatorBio?: string;
  creatorDesignation?: string;
  creatorPlace?: string;
  directedBy?: string;
  producedBy?: string;
  // submittedBy?: string;
  completionYear?: string;
  aspectRatio?: string;
  colorGrading?: string;
  soundMix?: string;
  format?: string;
  credits?: ProjectCredit[];
  specs?: ProjectSpec[];
  awards?: ProjectAward[];
  gallery?: string[];
  previewType?: "video" | "photo";
  mainProjectUrl?: string;
  filePrivacy?: "public" | "private" | "festival" | "password";
  downloadPermission?: "request" | "allow";
  // Server-resolved for the current viewer — see resolveProjectFileAccess.
  // Undefined (mock/legacy projects) behaves like "granted".
  fileAccess?: "granted" | "password_required" | "denied";
  trailerUrl?: string;
  trailerType?: "video" | "photo";
  trailerTitle?: string;
  news?: ProjectNews[];
  attachments?: ProjectAttachment[];
  projectWebsite?: string;
  socialLinks?: SocialLink[];
  // ── creator profile link ────────────────────────────────────
  creatorUsername?: string; // links to /creators/[username]
};

export const festivalSponsoredLogos = [
  { name: "Tribeca", logo: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "SXSW", logo: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "BFI London", logo: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "Venice", logo: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "TIFF", logo: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "AFI Fest", logo: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "Berlinale", logo: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "Sundance", logo: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "Cannes", logo: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "Busan", logo: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "Rotterdam", logo: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=200&h=200&q=80" },
  { name: "HollyShorts", logo: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=200&h=200&q=80" },
];

export const projectSponsoredLogos = [
  {
    name: "Ilya Maksimov",
    title: "The Soul Conductor",
    logo: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Denis Shably",
    title: "U YEN",
    logo: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Alexey Krupnik",
    title: "Austin",
    logo: "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Aleksandr Galibin",
    title: "My Little Sister",
    logo: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Aksinya Gog",
    title: "Fedor's Journey",
    logo: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Vladimir Kvetnoy",
    title: "Wishbutton",
    logo: "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "John Smith",
    title: "The Last Dawn",
    logo: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Maria Garcia",
    title: "Urban Nights",
    logo: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Alex Chen",
    title: "Cosmic Journey",
    logo: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Emma Wilson",
    title: "Silent Reflections",
    logo: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Lucas Rodriguez",
    title: "Hearts Collide",
    logo: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?auto=format&fit=crop&w=400&h=560&q=80",
  },
  {
    name: "Sophie Laurent",
    title: "Code Red",
    logo: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=400&h=560&q=80",
  },
];

export const festivalData: Festival[] = [
  {
    id: 1,
    name: "Tribeca Film Festival",
    location: "New York, USA",
    category: "Feature Film",
    deadline: "Jun 15, 2026",
    openDate: "Apr 1, 2026",
    badge: "NEW",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Drama", "Documentary"],
    accrredited: true,
    yearsRunning: 23,
    membership: "Premium",
    eventTypes: ["Film Festival"],
    eventDate: "Jun 5-16, 2026",
    nextDeadline: "Jun 15, 2026",
    isSponsored: true,
    hasTickets: true,
    creatorCouponCode: "TRIBECA25",
    creatorCouponDiscount: 25,
    buyerCouponCode: "TRIBBUY20",
    buyerCouponDiscount: 20,
    isOnSponsoredGrid: true,
    isVerified: true,
    isOnHome: true,
    onHero: true,
    fromTime: "10 AM",
    toTime: "7 PM",
    timezone: "EST",
    language: "English",
    venues: [
      {
        name: "Spring Studios",
        address: "50 Varick St, Tribeca, New York",
        mapUrl: "https://maps.google.com/maps?q=Spring+Studios,+50+Varick+St,+New+York,+NY&output=embed",
      },
      {
        name: "SVA Theatre",
        address: "333 W 23rd St, Chelsea, New York",
        mapUrl: "https://maps.google.com/maps?q=SVA+Theatre,+333+W+23rd+St,+New+York,+NY&output=embed",
      },
      {
        name: "Bow Tie Cinemas Chelsea",
        address: "260 W 23rd St, Chelsea, New York",
        mapUrl: "https://maps.google.com/maps?q=Cinepolis+Chelsea,+260+W+23rd+St,+New+York,+NY&output=embed",
      },
    ],
  },
  {
    id: 2,
    name: "Cannes Short Film Corner",
    location: "Cannes, France",
    category: "Short Film",
    deadline: "May 30, 2026",
    openDate: "Mar 15, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Short", "Animation"],
    yearsRunning: 77,
    membership: "Pro",
    eventTypes: ["Film Festival"],
    eventDate: "May 14-25, 2026",
    nextDeadline: "May 30, 2026",
    isSponsored: false,
    hasTickets: true,
    creatorCouponCode: "CANNES20",
    creatorCouponDiscount: 20,
    buyerCouponCode: "CANNBUY10",
    buyerCouponDiscount: 10,
    isVerified: true,
    isOnHome: true,
    isOnSponsoredGrid: true,
    onHero: true,
    fromTime: "9 AM",
    toTime: "6 PM",
    timezone: "GMT",
    language: "French",
    categories: [
      {
        name: "Short Film (Under 45 minutes)",
        deadlinesTitle: "Deadlines & Rates",
        deadlines: [
          {
            label: "Early Bird Deadline",
            date: "Apr 15, 2026",
            fee: "$30.00",
            subPrices: [
              { label: "Premium", fee: "$20.00" },
              { label: "Pro", fee: "$25.00" },
              { label: "Student", fee: "$15.00" }
            ]
          },
          {
            label: "Regular Deadline",
            date: "May 15, 2026",
            fee: "$45.00",
            subPrices: [
              { label: "Premium", fee: "$30.00" },
              { label: "Pro", fee: "$35.00" },
              { label: "Student", fee: "$20.00" }
            ]
          },
          {
            label: "Late Deadline",
            date: "May 25, 2026",
            fee: "$55.00",
            subPrices: [
              { label: "Premium", fee: "$40.00" },
              { label: "Pro", fee: "$45.00" },
              { label: "Student", fee: "$30.00" }
            ]
          },
          {
            label: "Final Deadline",
            date: "May 30, 2026",
            fee: "$65.00",
            subPrices: [
              { label: "Premium", fee: "$50.00" },
              { label: "Pro", fee: "$55.00" },
              { label: "Student", fee: "$40.00" }
            ]
          }
        ]
      },
      {
        name: "Student Short Film",
        deadlinesTitle: "Deadlines & Rates",
        deadlines: [
          {
            label: "Early Bird Deadline",
            date: "Apr 15, 2026",
            fee: "$15.00",
            subPrices: [
              { label: "Premium", fee: "$10.00" },
              { label: "Pro", fee: "$12.00" },
              { label: "Student", fee: "$8.00" }
            ]
          },
          {
            label: "Regular Deadline",
            date: "May 15, 2026",
            fee: "$25.00",
            subPrices: [
              { label: "Premium", fee: "$15.00" },
              { label: "Pro", fee: "$20.00" },
              { label: "Student", fee: "$10.00" }
            ]
          },
          {
            label: "Late Deadline",
            date: "May 25, 2026",
            fee: "$35.00",
            subPrices: [
              { label: "Premium", fee: "$25.00" },
              { label: "Pro", fee: "$30.00" },
              { label: "Student", fee: "$18.00" }
            ]
          },
          {
            label: "Final Deadline",
            date: "May 30, 2026",
            fee: "$45.00",
            subPrices: [
              { label: "Premium", fee: "$35.00" },
              { label: "Pro", fee: "$40.00" },
              { label: "Student", fee: "$25.00" }
            ]
          }
        ]
      }
    ],
  },
  {
    id: 3,
    name: "SXSW Film Festival",
    location: "Austin, USA",
    category: "All Categories",
    deadline: "Jul 20, 2026",
    openDate: "May 1, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Music", "Narrative"],
    accrredited: true,
    yearsRunning: 38,
    membership: "Premium",
    eventTypes: ["Film Festival", "Music Festival"],
    eventDate: "Mar 13-21, 2026",
    nextDeadline: "Jul 20, 2026",
    isSponsored: true,
    hasTickets: true,
    creatorCouponCode: "SXSW25",
    creatorCouponDiscount: 25,
    buyerCouponCode: "SXSWBUY15",
    buyerCouponDiscount: 15,
    isVerified: true,
    fromTime: "11 AM",
    isOnSponsoredGrid: true,
    onHero: true,
    isOnHome: true,
    toTime: "8 PM",
    timezone: "CST",
    language: "English",
  },
  {
    id: 4,
    name: "Rotterdam IFF",
    location: "Rotterdam, Netherlands",
    category: "International",
    deadline: "Aug 5, 2026",
    openDate: "Jun 10, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["World Cinema", "Experimental"],
    yearsRunning: 53,
    membership: "Pro",
    eventTypes: ["Film Festival"],
    eventDate: "Jan 22-Feb 2, 2026",
    nextDeadline: "Aug 5, 2026",
    isSponsored: false,
    hasTickets: false,
    creatorCouponCode: "ROTTERDAM30",
    creatorCouponDiscount: 30,
    buyerCouponCode: "ROTTBUY25",
    buyerCouponDiscount: 25,
    isOnSponsoredGrid: true,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "6 PM",
    timezone: "CET",
    language: "German",
  },
  {
    id: 5,
    name: "BFI London Film Festival",
    location: "London, UK",
    category: "Feature Film",
    deadline: "Aug 30, 2026",
    openDate: "May 20, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Drama", "Thriller"],
    accrredited: true,
    yearsRunning: 69,
    membership: "Premium",
    eventTypes: ["Film Festival"],
    eventDate: "Oct 9-20, 2026",
    nextDeadline: "Aug 30, 2026",
    isSponsored: true,
    hasTickets: true,
    creatorCouponCode: "BFILONDON25",
    creatorCouponDiscount: 25,
    buyerCouponCode: "BFIBUY15",
    buyerCouponDiscount: 15,
    isOnSponsoredGrid: true,
    isVerified: true,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "7 PM",
    timezone: "BST",
    language: "English",
  },
  {
    id: 6,
    name: "HollyShorts Film Festival",
    location: "Hollywood, USA",
    category: "Short Film",
    deadline: "Sep 10, 2026",
    openDate: "Jul 1, 2026",
    badge: "NEW",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Short", "Indie"],
    yearsRunning: 20,
    membership: "Pro",
    eventTypes: ["Film Festival"],
    eventDate: "Aug 7-10, 2026",
    nextDeadline: "Sep 10, 2026",
    isSponsored: false,
    hasTickets: true,
    creatorCouponCode: "HOLLY15",
    creatorCouponDiscount: 15,
    buyerCouponCode: "HOLLYBUY10",
    buyerCouponDiscount: 10,
    isOnSponsoredGrid: true,
    isOnHome: true,
    fromTime: "2 PM",
    toTime: "10 PM",
    timezone: "PST",
    language: "English",
  },
  {
    id: 7,
    name: "Venice Film Festival",
    location: "Venice, Italy",
    category: "Feature Film",
    deadline: "Sep 10, 2026",
    openDate: "Jul 1, 2026",
    badge: "SOON",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Art House", "International"],
    daysLeft: 62,
    accrredited: true,
    yearsRunning: 81,
    membership: "Premium",
    eventTypes: ["Film Festival"],
    eventDate: "Aug 27-Sep 6, 2026",
    nextDeadline: "Sep 10, 2026",
    isSponsored: true,
    hasTickets: false,
    isVerified: true,
    isOnHome: true,
    fromTime: "9 AM",
    isOnSponsoredGrid: true,
    toTime: "9 PM",
    timezone: "CET",
    language: "Spanish",
  },
  {
    id: 8,
    name: "Toronto International Film Festival",
    location: "Toronto, Canada",
    category: "All Categories",
    deadline: "Sep 25, 2026",
    openDate: "Jul 15, 2026",
    badge: "SOON",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Feature", "Documentary"],
    daysLeft: 77,
    accrredited: true,
    yearsRunning: 48,
    membership: "Premium",
    eventTypes: ["Film Festival"],
    eventDate: "Sep 5-15, 2026",
    nextDeadline: "Sep 25, 2026",
    isSponsored: true,
    isOnSponsoredGrid: true,
    hasTickets: true,
    isVerified: true,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "8 PM",
    timezone: "EST",
    language: "English",
  },
  {
    id: 9,
    name: "Sundance Film Festival",
    location: "Park City, USA",
    category: "Feature Film",
    deadline: "Oct 5, 2026",
    openDate: "Aug 1, 2026",
    badge: "SOON",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Indie", "Narrative"],
    daysLeft: 87,
    yearsRunning: 41,
    membership: "Pro",
    eventTypes: ["Film Festival"],
    eventDate: "Jan 23-Feb 2, 2026",
    nextDeadline: "Oct 5, 2026",
    isSponsored: false,
    hasTickets: true,
    isOnSponsoredGrid: true,
    isOnHome: true,
    fromTime: "9 AM",
    toTime: "9 PM",
    timezone: "MST",
    language: "English",
  },
  {
    id: 10,
    name: "Busan International Film Festival",
    location: "Busan, South Korea",
    category: "Asian Cinema",
    deadline: "Oct 20, 2026",
    openDate: "Aug 10, 2026",
    badge: "SOON",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    image: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Asian", "World Cinema"],
    daysLeft: 102,
    yearsRunning: 28,
    membership: "Pro",
    eventTypes: ["Film Festival"],
    eventDate: "Oct 2-11, 2026",
    nextDeadline: "Oct 20, 2026",
    isOnSponsoredGrid: true,
    isSponsored: false,
    hasTickets: true,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "6 PM",
    timezone: "KST",
    language: "Japanese",
  },
  {
    id: 11,
    name: "AFI Fest",
    location: "Los Angeles, USA",
    category: "Feature Film",
    deadline: "Nov 1, 2026",
    openDate: "Sep 1, 2026",
    badge: "SOON",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    image: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Hollywood", "Premiere"],
    daysLeft: 114,
    accrredited: true,
    yearsRunning: 34,
    membership: "Premium",
    eventTypes: ["Film Festival"],
    eventDate: "Nov 11-19, 2026",
    nextDeadline: "Nov 1, 2026",
    isSponsored: true,
    isOnSponsoredGrid: true,
    hasTickets: true,
    isOnHome: true,
    fromTime: "12 PM",
    toTime: "9 PM",
    timezone: "PST",
    language: "English",
  },
  {
    id: 12,
    name: "Berlinale",
    location: "Berlin, Germany",
    category: "International",
    deadline: "Nov 15, 2026",
    openDate: "Sep 10, 2026",
    badge: "SOON",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    image: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["European", "Art Film"],
    daysLeft: 128,
    accrredited: true,
    yearsRunning: 74,
    membership: "Premium",
    eventTypes: ["Film Festival"],
    eventDate: "Feb 12-22, 2026",
    nextDeadline: "Nov 15, 2026",
    isSponsored: false,
    isOnSponsoredGrid: true,
    hasTickets: true,
    isVerified: true,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "7 PM",
    timezone: "CET",
    language: "German",
  },
  {
    id: 13,
    name: "Nashville Screenplay Awards",
    location: "Nashville, USA",
    category: "Screenplay",
    deadline: "Jul 10, 2026",
    openDate: "Apr 15, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Screenplay", "Drama"],
    yearsRunning: 12,
    membership: "Pro",
    eventTypes: ["Screenwriting Contest"],
    eventDate: "Jul 20-22, 2026",
    nextDeadline: "Jul 10, 2026",
    isSponsored: false,
    hasTickets: false,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "5 PM",
    timezone: "CST",
    language: "English",
  },
  {
    id: 14,
    name: "Global Photography Expo",
    location: "Tokyo, Japan",
    category: "Photography",
    deadline: "Aug 1, 2026",
    openDate: "May 20, 2026",
    badge: "NEW",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Photography", "Fine Art"],
    yearsRunning: 8,
    membership: "Pro",
    eventTypes: ["Photography Contest"],
    eventDate: "Sep 5-12, 2026",
    nextDeadline: "Aug 1, 2026",
    isSponsored: false,
    hasTickets: true,
    isOnHome: true,
    fromTime: "9 AM",
    toTime: "5 PM",
    timezone: "JST",
    language: "Japanese",
  },
  {
    id: 15,
    name: "Digital Creators Online Fest",
    location: "Online",
    category: "Web / New Media",
    deadline: "Jun 28, 2026",
    openDate: "Apr 10, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Online", "Web"],
    yearsRunning: 5,
    membership: "Pro",
    eventTypes: ["Online Festival"],
    eventDate: "Jul 1-15, 2026",
    nextDeadline: "Jun 28, 2026",
    isSponsored: false,
    hasTickets: false,
    isOnHome: true,
    fromTime: "10 AM",
    toTime: "7 PM",
    timezone: "GMT",
    language: "French",
  },
  {
    id: 16,
    name: "London Dance Festival",
    location: "London, UK",
    category: "Dance",
    deadline: "Jul 25, 2026",
    openDate: "May 5, 2026",
    badge: "OPEN",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=400&h=220&q=80",
    logo: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=80&h=80&q=80",
    tags: ["Dance", "Performance"],
    yearsRunning: 15,
    membership: "Premium",
    eventTypes: ["Dance Contest"],
    eventDate: "Aug 10-18, 2026",
    nextDeadline: "Jul 25, 2026",
    isSponsored: false,
    hasTickets: true,
    isVerified: true,
    isOnHome: true,
    fromTime: "11 AM",
    toTime: "8 PM",
    timezone: "BST",
    language: "English",
  },
];

export const buyAndSellData: Festival[] = festivalData;

export const projectData: Project[] = [
  {
    id: 1,
    title: "The Last Dawn",
    coverImage: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "John Smith",
    category: "Feature Film",
    projectType: "Film",
    // badge: "NEW",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "98 mins",
    language: "English",
    country: "USA",
    tags: ["Drama", "Indie"],
    isSponsored: true,
    isOnHome: true,
  },
  {
    id: 2,
    title: "Urban Nights",
    coverImage: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Marco Ferreira",
    category: "Short Film",
    projectType: "Film",
    // badge: "OPEN",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Pro",
    duration: "22 mins",
    language: "Portuguese",
    country: "Portugal",
    tags: ["Drama", "City Life"],
    isSponsored: false,
    isOnHome: true,
    creatorUsername: "marco-ferreira",
  },
  {
    id: 3,
    title: "Cosmic Journey",
    coverImage: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Aria Chen",
    category: "Animation",
    projectType: "Film",
    // badge: "NEW",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "45 mins",
    language: "Mandarin",
    country: "China",
    tags: ["Science Fiction", "Animation"],
    isSponsored: true,
    isOnHome: true,
    creatorUsername: "aria-chen",
  },
  {
    id: 4,
    title: "Silent Reflections",
    coverImage: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Emma Wilson",
    category: "Documentary",
    projectType: "Film",
    // badge: "OPEN",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: false,
    membership: "Pro",
    duration: "62 mins",
    language: "English",
    country: "Canada",
    tags: ["Documentary", "Nature"],
    isSponsored: true,
    isOnHome: true,
  },
  {
    id: 5,
    title: "Hearts Collide",
    coverImage: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Lucas Rodriguez",
    category: "Feature Film",
    projectType: "Film",
    // badge: "OPEN",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "118 mins",
    language: "Portuguese",
    country: "Brazil",
    tags: ["Romance", "Drama"],
    isSponsored: true,
    isOnHome: true,
  },
  {
    id: 6,
    title: "Code Red",
    coverImage: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Sophie Laurent",
    category: "Thriller",
    projectType: "Film",
    // badge: "NEW",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Pro",
    duration: "108 mins",
    language: "French",
    country: "France",
    tags: ["Thriller", "Action"],
    isSponsored: true,
    isOnHome: true,
  },
  {
    id: 7,
    title: "Echoes of Tomorrow",
    coverImage: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Marco Rossi",
    category: "Science Fiction",
    projectType: "Film",
    // badge: "SOON",
    // badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "160 mins",
    language: "Italian",
    country: "Italy",
    tags: ["Sci-Fi", "Adventure"],
    isSponsored: true,
  },
  {
    id: 8,
    title: "Mountain's Call",
    coverImage: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Kiwi Productions",
    category: "Adventure",
    projectType: "Film",
    // badge: "SOON",
    // badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "95 mins",
    language: "English",
    country: "New Zealand",
    tags: ["Adventure", "Nature"],
    isSponsored: true,
  },
  {
    id: 9,
    title: "Neon Nights",
    coverImage: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Tokyo Creative",
    category: "Music Video",
    projectType: "Music",
    // badge: "SOON",
    // badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    isVerified: false,
    membership: "Pro",
    duration: "5 mins",
    language: "Japanese",
    country: "Japan",
    tags: ["Music", "Art"],
    isSponsored: true,
  },
  {
    id: 10,
    title: "Breaking Point",
    coverImage: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Berlin Studios",
    category: "Drama",
    projectType: "Drama",
    // badge: "SOON",
    // badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    isVerified: true,
    membership: "Pro",
    duration: "124 mins",
    language: "German",
    country: "Germany",
    tags: ["Drama", "Thriller"],
    isSponsored: true,
  },
  {
    id: 11,
    title: "The Last Frame",
    coverImage: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Stockholm Films",
    category: "Short Film",
    projectType: "Script",
    // badge: "SOON",
    // badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "22 mins",
    language: "Swedish",
    country: "Sweden",
    tags: ["Drama", "Indie"],
    isSponsored: true,
  },
  {
    id: 12,
    title: "Digital Dreams",
    coverImage: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Seoul Digital",
    category: "Animation",
    projectType: "Workshop/Masterclass",
    // badge: "NEW",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Pro",
    duration: "68 mins",
    language: "Korean",
    country: "South Korea",
    tags: ["Animation", "Sci-Fi"],
    isSponsored: false,
  },
  {
    id: 13,
    title: "Rising Tide",
    coverImage: "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Mumbai Productions",
    category: "Feature Film",
    projectType: "Film",
    // badge: "OPEN",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: false,
    membership: "Pro",
    duration: "185 mins",
    language: "Hindi",
    country: "India",
    tags: ["Drama", "Social"],
    isSponsored: false,
  },
  {
    id: 14,
    title: "Quantum Leap",
    coverImage: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Toronto Tech",
    category: "Documentary",
    projectType: "Film",
    // badge: "NEW",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "85 mins",
    language: "English",
    country: "Canada",
    tags: ["Science", "Documentary"],
    isSponsored: true,
  },
  {
    id: 15,
    title: "Passion & Fire",
    coverImage: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Buenos Aires Films",
    category: "Drama",
    projectType: "Dance",
    // badge: "OPEN",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Pro",
    duration: "128 mins",
    language: "Spanish",
    country: "Argentina",
    tags: ["Drama", "Romance"],
    isSponsored: false,
  },
  {
    id: 16,
    title: "Unseen Truths",
    coverImage: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=400&h=220&q=80",
    creatorName: "Istanbul Productions",
    category: "Documentary",
    projectType: "Art & Craft",
    // badge: "NEW",
    // badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    isVerified: true,
    membership: "Premium",
    duration: "95 mins",
    language: "Turkish",
    country: "Turkey",
    tags: ["Documentary", "Investigation"],
    isSponsored: true,
  },
];

/* ── Inject detailed dummy data for single project pages ── */
projectData.forEach((proj) => {
  if (!proj.slug) {
    proj.slug = proj.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }

  if (!proj.previewType) {
    if (proj.id === 1) {
      proj.previewType = "video";
      proj.mainProjectUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4";
    } else if (proj.id === 2) {
      proj.previewType = "photo";
      proj.mainProjectUrl = "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80";
    } else if (proj.id === 3) {
      proj.previewType = "video";
      proj.mainProjectUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4";
    } else if (proj.id === 4) {
      proj.previewType = "photo";
      proj.mainProjectUrl = "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80";
    }
  }

  if (!proj.trailerUrl) {
    if (Number(proj.id) % 2 === 1) {
      proj.trailerUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
    } else {
      proj.trailerUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4";
    }
  }

  if (!proj.trailerType) {
    proj.trailerType = proj.id === 2 ? "photo" : "video";
  }

  if (!proj.trailerTitle) {
    proj.trailerTitle = proj.id === 1 ? "DEMO" : proj.id === 2 ? "Behind The Scenes" : proj.id === 3 ? "Promo Clip" : "Official Trailer";
  }

  if (!proj.about) {
    proj.about = `${proj.title} is a compelling ${proj.category.toLowerCase()} that takes audiences on an unforgettable journey. ${proj.creatorName} crafts a deeply personal and visually stunning narrative that challenges conventions and celebrates the human spirit. The film draws from real-world inspirations to create a story that resonates universally, exploring themes of identity, perseverance, and connection in a world that is rapidly changing. The project represents years of dedication and artistic vision, bringing together a talented cast and crew from around the globe to create something truly extraordinary.`;
  }

  if (!proj.directedBy) proj.directedBy = proj.creatorName;
  if (!proj.producedBy) proj.producedBy = `${proj.creatorName} Productions`;
  // if (!proj.submittedBy) proj.submittedBy = proj.creatorName;
  if (!proj.completionYear) proj.completionYear = "2025";
  if (!proj.aspectRatio) proj.aspectRatio = "2.39:1 (Cinemascope)";
  if (!proj.colorGrading) proj.colorGrading = "DCI-P3 Color Space";
  if (!proj.soundMix) proj.soundMix = "Dolby Atmos";
  if (!proj.format) proj.format = "4K Digital (UHD)";

  if (!proj.creatorAvatar) {
    const avatarSeeds: Record<string, string> = {
      "John Smith": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80",
      "Maria Garcia": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&h=150&q=80",
      "Alex Chen": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
      "Emma Wilson": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150&q=80",
      "Lucas Rodriguez": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&h=150&q=80",
      "Sophie Laurent": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&h=150&q=80",
    };
    proj.creatorAvatar = avatarSeeds[proj.creatorName] ?? `https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&h=150&q=80`;
  }

  if (!proj.creatorBio) {
    proj.creatorBio = `${proj.creatorName} is an award-winning filmmaker and storyteller based in ${proj.country}. With a career spanning over a decade, they have developed a distinctive voice that blends striking visual language with intimate human narratives. Their work has been recognized at major international film festivals and has garnered critical acclaim for its originality and emotional depth. ${proj.creatorName} continues to push the boundaries of cinematic storytelling through deeply personal projects that resonate with audiences worldwide. They are passionate about the intersection of art and technology, and they actively mentor emerging filmmakers through various industry programs.`;
  }

  if (!proj.creatorDesignation) {
    proj.creatorDesignation = proj.category === "Documentary"
      ? "Documentary Filmmaker & Director"
      : proj.category === "Animation"
        ? "Animator & Creative Director"
        : proj.category === "Short Film"
          ? "Filmmaker & Short Film Director"
          : "Film Director & Producer";
  }

  if (!proj.creatorPlace) {
    proj.creatorPlace = "New York, USA";
  }



  if (!proj.credits) {
    proj.credits = [
      { role: "Director", name: proj.creatorName },
      { role: "Producer", name: `${proj.creatorName} Productions` },
      { role: "Cinematographer", name: "James Holloway" },
      { role: "Editor", name: "Anna Kim" },
      { role: "Original Score", name: "Marco Bellini" },
      { role: "Sound Design", name: "Leila Torres" },
      { role: "Production Designer", name: "David Park" },
      { role: "Costume Designer", name: "Eva Richter" },
      { role: "Visual Effects", name: "Pixel Storm VFX" },
      { role: "Executive Producer", name: "Global Cinema Partners" },
    ];
  }

  if (!proj.specs) {
    proj.specs = [
      { label: "Format", value: proj.format ?? "4K Digital (UHD)" },
      { label: "Aspect Ratio", value: proj.aspectRatio ?? "2.39:1" },
      { label: "Runtime", value: proj.duration },
      { label: "Language", value: proj.language },
      { label: "Country", value: proj.country },
      { label: "Completion Year", value: proj.completionYear ?? "2025" },
      { label: "Sound Mix", value: proj.soundMix ?? "Dolby Atmos" },
      { label: "Color", value: proj.colorGrading ?? "DCI-P3 Color Space" },
      { label: "Category", value: proj.category },
    ];
  }

  if (!proj.awards) {
    if (proj.isVerified && proj.membership === "Premium") {
      proj.awards = [
        { festival: "Tribeca Film Festival", category: "Best Feature Film", year: "2024", type: "won", country: "USA", place: "New York, NY", date: "Jun 12, 2024" },
        { festival: "SXSW", category: "Jury Award — Excellence in Storytelling", year: "2024", type: "won", country: "USA", place: "Austin, TX", date: "Mar 18, 2024" },
        { festival: "Cannes Short Film Corner", category: "Official Selection", year: "2024", type: "official-selection", country: "France", place: "Cannes", date: "May 22, 2024" },
        { festival: "BFI London Film Festival", category: "Best International Film", year: "2023", type: "nominated", country: "UK", place: "London", date: "Oct 14, 2023" },
      ];
    } else if (proj.isVerified) {
      proj.awards = [
        { festival: "Sundance Film Festival", category: "Official Selection", year: "2024", type: "official-selection", country: "USA", place: "Park City, UT", date: "Jan 27, 2024" },
        { festival: "TIFF", category: "Best Emerging Director", year: "2024", type: "nominated", country: "Canada", place: "Toronto", date: "Sep 8, 2024" },
      ];
    } else {
      proj.awards = [];
    }
  }

  if (!proj.gallery) {
    proj.gallery = [
      proj.coverImage,
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80",
    ];
  }

  if (!proj.news) {
    proj.news = [
      {
        title: `${proj.title} Premieres at Tribeca, Capturing Hearts and Critics Alike`,
        source: "Variety",
        url: "https://variety.com",
        date: "May 12, 2026",
        imageUrl: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=150&h=100&q=80",
      },
      {
        title: `How ${proj.creatorName} Brought the Striking Visuals of ${proj.title} to Life`,
        source: "IndieWire",
        url: "https://indiewire.com",
        date: "Apr 28, 2026",
        imageUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=150&h=100&q=80",
      },
      {
        title: `Exclusive Interview: The Narrative and Creative Inspiration Behind ${proj.title}`,
        source: "The Hollywood Reporter",
        url: "https://hollywoodreporter.com",
        date: "Mar 15, 2026",
        imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=150&h=100&q=80",
      }
    ];
  }

  if (!proj.attachments) {
    proj.attachments = [
      {
        title: `${proj.title} - Official Screenplay`,
        url: "#",
        fileSize: "2.4 MB",
        fileType: "PDF",
      },
      {
        title: `${proj.title} - Press Kit & Media Assets`,
        url: "#",
        fileSize: "18.5 MB",
        fileType: "ZIP",
      },
      {
        title: `${proj.title} - Behind the Scenes Booklet`,
        url: "#",
        fileSize: "5.1 MB",
        fileType: "PDF",
      }
    ];
  }

  if (!proj.projectWebsite) {
    proj.projectWebsite = "https://www.boxofficezone.com/projects/" + proj.slug;
  }

  if (!proj.socialLinks) {
    proj.socialLinks = [
      { platform: "Instagram", url: "https://instagram.com" },
      { platform: "Facebook", url: "https://facebook.com" },
      { platform: "X", url: "https://x.com" },
      { platform: "X", url: "https://x.com" },
      { platform: "LinkedIn", url: "https://linkedin.com" }
    ];
  }
});


const mockGallery = [
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1482575832494-771f74bf6857?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80"
];

festivalData.forEach((fest) => {
  if (!fest.slug) fest.slug = fest.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!fest.description) fest.description = `Welcome to the ${fest.name}, one of the premier events for filmmakers and Creators. Join us this year as we celebrate outstanding artistic achievements from around the globe. Our festival provides a platform for both emerging and established talent to showcase their work, connect with industry professionals, and engage with passionate audiences.`;

  if (!fest.submissionDate) fest.submissionDate = "May 1, 2026";
  if (!fest.notificationDate) fest.notificationDate = "Jul 10, 2026";
  if (!fest.publishDate) fest.publishDate = "Jul 15, 2026";
  if (!fest.eventYear) fest.eventYear = "2026";

  if (!fest.categories) {
    fest.categories = [
      {
        name: "Feature Film (Over 45 minutes)",
        deadlinesTitle: "Welcome to the Sundance Film Festival, one of the premier events for filmmakers and Creators. Join us this year as we celebrate outstanding artistic achievements from around the globe",
        deadlines: [
          {
            label: "Early Bird Deadline",
            date: "May 1, 2026",
            fee: "$70.00",
            subPrices: [
              { label: "Premium", fee: "$50.00" },
              { label: "Pro", fee: "$60.00" },
              { label: "Student", fee: "$40.00" }
            ]
          },
          {
            label: "Regular Deadline",
            date: "Jun 15, 2026",
            fee: "$85.00",
            subPrices: [
              { label: "Premium", fee: "$65.00" },
              { label: "Pro", fee: "$75.00" },
              { label: "Student", fee: "$55.00" }
            ]
          },
          {
            label: "Late Deadline",
            date: "Jul 20, 2026",
            fee: "$95.00",
            subPrices: [
              { label: "Premium", fee: "$75.00" },
              { label: "Pro", fee: "$85.00" },
              { label: "Student", fee: "$65.00" }
            ]
          },
          {
            label: "Final Deadline",
            date: "Aug 30, 2026",
            fee: "$105.00",
            subPrices: [
              { label: "Premium", fee: "$85.00" },
              { label: "Pro", fee: "$95.00" },
              { label: "Student", fee: "$75.00" }
            ]
          }
        ]
      },
      {
        name: "Short Film (Under 45 minutes)",
        deadlinesTitle: "Deadlines & Rates",
        deadlines: [
          {
            label: "Early Bird Deadline",
            date: "May 1, 2026",
            fee: "$30.00",
            subPrices: [
              { label: "Premium", fee: "$20.00" },
              { label: "Pro", fee: "$25.00" },
              { label: "Student", fee: "$15.00" }
            ]
          },
          {
            label: "Regular Deadline",
            date: "Jun 15, 2026",
            fee: "$45.00",
            subPrices: [
              { label: "Premium", fee: "$30.00" },
              { label: "Pro", fee: "$35.00" },
              { label: "Student", fee: "$20.00" }
            ]
          },
          {
            label: "Late Deadline",
            date: "Jul 20, 2026",
            fee: "$55.00",
            subPrices: [
              { label: "Premium", fee: "$40.00" },
              { label: "Pro", fee: "$45.00" },
              { label: "Student", fee: "$30.00" }
            ]
          },
          {
            label: "Final Deadline",
            date: "Aug 30, 2026",
            fee: "$65.00",
            subPrices: [
              { label: "Premium", fee: "$50.00" },
              { label: "Pro", fee: "$55.00" },
              { label: "Student", fee: "$40.00" }
            ]
          }
        ]
      },
      {
        name: "Documentary Feature",
        deadlinesTitle: "Deadlines & Rates",
        deadlines: [
          {
            label: "Early Bird Deadline",
            date: "May 1, 2026",
            fee: "$55.00",
            subPrices: [
              { label: "Premium", fee: "$35.00" },
              { label: "Pro", fee: "$45.00" },
              { label: "Student", fee: "$25.00" }
            ]
          },
          {
            label: "Regular Deadline",
            date: "Jun 15, 2026",
            fee: "$70.00",
            subPrices: [
              { label: "Premium", fee: "$50.00" },
              { label: "Pro", fee: "$60.00" },
              { label: "Student", fee: "$40.00" }
            ]
          },
          {
            label: "Late Deadline",
            date: "Jul 20, 2026",
            fee: "$80.00",
            subPrices: [
              { label: "Premium", fee: "$60.00" },
              { label: "Pro", fee: "$70.00" },
              { label: "Student", fee: "$50.00" }
            ]
          },
          {
            label: "Final Deadline",
            date: "Aug 30, 2026",
            fee: "$90.00",
            subPrices: [
              { label: "Premium", fee: "$70.00" },
              { label: "Pro", fee: "$80.00" },
              { label: "Student", fee: "$60.00" }
            ]
          }
        ]
      },
      {
        name: "Student Film",
        deadlinesTitle: "Deadlines & Rates",
        deadlines: [
          {
            label: "Early Bird Deadline",
            date: "May 1, 2026",
            fee: "$15.00",
            subPrices: [
              { label: "Premium", fee: "$10.00" },
              { label: "Pro", fee: "$12.00" },
              { label: "Student", fee: "$8.00" }
            ]
          },
          {
            label: "Regular Deadline",
            date: "Jun 15, 2026",
            fee: "$25.00",
            subPrices: [
              { label: "Premium", fee: "$15.00" },
              { label: "Pro", fee: "$20.00" },
              { label: "Student", fee: "$10.00" }
            ]
          },
          {
            label: "Late Deadline",
            date: "Jul 20, 2026",
            fee: "$35.00",
            subPrices: [
              { label: "Premium", fee: "$25.00" },
              { label: "Pro", fee: "$30.00" },
              { label: "Student", fee: "$18.00" }
            ]
          },
          {
            label: "Final Deadline",
            date: "Aug 30, 2026",
            fee: "$45.00",
            subPrices: [
              { label: "Premium", fee: "$35.00" },
              { label: "Pro", fee: "$40.00" },
              { label: "Student", fee: "$25.00" }
            ]
          }
        ]
      }
    ];
  }

  if (!fest.result) fest.result = {
    edition: `${fest.eventYear || "2026"} EDITION`,
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80",
    title: "Official Award Winners announcement",
    description: "We are thrilled to announce the winners and nominees for our annual season. Congratulations to all filmmakers!",
    selections: 15,
    awards: 5,
    downloadUrl: "#",
    attachments: [
      {
        title: "Official Winners & Nominees List",
        description: "Complete list of all categories, nominees, and winning projects for the 2026 edition.",
        url: "#",
        fileSize: "2.4 MB",
        fileType: "PDF"
      },
      {
        title: "Press Release: Award Winners",
        description: "Official press release announcement sent to media partners and distributors.",
        url: "#",
        fileSize: "1.1 MB",
        fileType: "PDF"
      },
      {
        title: "Official Laurels Pack",
        description: "High-resolution laurels package for selected filmmakers and award winners.",
        url: "#",
        fileSize: "15.8 MB",
        fileType: "ZIP"
      }
    ]
  };

  if (!fest.awards) fest.awards = [
    { title: "Best Feature Film", description: "Grand Jury prize for the best overall feature length film. Includes $5,000 cash prize." },
    { title: "Best Short Film", description: "Awarded to the most outstanding short film. Includes $2,000 cash prize and distribution deal." },
    { title: "Audience Choice", description: "Voted by festival attendees. Includes software packages from our sponsors." }
  ];

  if (!fest.awardsDescription) {
    fest.awardsDescription = "Celebrating excellence in filmmaking with prestigious awards, cash prizes, and industry recognition across multiple categories.";
  }

  if (!fest.rules) fest.rules = [
    {
      title: "Language & Subtitles",
      description: "All films must be submitted in English or with English subtitles. Subtitles must be burned-in or provided via SRT format."
    },
    {
      title: "Completion Date",
      description: "Films must have been completed after January 1, 2024. Works-in-progress are eligible if completed before the festival."
    },
    {
      title: "Premiere Requirements",
      description: "Premiere status is not strictly required, but preference is given to World and Regional premieres."
    },
    {
      title: "Submission Fees & Refunds",
      description: "Submission fees are non-refundable. No exceptions will be made for withdrawals or disqualified entries."
    },
    {
      title: "Rights & Promotional Clearance",
      description: "By submitting, you agree to allow the festival to use excerpts (up to 3 minutes) of your film for promotional purposes."
    }
  ];

  if (!fest.gallery) fest.gallery = mockGallery;

  if (!fest.reviews) fest.reviews = [
    { name: "Sarah Jenkins", rating: 5, date: "Oct 2025", text: "Incredible experience! The networking opportunities were fantastic, and the communication from the festival team was top-notch.", response: "Thank you for the review! We're glad you enjoyed the networking events.", responseDate: "Nov 2025" },
    { name: "Michael Chang", rating: 4, date: "Sep 2025", text: "Great festival with amazing programming. The venue was a bit hard to find, but overall a wonderful time." },
    { name: "Elena Rostova", rating: 5, date: "Nov 2025", text: "A must-attend festival for independent filmmakers. The panel discussions were incredibly insightful and the hospitality was unmatched." },
    { name: "David K.", rating: 3, date: "Aug 2025", text: "Good selection of films, but the organization could be improved. Still, a decent experience overall." },
    { name: "David K.", rating: 3, date: "Aug 2025", text: "Good selection of films, but the organization could be improved. Still, a decent experience overall." },
    { name: "David K.", rating: 3, date: "Aug 2025", text: "Good selection of films, but the organization could be improved. Still, a decent experience overall." },

    { name: "David K.", rating: 3, date: "Aug 2025", text: "Good selection of films, but the organization could be improved. Still, a decent experience overall." }
  ];

  if (!fest.socialLinks) fest.socialLinks = [
    { platform: "Twitter", url: "https://twitter.com" },
    { platform: "Instagram", url: "https://instagram.com" },
    { platform: "Facebook", url: "https://facebook.com" },
    { platform: "YouTube", url: "https://youtube.com" },
    { platform: "LinkedIn", url: "https://linkedin.com" },
    { platform: "Pinterest", url: "https://pinterest.com" },
    { platform: "Vimeo", url: "https://vimeo.com" },
    { platform: "Threads", url: "https://threads.net" },
    // { platform: "Snapchat", url: "https://snapchat.com" },
    { platform: "Reddit", url: "https://reddit.com" }
  ];

  if (!fest.venueName) {
    if (fest.name.includes("Tribeca")) fest.venueName = "Spring Studios";
    else if (fest.name.includes("Cannes")) fest.venueName = "Palais des Festivals";
    else if (fest.name.includes("Sundance")) fest.venueName = "Egyptian Theatre";
    else if (fest.name.includes("Venice")) fest.venueName = "Palazzo del Cinema";
    else if (fest.name.includes("Toronto") || fest.name.includes("TIFF")) fest.venueName = "TIFF Bell Lightbox";
    else if (fest.name.includes("Berlin")) fest.venueName = "Berlinale Palast";
    else if (fest.name.includes("SXSW")) fest.venueName = "Paramount Theatre";
    else if (fest.name.includes("Rotterdam")) fest.venueName = "De Doelen";
    else if (fest.name.includes("London") || fest.name.includes("BFI")) fest.venueName = "BFI Southbank";
    else if (fest.name.includes("Busan")) fest.venueName = "Busan Cinema Center";
    else if (fest.name.includes("HollyShorts")) fest.venueName = "TCL Chinese Theatre";
    else fest.venueName = `${fest.name.replace(/ Film Festival| Festival| Corner/g, "")} Center`;
  }
  if (!fest.venueMapUrl) fest.venueMapUrl = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3022.1422937950147!2d-73.98731968459391!3d40.75889497932681!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c25855c6480299%3A0x55194ec5a1ae072e!2sTimes%20Square!5e0!3m2!1sen!2sus!4v1621538356230!5m2!1sen!2sus";
  if (!fest.venueAddress) {
    if (fest.name.includes("London") || fest.name.includes("BFI")) {
      fest.venueAddress = "Belvedere Rd, South Bank";
    } else if (fest.name.includes("Tribeca")) {
      fest.venueAddress = "50 Varick St, Tribeca";
    } else if (fest.name.includes("Cannes")) {
      fest.venueAddress = "1 Boulevard de la Croisette";
    } else if (fest.name.includes("Sundance")) {
      fest.venueAddress = "537 Main St, Park City";
    } else {
      fest.venueAddress = "456 Cinema Center Dr";
    }
  }

  if (!fest.phone) fest.phone = "+1 (555) 123-4567";
  if (!fest.email) fest.email = `contact@${fest.slug}.org`;
  if (!fest.address) fest.address = `${fest.venueName}, 123 Festival Blvd, Suite 100, ${fest.location}`;
  if (!fest.website) fest.website = `https://www.${fest.slug}.org`;

  if (!fest.organizers) {
    if (fest.name.includes("Tribeca")) {
      fest.organizers = [
        { name: "Jane Rosenthal", designation: "Co-Founder & CEO", image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Robert De Niro", designation: "Co-Founder", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Cara Cusumano", designation: "Festival Director", image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&h=150&q=80" }
      ];
    } else if (fest.name.includes("Cannes")) {
      fest.organizers = [
        { name: "Iris Knobloch", designation: "President", image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Thierry Frémaux", designation: "General Delegate", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150&q=80" }
      ];
    } else if (fest.name.includes("Sundance")) {
      fest.organizers = [
        { name: "Eugene Hernandez", designation: "Festival Director", image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Joana Vicente", designation: "Chief Executive Officer", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80" }
      ];
    } else if (fest.name.includes("Venice")) {
      fest.organizers = [
        { name: "Alberto Barbera", designation: "Festival Director", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Roberto Cicutto", designation: "President", image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&h=150&q=80" }
      ];
    } else if (fest.name.includes("SXSW")) {
      fest.organizers = [
        { name: "Claudette Godfrey", designation: "VP Film & TV", image: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Janet Pierson", designation: "Director Emeritus", image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150&q=80" }
      ];
    } else {
      fest.organizers = [
        { name: "Sarah Jenkins", designation: "Festival Director", image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80" },
        { name: "Michael Chang", designation: "Programming Director", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80" }
      ];
    }
  }

  if (!fest.statusUpdates) fest.statusUpdates = [
    { date: "Mar 1, 2026", text: "Early bird submissions are now open!", type: "success" },
    { date: "Feb 15, 2026", text: "We've announced our venue partners for this year.", type: "info" }
  ];
});

/* ── Date Helpers and Dynamic Deadline calculations ── */

export function parseDate(str: string | undefined): Date | null {
  if (!str) return null;
  // Strip range part: "Jun 5-16, 2026" → "Jun 5, 2026"
  const cleaned = str.replace(/(\d+)-\d+,/, "$1,");
  const d = new Date(cleaned);
  return isNaN(d.getTime()) ? null : d;
}

export function getMiddleDate(d1Str: string | undefined, d2Str: string | undefined): string {
  if (!d1Str || !d2Str) return "Jul 20, 2026";
  const d1 = new Date(d1Str);
  const d2 = new Date(d2Str);
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return "Jul 20, 2026";
  const mid = new Date(d1.getTime() + (d2.getTime() - d1.getTime()) / 2);
  return mid.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}



