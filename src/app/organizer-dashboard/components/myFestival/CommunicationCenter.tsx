import { SectionCard, StatTile } from "./shared";

// No messaging/notification-inbox model exists yet — sample content until that's built.
const SAMPLE = {
  recentMessages: 5,
  unreadEmails: 12,
  supportTickets: 1,
  announcements: 2,
  notifications: 8,
};

export default function CommunicationCenter() {
  return (
    <SectionCard
      title="Communication Center"
      sample
      subtitle="Unified inbox — coming soon"
      icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>}
    >
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
        <StatTile label="Recent Messages" value={SAMPLE.recentMessages} />
        <StatTile label="Unread Emails" value={SAMPLE.unreadEmails} />
        <StatTile label="Support Tickets" value={SAMPLE.supportTickets} />
        <StatTile label="Announcements" value={SAMPLE.announcements} />
        <StatTile label="Notifications" value={SAMPLE.notifications} />
      </div>
    </SectionCard>
  );
}
