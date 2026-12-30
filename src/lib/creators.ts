import { SocialLink } from "./data";

export type creatorProject = {
  id: number;
  title: string;
  slug: string;
  coverImage: string;
  category: string;
  genre: string;
  language: string;
  duration: string; // e.g. "24 min"
  country: string;
  projectType: string; // e.g. "Short Film", "Feature Film"
  completionYear: string;
  description: string;
  // Roles the creator explicitly chose this project appear under on their
  // public profile (e.g. "Director") — see CreateProjectPanel.tsx's
  // "Show this project in my profile as" picker. Falls back to
  // ProjectsList.tsx's own credit-matching heuristic when empty.
  profileRoles?: string[];
  awards?: {
    festival: string;
    category: string;
    year: string;
    type: "won" | "nominated" | "official-selection";
    country?: string;
    place?: string;
    date?: string;
  }[];
  credits?: {
    role: string;
    name: string;
  }[];
  specs?: {
    label: string;
    value: string;
  }[];
};

export type creatorEducation = {
  degree: string;
  institution: string;
  year: string;
  fieldOfStudy?: string;
};

export type creatorAccreditation = {
  organization: string;
  title: string;
  date?: string;
  description?: string;
  country?: string;
};

export type contactVisibilityLevel = "public" | "festival" | "private";

export type creatorContactVisibility = {
  email?: contactVisibilityLevel;
  phone?: contactVisibilityLevel;
  company?: contactVisibilityLevel;
  registration?: contactVisibilityLevel;
  address?: contactVisibilityLevel;
  postalCode?: contactVisibilityLevel;
  city?: contactVisibilityLevel;
  country?: contactVisibilityLevel;
};

export type creatorPersonalDetails = {
  birthDate?: string;
  livesIn?: string;
  gender?: string;
  nationality?: string;
  height?: string;
  weight?: string;
  zodiacSign?: string;
  eyeColor?: string;
  skinColor?: string;
  married?: string;
  children?: string;
  customField?: { label: string; value: string };
};

export type creator = {
  id: number;
  username: string; // used for URL slug
  name: string;
  profileImage: string;
  bannerImage: string;
  bio: string;
  designation: string; // e.g. "Filmmaker", "Music Artist", "Screenwriter"
  country: string;
  countryCode: string; // ISO 2-letter code e.g. "US"
  city: string;
  memberSince: string; // e.g. "2022"
  isVerified: boolean;
  showTrackRecord?: boolean;
  showAwards?: boolean;
  profileVisibility?: "all" | "festival" | "private";
  isProMember: boolean;
  membership?: "Pro" | "Premium";
  totalSubmissions: number;
  totalAwards: number;
  totalOfficialSelections: number;
  socialLinks?: SocialLink[];
  projects: creatorProject[];
  language: string;
  languages?: string[]; // up to 3 languages shown on the profile banner
  showLanguagesOnBanner?: boolean;
  gallery?: string[];
  news?: Array<{
    title: string;
    source: string;
    date: string;
    url: string;
    imageUrl?: string;
  }>;
  attachments?: Array<{
    title: string;
    fileSize?: string;
    fileType?: string;
    url: string;
  }>;
  education?: creatorEducation[];
  accreditations?: creatorAccreditation[];
  personalDetails?: creatorPersonalDetails;
  companyName?: string;
  companyRegistrationNumber?: string; // Trade License / SSN / CIF / EIN / ITIN etc.
  address?: string;
  postalCode?: string;
  email?: string;
  phone?: string;
  contactVisibility?: creatorContactVisibility;
};

const initialCreatorsData: creator[] = [
  {
    id: 1,
    username: "marco-ferreira",
    name: "Marco Ferreira",
    profileImage:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&h=400&q=80",
    bannerImage:
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1600&h=500&q=80",
    bio: "Award-winning independent filmmaker based in Lisbon, Portugal. Specialising in narrative short films and documentary features that explore themes of identity, migration and belonging. My work has screened at over 40 international festivals across four continents.",
    designation: "Filmmaker",
    country: "Portugal",
    countryCode: "PT",
    city: "Lisbon",
    language: "Portuguese",
    memberSince: "2021",
    isVerified: true,
    isProMember: true,
    totalSubmissions: 47,
    totalAwards: 12,
    totalOfficialSelections: 31,
    gallery: [
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=800&q=80"
    ],
    socialLinks: [
      { platform: "Instagram", url: "https://instagram.com" },
      { platform: "Vimeo", url: "https://vimeo.com" },
      { platform: "Website", url: "https://marcoferreira.com" },
      { platform: "LinkedIn", url: "https://linkedin.com" },
    ],
    projects: [
      {
        id: 102,
        title: "Urban Nights",
        slug: "urban-nights",
        coverImage:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Short Film",
        genre: "Drama",
        language: "Portuguese",
        duration: "22 min",
        country: "Portugal",
        projectType: "Short Film",
        completionYear: "2024",
        description:
          "An intimate portrait of urban life shot in the winding streets of Lisbon — a filmmaker's love letter to the city that raised him.",
        awards: [
          {
            festival: "Tribeca Film Festival",
            category: "Best Short Film",
            year: "2024",
            type: "won",
          },
          {
            festival: "Cannes Short Film Corner",
            category: "Official Selection",
            year: "2024",
            type: "official-selection",
          },
          {
            festival: "BFI London",
            category: "Best International Short",
            year: "2024",
            type: "nominated",
          },
        ],
        credits: [
          { role: "Director", name: "Marco Ferreira" },
          { role: "Producer", name: "Ana Carvalho" },
          { role: "Cinematographer", name: "João Mendes" },
          { role: "Editor", name: "Sofia Reis" },
        ],
        specs: [
          { label: "Aspect Ratio", value: "2.39:1" },
          { label: "Color Grade", value: "DI / Rec.709" },
          { label: "Sound Mix", value: "5.1 Surround" },
          { label: "Format", value: "4K DCP" },
        ],
      },
      {
        id: 104,
        title: "Borders of Light",
        slug: "borders-of-light",
        coverImage:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Documentary",
        genre: "Documentary",
        language: "Portuguese / English",
        duration: "58 min",
        country: "Portugal / Morocco",
        projectType: "Documentary",
        completionYear: "2023",
        description:
          "An intimate documentary following three families navigating immigration across the Strait of Gibraltar.",
        awards: [
          {
            festival: "Sundance Film Festival",
            category: "World Cinema Documentary",
            year: "2023",
            type: "official-selection",
          },
          {
            festival: "Rotterdam IFF",
            category: "Best Documentary",
            year: "2023",
            type: "nominated",
          },
        ],
        credits: [
          { role: "Director", name: "Marco Ferreira" },
          { role: "Co-Director", name: "Fatima El-Hassan" },
          { role: "Editor", name: "Pedro Santos" },
        ],
        specs: [
          { label: "Aspect Ratio", value: "16:9" },
          { label: "Color Grade", value: "Rec.709" },
          { label: "Sound Mix", value: "Stereo" },
          { label: "Format", value: "1080p" },
        ],
      },
      {
        id: 103,
        title: "Fado at Midnight",
        slug: "fado-at-midnight",
        coverImage:
          "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Short Film",
        genre: "Musical Drama",
        language: "Portuguese",
        duration: "14 min",
        country: "Portugal",
        projectType: "Short Film",
        completionYear: "2022",
        description:
          "A young Fado singer faces the choice between a career in Lisbon and her roots in the Alentejo.",
        awards: [
          {
            festival: "HollyShorts Film Festival",
            category: "Best Music Short",
            year: "2022",
            type: "won",
          },
        ],
        credits: [
          { role: "Director", name: "Marco Ferreira" },
          { role: "Composer", name: "Luísa Mota" },
        ],
        specs: [
          { label: "Aspect Ratio", value: "1.85:1" },
          { label: "Sound Mix", value: "Dolby Atmos" },
          { label: "Format", value: "4K" },
        ],
      },
    ],
    news: [
      {
        title: "Indie Spotlight: Marco Ferreira on the Poetic Lisbon of 'Urban Nights'",
        source: "Variety",
        date: "May 12, 2026",
        url: "https://variety.com",
        imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=150&q=80"
      }
    ],
    attachments: [
      {
        title: "Borders of Light - Press Kit",
        fileType: "zip",
        fileSize: "18.5 MB",
        url: "#"
      }
    ],
    education: [
      {
        degree: "Master of Fine Arts (MFA)",
        fieldOfStudy: "Film Directing",
        institution: "National School of Theater and Film (Lisbon)",
        year: "2018 - 2020",
      },
      {
        degree: "Bachelor of Arts (BA)",
        fieldOfStudy: "Communication and Media",
        institution: "University of Lisbon",
        year: "2014 - 2017",
      },
    ],
    companyName: "Lisbon Indie Film Production",
    companyRegistrationNumber: "PT 510 234 678",
    address: "Rua do Ouro, 1100-060 Lisbon, Portugal",
    postalCode: "1100-060",
    email: "marco.ferreira@lisbonindiefilms.com",
    phone: "+351 912 345 678",
    personalDetails: {
      birthDate: "1990-05-15",
      livesIn: "Lisbon, Portugal",
      gender: "Male",
      nationality: "Portuguese",
      height: "180 cm",
      weight: "75 kg",
      zodiacSign: "Taurus",
      eyeColor: "Brown",
      skinColor: "Fair",
      married: "No",
      children: "None"
    }
  },
  {
    id: 2,
    username: "lena-novak",
    name: "Lena Novak",
    profileImage:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=400&h=400&q=80",
    bannerImage:
      "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=1600&h=500&q=80",
    bio: "Berlin-based screenwriter and director working at the intersection of genre and social realism. I write stories about ordinary people in extraordinary circumstances. My debut feature script won the Berlin Screenplay Award in 2023, and I am currently in development on two feature projects.",
    designation: "Screenwriter & Director",
    country: "Germany",
    countryCode: "DE",
    city: "Berlin",
    language: "German",
    memberSince: "2020",
    isVerified: true,
    isProMember: true,
    totalSubmissions: 38,
    totalAwards: 8,
    totalOfficialSelections: 22,
    gallery: [
      "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=800&q=80",
    ],
    socialLinks: [
      { platform: "Twitter", url: "https://twitter.com" },
      { platform: "Instagram", url: "https://instagram.com" },
      { platform: "Website", url: "https://lenanovak.de" },
    ],
    projects: [
      {
        id: 201,
        title: "Glass Ceilings",
        slug: "glass-ceilings",
        coverImage:
          "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Screenplay",
        genre: "Thriller / Drama",
        language: "German",
        duration: "110 min",
        country: "Germany",
        projectType: "Feature Screenplay",
        completionYear: "2023",
        description:
          "A female investigative journalist uncovers a corporate conspiracy that puts her own life at risk.",
        awards: [
          {
            festival: "Nashville Screenplay Awards",
            category: "Best Thriller Screenplay",
            year: "2023",
            type: "won",
          },
          {
            festival: "Berlinale",
            category: "Script Station Selection",
            year: "2023",
            type: "official-selection",
          },
        ],
        credits: [
          { role: "Writer", name: "Lena Novak" },
          { role: "Story Consultant", name: "Hans Mueller" },
        ],
        specs: [
          { label: "Pages", value: "112" },
          { label: "Genre", value: "Thriller / Drama" },
          { label: "Draft", value: "Final" },
        ],
      },
      {
        id: 202,
        title: "The Quiet Hours",
        slug: "the-quiet-hours",
        coverImage:
          "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Short Film",
        genre: "Drama",
        language: "German",
        duration: "18 min",
        country: "Germany",
        projectType: "Short Film",
        completionYear: "2022",
        description:
          "An elderly woman spends her last night in the apartment she has lived in for sixty years.",
        awards: [
          {
            festival: "Berlinale Shorts",
            category: "Crystal Bear Nominee",
            year: "2022",
            type: "nominated",
          },
          {
            festival: "AFI Fest",
            category: "Official Selection",
            year: "2022",
            type: "official-selection",
          },
        ],
        credits: [
          { role: "Director", name: "Lena Novak" },
          { role: "Writer", name: "Lena Novak" },
          { role: "Producer", name: "Klaus Weber" },
        ],
        specs: [
          { label: "Aspect Ratio", value: "4:3" },
          { label: "Color Grade", value: "BW / Desaturated" },
          { label: "Format", value: "16mm Scan / 2K" },
        ],
      },
    ],
    news: [
      {
        title: "Lena Novak Unveils Her Daring Debut Feature Screenplay 'Glass Ceilings'",
        source: "The Hollywood Reporter",
        date: "Mar 15, 2026",
        url: "https://hollywoodreporter.com",
        imageUrl: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=150&q=80"
      }
    ],
    attachments: [
      {
        title: "Glass Ceilings - Full Screenplay (First Draft)",
        fileType: "pdf",
        fileSize: "2.1 MB",
        url: "#"
      }
    ],
    education: [
      {
        degree: "Diploma",
        fieldOfStudy: "Screenwriting and Dramaturgy",
        institution: "German Film and Television Academy Berlin (DFFB)",
        year: "2019 - 2022",
      },
      {
        degree: "Bachelor of Science (BSc)",
        fieldOfStudy: "Psychology",
        institution: "Humboldt University of Berlin",
        year: "2015 - 2018",
      },
    ],
    companyName: "Berlin Screenplay Agency",
    companyRegistrationNumber: "DE 811 569 142",
    address: "Friedrichstraße 95, 10117 Berlin, Germany",
    postalCode: "10117",
    email: "lena@berlinscreenplay.de",
    phone: "+49 30 1234 5678",
    personalDetails: {
      birthDate: "1992-08-24",
      livesIn: "Berlin, Germany",
      gender: "Female",
      nationality: "German",
      height: "170 cm",
      weight: "62 kg",
      zodiacSign: "Virgo",
      eyeColor: "Blue",
      skinColor: "Light",
      married: "Yes",
      children: "1"
    }
  },
  {
    id: 3,
    username: "aria-chen",
    name: "Aria Chen",
    profileImage:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&h=400&q=80",
    bannerImage:
      "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1600&h=500&q=80",
    bio: "Composer and music producer based in Los Angeles. I create original scores for film, television and interactive media, blending orchestral arrangements with electronic soundscapes. My music has featured in projects screened at Sundance, SXSW and beyond.",
    designation: "Composer & Music Producer",
    country: "United States",
    countryCode: "US",
    city: "Los Angeles",
    language: "English",
    memberSince: "2022",
    isVerified: true,
    isProMember: false,
    totalSubmissions: 24,
    totalAwards: 5,
    totalOfficialSelections: 15,
    gallery: [
      "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80"
    ],
    socialLinks: [
      { platform: "Instagram", url: "https://instagram.com" },
      { platform: "YouTube", url: "https://youtube.com" },
      { platform: "Vimeo", url: "https://vimeo.com" },
      { platform: "Website", url: "https://ariachen.com" },
      { platform: "LinkedIn", url: "https://linkedin.com" },
    ],
    projects: [
      {
        id: 301,
        title: "Neon Requiem",
        slug: "neon-requiem",
        coverImage:
          "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Music Album",
        genre: "Electronic / Orchestral",
        language: "Instrumental",
        duration: "52 min",
        country: "United States",
        projectType: "Original Score",
        completionYear: "2024",
        description:
          "An original score for a dystopian noir feature, merging live strings with modular synthesis.",
        awards: [
          {
            festival: "SXSW Film Festival",
            category: "Best Original Score",
            year: "2024",
            type: "nominated",
          },
          {
            festival: "Sundance Film Festival",
            category: "Official Selection — Midnight",
            year: "2024",
            type: "official-selection",
          },
        ],
        credits: [
          { role: "Composer", name: "Aria Chen" },
          { role: "Sound Designer", name: "Aria Chen" },
          { role: "Orchestrator", name: "James Park" },
        ],
        specs: [
          { label: "Format", value: "24-bit / 48kHz" },
          { label: "Tracks", value: "14" },
          { label: "Runtime", value: "52:30" },
        ],
      },
      {
        id: 302,
        title: "Still Water",
        slug: "still-water",
        coverImage:
          "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Short Film",
        genre: "Drama",
        language: "English",
        duration: "19 min",
        country: "United States",
        projectType: "Short Film",
        completionYear: "2023",
        description:
          "A meditation on grief told through the relationship between a marine biologist and the ocean she studies.",
        awards: [
          {
            festival: "Tribeca Film Festival",
            category: "Best Short",
            year: "2023",
            type: "official-selection",
          },
        ],
        credits: [
          { role: "Director", name: "David Kim" },
          { role: "Composer", name: "Aria Chen" },
          { role: "Producer", name: "Aria Chen" },
          { role: "Cinematographer", name: "Rachel Ng" },
        ],
        specs: [
          { label: "Aspect Ratio", value: "2.39:1" },
          { label: "Format", value: "4K HDR" },
          { label: "Sound Mix", value: "Dolby Atmos" },
        ],
      },
    ],
    news: [
      {
        title: "Aria Chen's Neon Requiem: Blending Modular Synthesis and Dark-Noir Atmosphere",
        source: "Pitchfork",
        date: "May 15, 2026",
        url: "https://pitchfork.com",
        imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=150&q=80"
      },
      {
        title: "Soundtracks of Grief: An In-Depth Interview with Los Angeles Composer Aria Chen",
        source: "IndieWire",
        date: "Apr 28, 2026",
        url: "https://indiewire.com",
        imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=150&q=80"
      }
    ],
    attachments: [
      {
        title: "Neon Requiem - Score Sheet (Selections)",
        fileType: "pdf",
        fileSize: "4.2 MB",
        url: "#"
      },
      {
        title: "Aria Chen - Press Kit & Audio Demos",
        fileType: "zip",
        fileSize: "22.5 MB",
        url: "#"
      }
    ],
    education: [
      {
        degree: "Master of Music (MM)",
        fieldOfStudy: "Screen Scoring",
        institution: "USC Thornton School of Music",
        year: "2020 - 2022",
      },
      {
        degree: "Bachelor of Music (BM)",
        fieldOfStudy: "Composition",
        institution: "Berklee College of Music",
        year: "2016 - 2020",
      },
    ],
    companyName: "Los Angeles Music Scoring LLC",
    companyRegistrationNumber: "EIN 87-1234567",
    address: "Sunset Blvd, Los Angeles, CA 90028, United States",
    postalCode: "90028",
    email: "aria@losangelesmusicscoring.com",
    phone: "+1 (323) 555-0199",
    personalDetails: {
      birthDate: "1994-03-12",
      livesIn: "Los Angeles, United States",
      gender: "Female",
      nationality: "American",
      height: "165 cm",
      weight: "55 kg",
      zodiacSign: "Pisces",
      eyeColor: "Hazel",
      skinColor: "Medium",
      married: "No",
      children: "None"
    }
  },
  {
    id: 4,
    username: "samuel-adeyemi",
    name: "Samuel Adeyemi",
    profileImage:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&h=400&q=80",
    bannerImage:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&h=500&q=80",
    bio: "Lagos-born, London-raised filmmaker. I make films that sit between documentary and fiction, exploring the lives of the African diaspora in Europe. My work is driven by a belief that intimate stories can shift global conversations.",
    designation: "Filmmaker",
    country: "Nigeria",
    countryCode: "NG",
    city: "Lagos",
    language: "Yoruba",
    memberSince: "2023",
    isVerified: false,
    isProMember: false,
    totalSubmissions: 15,
    totalAwards: 3,
    totalOfficialSelections: 9,
    gallery: [
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=800&q=80"
    ],
    socialLinks: [
      { platform: "Instagram", url: "https://instagram.com" },
      { platform: "Vimeo", url: "https://vimeo.com" },
    ],
    projects: [
      {
        id: 401,
        title: "Yoruba Blues",
        slug: "yoruba-blues",
        coverImage:
          "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=400&h=560&q=80",
        category: "Feature Film",
        genre: "Drama",
        language: "Yoruba / English",
        duration: "82 min",
        country: "Nigeria / United Kingdom",
        projectType: "Feature Film",
        completionYear: "2024",
        description:
          "A young Nigerian architect living in London must return home after a family crisis, confronting the identity he has been trying to escape.",
        awards: [
          {
            festival: "Toronto International Film Festival",
            category: "Discovery Section",
            year: "2024",
            type: "official-selection",
          },
          {
            festival: "BFI London Film Festival",
            category: "Best First Feature",
            year: "2024",
            type: "nominated",
          },
        ],
        credits: [
          { role: "Director", name: "Samuel Adeyemi" },
          { role: "Writer", name: "Samuel Adeyemi" },
          { role: "Producer", name: "Claire Morrison" },
          { role: "Cinematographer", name: "Tunde Okafor" },
        ],
        specs: [
          { label: "Aspect Ratio", value: "1.85:1" },
          { label: "Color Grade", value: "DI / P3" },
          { label: "Sound Mix", value: "5.1" },
          { label: "Format", value: "4K DCP" },
        ],
      },
    ],
    news: [
      {
        title: "Samuel Adeyemi's 'Yoruba Blues' Wins High Praise at BFI London",
        source: "Screen International",
        date: "Oct 22, 2025",
        url: "https://screendaily.com",
        imageUrl: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=150&q=80"
      }
    ],
    attachments: [
      {
        title: "Yoruba Blues - Director's Statement",
        fileType: "pdf",
        fileSize: "1.2 MB",
        url: "#"
      }
    ],
    education: [
      {
        degree: "Bachelor of Arts (BA)",
        fieldOfStudy: "Film and Television Production",
        institution: "University of Westminster",
        year: "2019 - 2022",
      },
    ],
    companyName: "Lagos Film Productions Ltd",
    companyRegistrationNumber: "RC 1456789",
    address: "Broad Street, Lagos Island, Lagos, Nigeria",
    postalCode: "101001",
    email: "samuel@lagosfilmproductions.com",
    phone: "+234 803 123 4567",
    personalDetails: {
      birthDate: "1993-11-20",
      livesIn: "London, United Kingdom",
      gender: "Male",
      nationality: "Nigerian",
      height: "185 cm",
      weight: "80 kg",
      zodiacSign: "Scorpio",
      eyeColor: "Dark Brown",
      skinColor: "Dark",
      married: "No",
      children: "None"
    }
  },
];

export let creatorsData: creator[] = initialCreatorsData;

if (typeof window !== "undefined") {
  const saved = localStorage.getItem("creatorsData");
  if (saved) {
    try {
      creatorsData = JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
  }
}
