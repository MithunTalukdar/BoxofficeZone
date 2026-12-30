export const MAX_TICKET_ATTACHMENTS = 3;
export const MAX_TICKET_ATTACHMENT_SIZE_MB = 4;
export const ACCEPTED_ATTACHMENT_TYPES = "image/*,application/pdf,.doc,.docx,.txt";

export function isTicketAttachmentTooLarge(file: File) {
  return file.size > MAX_TICKET_ATTACHMENT_SIZE_MB * 1024 * 1024;
}

export function isAcceptedAttachmentType(file: File) {
  return (
    file.type.startsWith("image/") ||
    file.type === "application/pdf" ||
    file.type === "text/plain" ||
    file.name.toLowerCase().endsWith(".doc") ||
    file.name.toLowerCase().endsWith(".docx")
  );
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type TicketAttachmentDTO = {
  id: string;
  fileName: string;
  fileType: string | null;
  fileSize: string | null;
  url: string;
};

export type TicketMessageDTO = {
  id: string;
  senderType: "user" | "admin";
  senderId: string | null;
  body: string;
  createdAt: string;
  attachments: TicketAttachmentDTO[];
};

export type SupportTicketDTO = {
  id: string;
  seq: number;
  subject: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  status: "Raised" | "In Progress" | "Resolved";
  submitterType: "creator" | "organizer";
  unreadForRequester: boolean;
  unreadForAdmin: boolean;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessageDTO[];
};

export const SUPPORT_TICKETS_UPDATED_EVENT = "supportTicketsUpdated";

export function ticketNumber(seq: number) {
  return `SPT-${1000 + seq}`;
}

export function isImageAttachment(a: { fileType: string | null; url: string }) {
  return (a.fileType ?? "").startsWith("image/") || a.url.startsWith("data:image/");
}

// Chrome/Firefox block top-level navigation straight to large data: URLs (an
// anti-phishing measure), so opening an attachment "View" link with
// href={dataUrl} target="_blank" silently does nothing. Converting to a
// blob: URL first sidesteps that restriction.
export function dataUrlToBlobUrl(dataUrl: string): string {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = /data:([^;]+);base64/.exec(header);
  const mime = mimeMatch?.[1] ?? "application/octet-stream";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: mime });
  return URL.createObjectURL(blob);
}
