import termsJson from "./termsData.json";

export interface PolicyDocument {
  slug: string;
  jsonKey: keyof typeof termsJson;
  title: string;
  description: string;
  iconName: string; // Used to dynamically choose Lucide icons
  searchTags: string[];
}

export interface PolicyCategory {
  id: string;
  title: string;
  description: string;
  items: PolicyDocument[];
}

export const policyCategories: PolicyCategory[] = [
  {
    id: "general",
    title: "General Agreements",
    description: "Core terms governing the relationship between you and BoxOfficeZone.",
    items: [
      {
        slug: "terms-of-use",
        jsonKey: "Terms of Use",
        title: "Terms of Use",
        description: "General guidelines and legal bounds for browsing and utilizing BoxOfficeZone.",
        iconName: "FileText",
        searchTags: ["use", "agreement", "website", "legal", "rules", "general"],
      },
      {
        slug: "terms-and-conditions",
        jsonKey: "Terms & Conditions",
        title: "Terms & Conditions",
        description: "Comprehensive legal agreement setting out platform services and usage terms.",
        iconName: "FileText",
        searchTags: ["terms", "conditions", "agreement", "contract", "general"],
      },
      {
        slug: "legal-notice",
        jsonKey: "Legal Notice",
        title: "Legal Notice",
        description: "Important information regarding the legal operator of the platform and disclaimers.",
        iconName: "Scale",
        searchTags: ["legal", "notice", "disclaimer", "liability", "operator"],
      },
      {
        slug: "about-us",
        jsonKey: "About Us",
        title: "About Us",
        description: "Learn more about our mission, vision, and core values.",
        iconName: "Info",
        searchTags: ["about", "mission", "vision", "team", "boxofficezone"],
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy & Security",
    description: "How we collect, secure, and handle your personal and professional data.",
    items: [
      {
        slug: "privacy-policy",
        jsonKey: "Privacy Policy",
        title: "Privacy Policy",
        description: "Detailed overview of your privacy rights and how we safeguard your information.",
        iconName: "Shield",
        searchTags: ["privacy", "data", "gdpr", "personal", "information", "security"],
      },
      {
        slug: "data-policy",
        jsonKey: "Data Policy Page",
        title: "Data Policy",
        description: "Policies specific to creator IP rights, submissions, and organizer data handling.",
        iconName: "Database",
        searchTags: ["data", "submissions", "creator", "ip", "intellectual", "property"],
      },
      {
        slug: "cookie-settings",
        jsonKey: "Cookie Settings",
        title: "Cookie Settings",
        description: "Information about how we use cookies and tracking technologies.",
        iconName: "Cookie",
        searchTags: ["cookie", "cookies", "tracking", "analytics", "preferences"],
      },
    ],
  },
  {
    id: "financial",
    title: "Subscriptions & Refunds",
    description: "Details regarding paid membership tiers, ticketing commissions, and refund procedures.",
    items: [
      {
        slug: "pricing-policy",
        jsonKey: "Pricing Policy",
        title: "Pricing Policy",
        description: "Platform fee structures, transaction costs, commissions, and organizer plans.",
        iconName: "CreditCard",
        searchTags: ["pricing", "fees", "commission", "ticketing", "charge", "payment"],
      },
      {
        slug: "membership-terms",
        jsonKey: "Membership Terms",
        title: "Membership Terms",
        description: "Rules for Pro and Premium subscriptions for creators and event hosts.",
        iconName: "Layers",
        searchTags: ["membership", "pro", "premium", "subscription", "billing", "renew"],
      },
      {
        slug: "refund-and-cancellation-policy",
        jsonKey: "Refund & Cancellation Policy",
        title: "Refund & Cancellation Policy",
        description: "Refund eligibility terms for submission fees, ticket sales, and subscriptions.",
        iconName: "RefreshCw",
        searchTags: ["refund", "cancellation", "tickets", "fees", "chargeback", "return"],
      },
    ],
  },
  {
    id: "regulations",
    title: "Platform Regulations",
    description: "Guidelines and restrictions tailored to festivals, submitters, and account health.",
    items: [
      {
        slug: "terms-of-festivals",
        jsonKey: "Terms of Festivals",
        title: "Terms of Festivals",
        description: "Legal and professional obligations for organizers listing and managing events.",
        iconName: "Award",
        searchTags: ["festival", "organizer", "host", "rules", "judging", "events"],
      },
      {
        slug: "terms-of-submitters",
        jsonKey: "Terms of Submitters",
        title: "Terms of creators",
        description: "Rules governing creators submitting films, scripts, music, and art.",
        iconName: "UserCheck",
        searchTags: ["submitter", "creator", "artist", "submission", "eligibility"],
      },
      {
        slug: "deactivation-policy",
        jsonKey: "Deactivation Policy",
        title: "Deactivation Policy",
        description: "Procedures and grounds for voluntary closure or platform-initiated deactivation.",
        iconName: "UserX",
        searchTags: ["deactivate", "delete", "suspend", "terminate", "close", "violation"],
      },
      {
        slug: "support",
        jsonKey: "Support",
        title: "Support Help & FAQ",
        description: "Guidelines and contact information for support and resolving technical issues.",
        iconName: "HelpCircle",
        searchTags: ["support", "help", "faq", "contact", "issue", "assistance"],
      },
    ],
  },
];

export const allPolicyDocuments: PolicyDocument[] = policyCategories.flatMap(
  (category) => category.items
);

export const getDocumentBySlug = (slug: string): PolicyDocument | undefined => {
  return allPolicyDocuments.find((doc) => doc.slug === slug);
};

export const getDocumentContent = (jsonKey: keyof typeof termsJson): string => {
  return termsJson[jsonKey] || "";
};
