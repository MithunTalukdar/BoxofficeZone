// Original category copy shared by the seeder and the database-free local catalog.
type Item = { title: string; desc: string };

type Row = {
  slug: string;
  heroLabel: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  benefits: Item[];
  howItWorksHeading: string;
  steps: Item[];
  ctaHeading: string;
  ctaSubtitle: string;
  ctaButtonText: string;
  ctaButtonLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
  eventTypeFilter: string | null;
  onlineOnly: boolean;
};

export const categoryDefaults: Row[] = [
  {
    slug: "film-festivals",
    heroLabel: "Film Festivals",
    heroTitleLine1: "Get your film in front of",
    heroTitleLine2: "the right audience.",
    heroSubtitle:
      "A film festival is a curated, juried screening event — filmmakers submit finished work, a programming team and jury select what plays, and selected films screen for judges, industry guests, and ticketed audiences. BoxOfficeZone runs the whole process end to end.",
    aboutHeading: "What is a film festival, and how does it work?",
    aboutBody:
      "A film festival brings together filmmakers and audiences around a curated slate of features, shorts, and documentaries. Organizers open a submission window with categories and entry fees, filmmakers submit their finished film along with credits and a synopsis, a jury reviews and scores every entry, and the strongest work is selected to screen — either in a physical venue or online. Selected filmmakers get exposure, industry attention, and often awards or distribution opportunities; audiences get first access to new, curated storytelling.\n\nOn BoxOfficeZone, organizers set up categories, deadlines, and fees, filmmakers submit and pay in one flow, judges score everything from their dashboard, and results, awards, and (for online festivals) screenings all run through the same platform.",
    benefits: [
      { title: "Reach filmmakers worldwide", desc: "List your festival where creators are already searching, and accept submissions from anywhere without extra tooling." },
      { title: "Structured judging", desc: "Judges score every submission against your categories and criteria, with results tracked automatically — no spreadsheets." },
      { title: "Built-in payments", desc: "Entry fees, discount codes, and (if you sell them) tickets are all collected and tracked through BoxOfficeZone." },
      { title: "One dashboard for everything", desc: "Submissions, judging, results, and communication with filmmakers all live in a single organizer dashboard." },
    ],
    howItWorksHeading: "How a film festival works on BoxOfficeZone",
    steps: [
      { title: "Set up your festival", desc: "Create your festival, add categories (e.g. Feature Film, Short Film), set deadlines, and set your entry fees." },
      { title: "Open submissions", desc: "Filmmakers create a project, submit it to your festival, and pay their entry fee — all in one flow." },
      { title: "Judge & select", desc: "Your judging panel scores every submission from their own dashboard, so you always know where each entry stands." },
      { title: "Announce results", desc: "Publish selections and awards — filmmakers see their status update instantly in their own dashboard." },
    ],
    ctaHeading: "Ready to run your festival?",
    ctaSubtitle: "Set up your film festival in minutes and start accepting submissions from filmmakers everywhere.",
    ctaButtonText: "Create Your Festival",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Film Festival",
    onlineOnly: false,
  },
  {
    slug: "script-contests",
    heroLabel: "Script Contests",
    heroTitleLine1: "Your screenplay,",
    heroTitleLine2: "read by real judges.",
    heroSubtitle:
      "A screenwriting contest is a juried competition for unproduced scripts — writers submit a screenplay or teleplay, readers and judges score it on craft and story, and the strongest scripts win recognition, feedback, and industry visibility.",
    aboutHeading: "What is a script contest, and how does it work?",
    aboutBody:
      "A screenwriting (or script) contest judges the written page, not a finished film. Writers submit a screenplay, pilot, or teleplay in PDF form, organizers assign it to a category (feature, short, TV pilot, and so on), and a panel of readers or judges scores it on story, structure, dialogue, and craft. Winners and finalists typically receive an award, written feedback, and exposure to producers, agencies, or industry judges — often the first real validation a script gets outside a writer's own circle.\n\nOn BoxOfficeZone, writers upload their script as their submission, pay the entry fee for their category, and can track their status the whole way through. Organizers manage categories, deadlines, and judging from one dashboard, exactly like a film festival — just built around a script instead of a finished film.",
    benefits: [
      { title: "Reach writers everywhere", desc: "Your contest is discoverable to screenwriters searching for legitimate places to submit their work." },
      { title: "Structured, fair scoring", desc: "Every script is read and scored by your judging panel against the same criteria, tracked automatically." },
      { title: "Simple submission flow", desc: "Writers upload their script and pay their entry fee in one step — no separate forms or file-sharing links." },
      { title: "Clear results for writers", desc: "Selection status, notes, and awards appear directly in each writer's own dashboard." },
    ],
    howItWorksHeading: "How a script contest works on BoxOfficeZone",
    steps: [
      { title: "Set up your contest", desc: "Create categories for the script types you accept (Feature, Short, TV Pilot), set deadlines and entry fees." },
      { title: "Collect submissions", desc: "Writers submit their script and pay their entry fee through BoxOfficeZone." },
      { title: "Read & score", desc: "Your readers and judges score every script from their dashboard — no shared drives, no lost files." },
      { title: "Announce winners", desc: "Publish placements and feedback — writers see their results the moment you publish." },
    ],
    ctaHeading: "Ready to launch your script contest?",
    ctaSubtitle: "Set up your screenwriting competition in minutes and start reading submissions from writers everywhere.",
    ctaButtonText: "Create Your Contest",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Screenwriting Contest",
    onlineOnly: false,
  },
  {
    slug: "photography-contests",
    heroLabel: "Photography Contests",
    heroTitleLine1: "Your best shot,",
    heroTitleLine2: "seen by the right eyes.",
    heroSubtitle:
      "A photography contest is a juried competition where photographers submit their strongest images, judges score them by category, and winning work is exhibited, published, or awarded — a chance to be seen and recognized outside your own portfolio.",
    aboutHeading: "What is a photography contest, and how does it work?",
    aboutBody:
      "A photography contest invites photographers to submit their strongest work — often organized into categories like portrait, landscape, documentary, or street photography. Entrants upload high-resolution images along with a title and short description, a panel of judges scores each entry on composition, technical quality, and originality, and winning and shortlisted work is typically exhibited (in person or online), published, or awarded prizes and recognition.\n\nOn BoxOfficeZone, photographers submit their images as their entry, choose a category, and pay the entry fee in one flow. Organizers set up categories and deadlines, judges score every submission from their dashboard, and results are published straight to each photographer's account.",
    benefits: [
      { title: "Reach photographers everywhere", desc: "Your contest is discoverable to photographers actively looking for places to submit their work." },
      { title: "Category-based judging", desc: "Score entries by category with a consistent process — no manual tracking across email or shared folders." },
      { title: "Simple image submission", desc: "Photographers upload their images and pay in one step, right alongside their submission." },
      { title: "Clear results for entrants", desc: "Selection status and awards show up directly in each photographer's own dashboard." },
    ],
    howItWorksHeading: "How a photography contest works on BoxOfficeZone",
    steps: [
      { title: "Set up your contest", desc: "Create your photography categories, set deadlines, and set entry fees per category." },
      { title: "Collect entries", desc: "Photographers submit their images and pay their entry fee through BoxOfficeZone." },
      { title: "Judge & shortlist", desc: "Your judging panel scores every entry from their dashboard, category by category." },
      { title: "Announce winners", desc: "Publish results and awards — photographers see their status update instantly." },
    ],
    ctaHeading: "Ready to launch your photography contest?",
    ctaSubtitle: "Set up your contest in minutes and start accepting entries from photographers everywhere.",
    ctaButtonText: "Create Your Contest",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Photography Contest",
    onlineOnly: false,
  },
  {
    slug: "music-contests",
    heroLabel: "Music Contests",
    heroTitleLine1: "Your music,",
    heroTitleLine2: "judged on its merits.",
    heroSubtitle:
      "A music contest is a juried competition where artists submit a track, EP, or performance video, judges score it by genre and category, and winners get recognition, exposure, and often placement or airplay opportunities.",
    aboutHeading: "What is a music contest, and how does it work?",
    aboutBody:
      "A music contest lets artists and bands submit original music — a single track, an EP, or a performance video — into genre or format categories. Judges listen to and score every entry on composition, performance, and production quality, and top entries typically win recognition, prize money, or exposure such as playlist placement, festival slots, or media coverage.\n\nOn BoxOfficeZone, artists submit their track or video as their entry, select a category, and pay the entry fee in the same flow. Organizers manage categories, deadlines, and judging from one dashboard, and results publish straight to each artist's account — the same structure as a film festival, built around music instead of film.",
    benefits: [
      { title: "Reach artists everywhere", desc: "Your contest is discoverable to musicians actively looking for places to enter their work." },
      { title: "Genre-based judging", desc: "Score entries by category and genre with a consistent, trackable process." },
      { title: "Simple track submission", desc: "Artists upload their track or video and pay their entry fee in one step." },
      { title: "Clear results for artists", desc: "Selection status and awards appear directly in each artist's own dashboard." },
    ],
    howItWorksHeading: "How a music contest works on BoxOfficeZone",
    steps: [
      { title: "Set up your contest", desc: "Create your music categories (by genre or format), set deadlines and entry fees." },
      { title: "Collect entries", desc: "Artists submit their track or performance video and pay their entry fee through BoxOfficeZone." },
      { title: "Judge & score", desc: "Your judging panel listens to and scores every entry from their dashboard." },
      { title: "Announce winners", desc: "Publish results and awards — artists see their status update instantly." },
    ],
    ctaHeading: "Ready to launch your music contest?",
    ctaSubtitle: "Set up your contest in minutes and start accepting entries from artists everywhere.",
    ctaButtonText: "Create Your Contest",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Music Contest",
    onlineOnly: false,
  },
  {
    slug: "online-festival",
    heroLabel: "Online Festivals",
    heroTitleLine1: "One festival.",
    heroTitleLine2: "No borders.",
    heroSubtitle:
      "Run your entire festival — submissions, screenings, judging, and ticketing — fully online, with the same tools as a physical event.",
    aboutHeading: "What is an online festival, and how does it work?",
    aboutBody:
      "An online festival runs the same way a physical festival does — submissions, a jury, selections, and an audience — except the screening itself happens virtually instead of in a venue. Selected films, scripts, photos, or music stream (or display) directly on BoxOfficeZone with secure, time-limited access for judges and ticket buyers, so there's no venue to book, no shipping physical screeners, and no capacity limit on your audience.\n\nOn BoxOfficeZone, you set up your festival exactly like a physical one — categories, deadlines, fees — then turn on online screening and voting so judges and ticketed audiences can watch and score from anywhere in the world.",
    benefits: [
      { title: "Global reach", desc: "No venue, no travel, no capacity limits — your festival is open to creators and audiences anywhere in the world." },
      { title: "Virtual screening", desc: "Selected projects screen directly on BoxOfficeZone with secure, time-limited streaming links for judges and ticket buyers." },
      { title: "Remote judging", desc: "Your judging panel scores every submission online — no shipping screeners, no scheduling around a single venue." },
      { title: "Lower overhead", desc: "Skip venue rental, print costs, and travel logistics — run a full-scale festival at a fraction of the cost." },
    ],
    howItWorksHeading: "How an online festival works",
    steps: [
      { title: "Set up your online festival", desc: "Choose an online event type in Manage Festivals and set your dates, categories, and fees — same as any other festival." },
      { title: "Collect submissions", desc: "Creators submit their projects and pay entry fees through BoxOfficeZone, exactly like a physical festival." },
      { title: "Screen & judge remotely", desc: "Turn on Manage Online Screening and Manage Voting so judges and ticketed audiences can watch and score from anywhere." },
      { title: "Announce winners", desc: "Publish results and issue awards — all tracked and visible to creators from their My Zone dashboard." },
    ],
    ctaHeading: "Ready to go online?",
    ctaSubtitle: "Set up your online festival in minutes and start accepting submissions from creators everywhere.",
    ctaButtonText: "Create Your Online Festival",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: null,
    onlineOnly: true,
  },
  {
    slug: "drama-festivals",
    heroLabel: "Drama Festivals",
    heroTitleLine1: "Bring your production",
    heroTitleLine2: "to the stage.",
    heroSubtitle:
      "A drama or theatre festival is a curated program of live stage productions — companies and performers submit their work, a jury or programming panel selects the lineup, and selected productions perform for judges and ticketed audiences.",
    aboutHeading: "What is a drama festival, and how does it work?",
    aboutBody:
      "A drama festival brings together theatre companies, directors, and performers around a curated program of live productions — plays, one-act pieces, devised theatre, and more. Organizers open a submission window with categories and entry fees, companies submit their production details (script, cast, runtime, and often a recording or excerpt), a jury reviews and scores every entry, and the strongest work is selected to perform. Selected productions get a stage, an audience, industry attention, and often awards.\n\nOn BoxOfficeZone, organizers set up categories, deadlines, and fees, companies submit and pay in one flow, judges score everything from their dashboard, and results and awards run through the same platform — the same structure as a film festival, built around live theatre.",
    benefits: [
      { title: "Reach theatre companies everywhere", desc: "Your festival is discoverable to drama companies and performers actively looking for stages to submit to." },
      { title: "Structured judging", desc: "Judges score every submission against your categories and criteria, with results tracked automatically." },
      { title: "Built-in payments", desc: "Entry fees, discount codes, and (if you sell them) tickets are all collected and tracked through BoxOfficeZone." },
      { title: "One dashboard for everything", desc: "Submissions, judging, results, and communication with companies all live in a single organizer dashboard." },
    ],
    howItWorksHeading: "How a drama festival works on BoxOfficeZone",
    steps: [
      { title: "Set up your festival", desc: "Create your festival, add categories (e.g. One-Act, Full Production, Devised Theatre), set deadlines, and set entry fees." },
      { title: "Open submissions", desc: "Companies submit their production details and pay their entry fee — all in one flow." },
      { title: "Judge & select", desc: "Your judging panel scores every submission from their own dashboard, so you always know where each entry stands." },
      { title: "Announce results", desc: "Publish selections and awards — companies see their status update instantly in their own dashboard." },
    ],
    ctaHeading: "Ready to run your drama festival?",
    ctaSubtitle: "Set up your festival in minutes and start accepting submissions from theatre companies everywhere.",
    ctaButtonText: "Create Your Festival",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Theatre / Drama",
    onlineOnly: false,
  },
  {
    slug: "dance-festival",
    heroLabel: "Dance Festivals",
    heroTitleLine1: "Your choreography,",
    heroTitleLine2: "on the biggest stages.",
    heroSubtitle:
      "A dance festival or contest is a juried competition where dancers and companies submit a performance, judges score it on technique and artistry, and winners get recognition, exposure, and often a stage at the live event.",
    aboutHeading: "What is a dance festival, and how does it work?",
    aboutBody:
      "A dance festival invites dancers, choreographers, and companies to submit a performance — solo, duet, or group — into style or category divisions (contemporary, classical, hip-hop, and more). Entrants submit a video of their performance along with details on choreography and music, a panel of judges scores each entry on technique, artistry, and execution, and top entries are selected to perform live, win awards, or gain recognition and exposure.\n\nOn BoxOfficeZone, dancers submit their performance video as their entry, choose a category, and pay the entry fee in one flow. Organizers manage categories, deadlines, and judging from one dashboard, and results publish straight to each dancer's account.",
    benefits: [
      { title: "Reach dancers everywhere", desc: "Your festival is discoverable to dancers and companies actively looking for places to enter their work." },
      { title: "Category-based judging", desc: "Score entries by style and category with a consistent, trackable process." },
      { title: "Simple video submission", desc: "Dancers upload their performance video and pay their entry fee in one step." },
      { title: "Clear results for entrants", desc: "Selection status and awards appear directly in each dancer's own dashboard." },
    ],
    howItWorksHeading: "How a dance festival works on BoxOfficeZone",
    steps: [
      { title: "Set up your festival", desc: "Create your dance categories (by style or division), set deadlines and entry fees." },
      { title: "Collect entries", desc: "Dancers submit their performance video and pay their entry fee through BoxOfficeZone." },
      { title: "Judge & score", desc: "Your judging panel watches and scores every entry from their dashboard." },
      { title: "Announce winners", desc: "Publish results and awards — dancers see their status update instantly." },
    ],
    ctaHeading: "Ready to launch your dance festival?",
    ctaSubtitle: "Set up your festival in minutes and start accepting entries from dancers everywhere.",
    ctaButtonText: "Create Your Festival",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Dance Contest",
    onlineOnly: false,
  },
  {
    slug: "art-craft-exhibition",
    heroLabel: "Art & Craft Exhibitions",
    heroTitleLine1: "Your work,",
    heroTitleLine2: "on display.",
    heroSubtitle:
      "An art & craft exhibition is a curated showcase where artists and makers submit their work, a jury selects what's exhibited, and selected pieces are shown — in person or online — to judges, collectors, and the public.",
    aboutHeading: "What is an art & craft exhibition, and how does it work?",
    aboutBody:
      "An art & craft exhibition invites artists, makers, and artisans to submit their work — paintings, sculpture, ceramics, textiles, mixed media, and more. Entrants submit images of their piece along with a title, medium, and description, a jury reviews and scores each entry, and selected work is exhibited (in a gallery or online), often alongside awards, sales opportunities, and press coverage.\n\nOn BoxOfficeZone, artists submit their piece as their entry, choose a category, and pay the entry fee in one flow. Organizers set up categories and deadlines, judges score every submission from their dashboard, and results are published straight to each artist's account.",
    benefits: [
      { title: "Reach artists and makers everywhere", desc: "Your exhibition is discoverable to artists actively looking for places to submit their work." },
      { title: "Category-based judging", desc: "Score entries by medium or category with a consistent, trackable process." },
      { title: "Simple image submission", desc: "Artists upload images of their piece and pay in one step, right alongside their submission." },
      { title: "Clear results for entrants", desc: "Selection status and awards show up directly in each artist's own dashboard." },
    ],
    howItWorksHeading: "How an art & craft exhibition works on BoxOfficeZone",
    steps: [
      { title: "Set up your exhibition", desc: "Create your categories by medium (Painting, Sculpture, Ceramics, and more), set deadlines and entry fees." },
      { title: "Collect entries", desc: "Artists submit images of their work and pay their entry fee through BoxOfficeZone." },
      { title: "Judge & shortlist", desc: "Your judging panel scores every entry from their dashboard, category by category." },
      { title: "Announce selections", desc: "Publish results and awards — artists see their status update instantly." },
    ],
    ctaHeading: "Ready to launch your exhibition?",
    ctaSubtitle: "Set up your exhibition in minutes and start accepting entries from artists everywhere.",
    ctaButtonText: "Create Your Exhibition",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Art & Craft",
    onlineOnly: false,
  },
  {
    slug: "workshops",
    heroLabel: "Workshops",
    heroTitleLine1: "Learn from",
    heroTitleLine2: "working professionals.",
    heroSubtitle:
      "A workshop or master class is a hands-on learning event — participants apply or register, an expert leads sessions on craft or technique, and attendees leave with real skills and, often, direct feedback on their own work.",
    aboutHeading: "What is a workshop, and how does it work?",
    aboutBody:
      "A workshop (or master class) is a structured learning event led by an experienced practitioner — a director, cinematographer, choreographer, or working artist teaching craft and technique to a group of participants. Organizers set the topic, format, and schedule; participants register or apply and pay a fee; and the workshop runs live, either in person or online, often with hands-on exercises or feedback on participants' own work.\n\nOn BoxOfficeZone, organizers set up a workshop the same way they'd set up a festival — categories, dates, and fees — and participants register and pay in one flow, with everything tracked from the same organizer dashboard.",
    benefits: [
      { title: "Reach participants everywhere", desc: "Your workshop is discoverable to creators actively looking for places to learn and grow their craft." },
      { title: "Simple registration", desc: "Participants register and pay their fee in one step — no separate forms or payment links." },
      { title: "Flexible format", desc: "Run it in person or fully online — the same booking and payment flow either way." },
      { title: "One dashboard for everything", desc: "Registrations, payments, and communication with participants all live in a single organizer dashboard." },
    ],
    howItWorksHeading: "How a workshop works on BoxOfficeZone",
    steps: [
      { title: "Set up your workshop", desc: "Create your workshop, set the date, format, and registration fee." },
      { title: "Open registration", desc: "Participants register and pay their fee through BoxOfficeZone." },
      { title: "Run the session", desc: "Lead your workshop in person or online — registrations and attendance are already tracked." },
      { title: "Follow up", desc: "Reach registered participants directly from your dashboard for feedback, recordings, or next sessions." },
    ],
    ctaHeading: "Ready to run your workshop?",
    ctaSubtitle: "Set up your workshop in minutes and start accepting registrations from creators everywhere.",
    ctaButtonText: "Create Your Workshop",
    ctaButtonLink: "/organizer-dashboard?section=manage-festivals",
    ctaSecondaryText: "Explore Festivals →",
    ctaSecondaryLink: "/festivals",
    eventTypeFilter: "Workshop & Master Class",
    onlineOnly: false,
  },
];
