import { createHash } from "node:crypto";

export const projectProofCookie = "boz-project-verified";
export const projectProofSeconds = 600;
export const projectProofPath = "/api/v1/public/quick-project";

const otpIdentifier = (email: string) => "quick-project-otp:" + email.trim().toLowerCase();
const digest = (input: string) => createHash("sha256").update(input).digest("hex");
export const proofKey = (token: string) => "quick-project-proof:" + digest(token);
export const projectOwnerKey = (email: string) => digest(otpIdentifier(email));
