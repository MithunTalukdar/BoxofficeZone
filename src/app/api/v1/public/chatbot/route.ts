import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

const PREVIEW_CHATBOT_CATEGORIES = [
  {
    id: "preview-submit",
    key: "submit-project",
    label: "Submit My Project",
    icon: "upload",
    isSupportLink: false,
    introText: null,
    ctaLabel: null,
    ctaUrl: null,
    supportEmail: null,
    supportHours: null,
    questions: [
      {
        id: "q-upload",
        question: "How do I upload & submit a project?",
        answer: "Create a Creator account, open My Projects → Add Project to upload your film, trailer, poster, and credits, then submit directly to matching festivals in one click.",
      },
      {
        id: "q-formats",
        question: "What video & media formats are supported?",
        answer: "MP4 (H.264), MOV, Vimeo or YouTube links for screeners, plus high-resolution JPG, PNG, or WebP for posters and stills.",
      },
      {
        id: "q-withdraw",
        question: "Can I edit my submission before selection?",
        answer: "Yes — until an organizer finalizes your submission status, you can update your screener, press kit, or cover letter right from your dashboard.",
      },
    ],
  },
  {
    id: "preview-festivals",
    key: "find-festivals",
    label: "Discover Festivals",
    icon: "festival",
    isSupportLink: false,
    introText: null,
    ctaLabel: null,
    ctaUrl: null,
    supportEmail: null,
    supportHours: null,
    questions: [
      {
        id: "q-filter",
        question: "How do I find the right festival for my work?",
        answer: "Head to the Festivals catalog and filter by category, genre, deadline status, accreditation, and entry fee — no sign-up required to browse.",
      },
      {
        id: "q-laurels",
        question: "How do official laurels and results work?",
        answer: "Once a festival publishes official results, selected and awarded projects automatically unlock downloadable laurels and digital certificates.",
      },
    ],
  },
  {
    id: "preview-tickets",
    key: "tickets",
    label: "Tickets & Passes",
    icon: "ticket",
    isSupportLink: false,
    introText: null,
    ctaLabel: null,
    ctaUrl: null,
    supportEmail: null,
    supportHours: null,
    questions: [
      {
        id: "q-buy",
        question: "How do I book festival screening passes?",
        answer: "Open any festival with active tickets or visit the Tickets Marketplace, choose your venue, date, and pass tier, and receive instant QR e-tickets at checkout.",
      },
      {
        id: "q-refund",
        question: "Can I check ticket perks before buying?",
        answer: "Every ticket tier displays included perks (red carpet access, Q&A seating, lounge entry) directly on the glass pass card before checkout.",
      },
    ],
  },
  {
    id: "preview-support",
    key: "contact-support",
    label: "Festival Concierge & Support",
    icon: "support",
    isSupportLink: true,
    introText: "Need direct assistance with submissions, ticket passes, or hosting your own festival? Reach our concierge team anytime.",
    ctaLabel: "Open Support Desk",
    ctaUrl: null,
    supportEmail: "support@boxofficezone.com",
    supportHours: "Mon–Sat · 24h response SLA",
    questions: [],
  },
];

export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: PREVIEW_CHATBOT_CATEGORIES });
  const categories = await prisma.chatbotCategory.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: {
      questions: {
        where: { isActive: true },
        orderBy: { order: "asc" },
      },
    },
  });

  return NextResponse.json({ data: categories });
}
