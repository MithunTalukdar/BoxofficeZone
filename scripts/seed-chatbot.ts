import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

type SeedQuestion = { question: string; answer: string };
type SeedCategory = {
  key: string;
  label: string;
  icon: string;
  isSupportLink?: boolean;
  introText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  supportEmail?: string;
  supportHours?: string;
  questions?: SeedQuestion[];
};

const CATEGORIES: SeedCategory[] = [
  {
    key: "submit-project",
    label: "Submit My Project",
    icon: "upload",
    questions: [
      { question: "How do I create an account?", answer: "Click Sign Up, choose Creator, verify your email, complete your profile, and start uploading your projects." },
      { question: "I forgot my password.", answer: "Click \"Forgot Password,\" enter your email address, and follow the reset instructions." },
      { question: "How do I verify my email?", answer: "Open the verification email and click the verification link. If you don't receive it, request a new verification email." },
      { question: "How do I edit my profile?", answer: "Go to My Profile → Edit Profile, update your details, and click Save." },
      { question: "Can I upload my portfolio?", answer: "Yes. You can upload your biography, profile photo, trailer, website, IMDb link, social media links, awards, and project portfolio." },
      { question: "How do I upload a Project?", answer: "Go to My Projects → Add Project and upload your project, trailer, poster, synopsis, crew, members, teams and supporting documents." },
      { question: "What video & Image formats are supported?", answer: "MP4 (H.264), MOV, Vimeo links, YouTube links. Jpeg, .jpg, .webp, .png and other supported formats as listed in the upload guidelines." },
      { question: "Can I edit or withdraw my project after submission?", answer: "Yes, unless the festival has finalized the submission status. You can update files, withdraw your project, until the organizer change status. With Submission protection you can extend your project withdraw & refund eligibility before festival final deadline. Refund eligibility depends on the organizer's refund policy." },
      { question: "How many projects can I upload?", answer: "You can upload Unlimited Project, depending on Membership Plans." },
    ],
  },
  {
    key: "find-festivals",
    label: "Find Festivals",
    icon: "festival",
    questions: [
      { question: "Find festivals for my Project", answer: "Visit the festival page and use filter based on your project's category, runtime, country, budget, deadlines, and previous selections." },
      { question: "Which festivals are free?", answer: "Visit the festival page, use filter Entry fees 0 and view festivals without entry fees." },
      { question: "Which festivals are closing this week?", answer: "Visit the festival page. Use filter Entry Deadline and view festivals." },
      { question: "How do I submit?", answer: "Select a project, choose a festival, review the submission requirements, complete payment (if required) and submit." },
      { question: "Can I submit to multiple festivals?", answer: "Yes. Multi-select festivals and submit in one checkout." },
      { question: "What is a waiver code?", answer: "A waiver code reduces or removes the submission fee & ticket fee. Enter it during checkout." },
      { question: "What is my submission status?", answer: "Open My Submissions to view its current status." },
      { question: "Why was my payment declined?", answer: "Common reasons include insufficient funds, incorrect card details, bank restrictions, expired cards, or payment gateway issues." },
    ],
  },
  {
    key: "buy-tickets",
    label: "Buy Tickets",
    icon: "ticket",
    questions: [
      { question: "How do I buy tickets?", answer: "Visit the festival page, choose your event, select tickets, and complete payment." },
      { question: "Can I transfer my ticket?", answer: "Yes, you can share your tickets to anyone." },
      { question: "Where can I review festivals?", answer: "After participating and selected, you can leave ratings and reviews to all festivals." },
    ],
  },
  {
    key: "manage-festival",
    label: "Manage My Festival",
    icon: "megaphone",
    questions: [
      { question: "How do I create a festival?", answer: "Go to Manage Festivals and complete the festival setup, including deadlines, categories, venues, awards, ticketing, and contact information." },
      { question: "How do I review submissions?", answer: "Open My Submissions and use filters for category, status, runtime, country, or score." },
      { question: "How do I accept projects?", answer: "Select the projects and update their status to Official Selection, Nominee, Finalist, Winner, or any status." },
      { question: "How do I assign judges?", answer: "Go to Manage Judges, invite judges, assign categories, and set Judges." },
      { question: "How do I promote my festival?", answer: "Purchase a marketing plan from the Promotion Center to feature your festival across the platform, newsletters, social media, homepage, dashboard and search results etc." },
      { question: "When will I receive payouts?", answer: "Open Finance → Payouts to view your payout schedule, completed transfers, pending payouts, commissions, and downloadable statements." },
      { question: "What are the benefits of Pro & Premium member?", answer: "Pro & Premium member provides increased visibility, Submission commission, reduced ticket processing fees, marketing discounts, Design discounts, consulting and priority support. For more details join us — click here." },
    ],
  },
  {
    key: "manage-tickets",
    label: "Manage Tickets",
    icon: "tickets",
    questions: [
      { question: "How do I buy tickets?", answer: "Select your festival event, select venue, date & time, choose your seats or ticket type, confirm ticket and complete checkout." },
      { question: "How do I sell tickets?", answer: "Open Manage Tickets from organizer dashboard, create ticket details, select ticket price, ticket type, set pricing, publish the event, and begin selling." },
      { question: "Where is my ticket?", answer: "For creators, your purchased ticket is available in My Tickets and is also sent to your registered email. Also, complimentary two tickets are eligible once your project is selected by any festival. For any other users, your ticket is sent to your mail id." },
      { question: "Can I cancel my ticket?", answer: "You can cancel & refund your tickets within 24 hours normally; with refund protection you can extend your cancellation eligibility for up to 7 days. Refund eligibility depends on the organizer's refund policy." },
      { question: "Do I need to print my ticket?", answer: "No. Present the invoice cum ticket on your mobile device unless the organizer specifies otherwise." },
      { question: "Where is the venue?", answer: "The venue location, maps, event schedule, and contact details are provided by the festivals. Check festival profiles." },
    ],
  },
  {
    key: "contact-support",
    label: "Contact Support",
    icon: "support",
    isSupportLink: true,
    introText: "Welcome to the BoxOfficeZone Support Center. Need help? Our support team is here to assist you with your account, festival submissions, ticket purchases, payments, memberships, technical issues, marketing services, and much more.",
    ctaLabel: "Open Support Form",
    ctaUrl: "/support",
    supportEmail: "support@boxofficezone.com",
    supportHours: "Monday – Saturday (10:00 a.m. – 10:00 p.m. IST)",
  },
];

async function main() {
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    const category = await prisma.chatbotCategory.upsert({
      where: { key: c.key },
      create: {
        key: c.key,
        label: c.label,
        icon: c.icon,
        order: i,
        isSupportLink: c.isSupportLink ?? false,
        introText: c.introText ?? null,
        ctaLabel: c.ctaLabel ?? null,
        ctaUrl: c.ctaUrl ?? null,
        supportEmail: c.supportEmail ?? null,
        supportHours: c.supportHours ?? null,
      },
      update: {
        label: c.label,
        icon: c.icon,
        order: i,
        isSupportLink: c.isSupportLink ?? false,
        introText: c.introText ?? null,
        ctaLabel: c.ctaLabel ?? null,
        ctaUrl: c.ctaUrl ?? null,
        supportEmail: c.supportEmail ?? null,
        supportHours: c.supportHours ?? null,
      },
    });

    for (let j = 0; j < (c.questions?.length ?? 0); j++) {
      const q = c.questions![j];
      const existing = await prisma.chatbotQuestion.findFirst({
        where: { categoryId: category.id, question: q.question },
      });
      if (existing) {
        await prisma.chatbotQuestion.update({
          where: { id: existing.id },
          data: { answer: q.answer, order: j },
        });
      } else {
        await prisma.chatbotQuestion.create({
          data: { categoryId: category.id, question: q.question, answer: q.answer, order: j },
        });
      }
    }
  }

  console.log("Chatbot FAQ content seeded.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
