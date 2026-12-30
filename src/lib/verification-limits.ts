// Shared limits for the verification popups (festival, creator, organizer):
// up to 5 optional attachments of 1 MB each, and up to 5 optional links.
// Kept free of server/zod imports so client components can use it.
export const VERIFICATION_MAX_FILES = 5;
export const VERIFICATION_MAX_LINKS = 5;
export const VERIFICATION_MAX_FILE_BYTES = 1024 * 1024;
