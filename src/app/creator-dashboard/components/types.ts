export type NavSection =
  | "dashboard"
  | "alerts"
  | "my-profile"
  | "offers"
  | "submissions"
  | "submit-festival"
  | "create-project"
  | "my-projects"
  | "download-requests"
  | "wishlist"
  | "laurels"
  | "ad-creator"
  | "logo-buttons"
  | "results"
  | "marketing"
  | "design-services"
  | "rent-sale"
  | "workshops"
  | "help-center"
  | "tickets"
  | "edit-profile"
  | "account-settings"
  | "notifications"
  | "payment-setup"
  | "transactions-payouts"
  | "payouts"
  | "withdraw"
  | "reports"
  | "reviews"
  | "api-webhooks"
  | "integration"
  | "role-management"
  | "upgrade"
  | "upgrade-checkout"
  | "support";

export type MediaItem = { id: number; type: 'file' | 'link'; url: string; name: string; title?: string };

export type NewsItem = {
  id: number;
  newsName: string;
  publisherName: string;
  thumbnailUrl: string;
  newsUrl: string;
};
