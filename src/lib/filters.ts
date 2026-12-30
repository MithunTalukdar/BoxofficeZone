export type FilterOption = {
  value: string;
  label: string;
};

export type PageFilters = {
  EVENT_TYPES: string[];
  CATEGORIES: string[];
  GENRES: string[];
  STATUS_OPTIONS: FilterOption[];
  SORT_OPTIONS: FilterOption[];
};

export const festivalFilters: PageFilters = {
  EVENT_TYPES: [
    "All",
    "Film Festival",
    "Screenwriting Contest",
    "Photography Contest",
    "Online Festival",
    "Industry Awards",
    "Theatre / Drama",
    "Workshop & Master Class",
    "Art & Craft",
    "Music Contest",
    "Dance Contest",
  ],
  CATEGORIES: [
    "All",
    "Animation",
    "Documentary",
    "Experimental",
    "Feature",
    "Short",
    "Music Video",
    "Student",
    "Web / New Media",
    "Screenplay",
    "Stage Play",
    "Performance",
    "Photography",
    "Painting",
    "Sculpture",
    "Dance",
  ],
  GENRES: [
    "All",
    "Action",
    "Comedy",
    "Drama",
    "Thriller",
    "Horror",
    "Mystery",
    "Romance",
    "Documentary",
    "Indie",
    "Art House",
    "Experimental",
    "LGBTQ",
    "Environmental",
    "Human Rights",
    "Sports",
    "Crime",
    "Asian",
    "European",
    "World Cinema",
  ],
  STATUS_OPTIONS: [
    { value: "All", label: "All Status" },
    { value: "Open", label: "Open Now" },
    { value: "New", label: "New" },
    { value: "Upcoming", label: "Upcoming" },
    { value: "Verified", label: "Verified" },
    { value: "Tickets", label: "Tickets Available" },
    { value: "Pro", label: "Pro Members" },
    { value: "Premium", label: "Premium Members" },
  ],
  SORT_OPTIONS: [
    { value: "most-popular", label: "Most Popular" },
    { value: "deadline-next", label: "Next Deadline" },
    { value: "recently-added", label: "Recently Added" },
    { value: "years-running", label: "Years Running" },
    { value: "notification-deadline", label: "Notification Deadline" },
    { value: "best-reviewed", label: "Best Reviewed" },
    { value: "price-lowest", label: "Lowest Entry Fee" },
    { value: "price-highest", label: "Highest Entry Fee" },
    { value: "last-deadline", label: "Last Deadline" },
  ],
};

export const buyAndSellFilters: PageFilters = {
  EVENT_TYPES: [
    "All",
    "Film Festival",
    "Screenwriting Contest",
    "Photography Contest",
    "Online Festival",
    "Industry Awards",
    "Theatre / Drama",
    "Workshop & Master Class",
    "Art & Craft",
    "Music Contest",
    "Dance Contest",
  ],
  CATEGORIES: [
    "All",
    "Animation",
    "Documentary",
    "Experimental",
    "Feature",
    "Short",
    "Music Video",
    "Student",
    "Web / New Media",
    "Screenplay",
    "Stage Play",
    "Performance",
    "Photography",
    "Painting",
    "Sculpture",
    "Dance",
  ],
  GENRES: [
    "All",
    "Action",
    "Comedy",
    "Drama",
    "Thriller",
    "Horror",
    "Mystery",
    "Romance",
    "Documentary",
    "Indie",
    "Art House",
    "Experimental",
    "LGBTQ",
    "Environmental",
    "Human Rights",
    "Sports",
    "Crime",
    "Asian",
    "European",
    "World Cinema",
  ],
  STATUS_OPTIONS: [
    { value: "All", label: "All Status" },
    { value: "New", label: "New" },
    { value: "Upcoming", label: "Upcoming" },
    { value: "Verified", label: "Verified" },
    { value: "Pro", label: "Pro Members" },
    { value: "Premium", label: "Premium Members" },
  ],
  SORT_OPTIONS: [
    { value: "most-popular", label: "Most Popular" },
    { value: "recently-added", label: "Recently Added" },
    { value: "years-running", label: "Years Running" },
    { value: "best-reviewed", label: "Best Reviewed" },
    { value: "price-lowest", label: "Lowest Ticket Price" },
    { value: "price-highest", label: "Highest Ticket Price" },
  ],
};

// PROJECT_TYPES/CATEGORIES/GENRES used to live here as hardcoded arrays;
// they're now admin-managed via AdminProjectTaxonomyPanel and served live
// from /api/v1/project-types (see src/lib/useProjectTaxonomy.ts).
export type ProjectPageFilters = {
  STATUS_OPTIONS: FilterOption[];
  SORT_OPTIONS: FilterOption[];
};

export const projectFilters: ProjectPageFilters = {
  STATUS_OPTIONS: [
    { value: "All", label: "All Status" },
    { value: "Open", label: "New" },
    { value: "Verified", label: "Verified" },
    { value: "Pro", label: "Pro Members" },
    { value: "Premium", label: "Premium Members" },
  ],
  SORT_OPTIONS: [
    { value: "most-popular", label: "Most Reviewed" },
    { value: "best-rated", label: "Best Rated" },
    { value: "trending", label: "Trending" },
    { value: "duration-short", label: "Shortest Duration" },
    { value: "duration-long", label: "Longest Duration" },
    { value: "premium-members", label: "Premium Members" },
  ],
};
