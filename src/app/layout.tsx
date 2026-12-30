import { hasConfiguredDatabase } from "@/lib/db-configured";
import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/cormorant-garamond/700-italic.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import { cookies, headers } from "next/headers";
import { UserProvider, type User } from "../context/UserContext";
import { CartProvider } from "../context/CartContext";
import { LanguageProvider } from "../context/LanguageContext";
import { CurrencyProvider } from "../context/CurrencyContext";
import { CookieConsentProvider } from "../context/CookieConsentContext";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, locales } from "@/lib/i18n";
import { CURRENCY_COOKIE, currencyForLocale, isSupportedDisplayCurrency } from "@/lib/display-currency";
import ThemeScript from "@/components/ThemeScript";
import NavigationLoader from "@/components/NavigationLoader";
import FeedbackPrompt from "@/components/FeedbackPrompt";
import ImpersonationBanner from "@/components/ImpersonationBanner";
import FaqChatbot from "@/components/chatbot/FaqChatbot";
import SiteGoogleAnalytics from "@/components/SiteGoogleAnalytics";
import GlobalCinematicCaptions from "@/components/GlobalCinematicCaptions";
import { auth, prisma } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "BoxOfficeZone — Festivals, Contests & Tickets",
  description:
    "Explore festivals, book tickets, submit projects and organize events with BoxOfficeZone.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hasDatabase = hasConfiguredDatabase();
  const session = hasDatabase
    ? await auth.api.getSession({ headers: await headers() }).catch(() => null)
    : null;
  const hasOrganizerTeamAccess =
    hasDatabase && session?.user
      ? (await prisma.organizerTeamMember.count({ where: { userId: session.user.id, status: "active" } }).catch(() => 0)) > 0
      : false;
  const initialUser: User | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: session.user.role === "organizer" ? "organizer" : "creator",
        image: session.user.image ?? "/default-avatar.png",
        hasOrganizerAccount: session.user.hasOrganizerAccount ?? false,
        hasJudgeAccess: session.user.hasJudgeAccess ?? false,
        hasOrganizerTeamAccess,
        isAdmin: session.user.isAdmin ?? false,
        isSuperAdmin: session.user.isSuperAdmin ?? false,
        impersonatedBy: session.session.impersonatedBy ?? null,
      }
    : null;

  const cookieStore = await cookies();
  const themeCookie = cookieStore.get("theme")?.value;
  const initialTheme = themeCookie === "dark" ? "dark" : "light";

  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const initialLocale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const localeDir = locales.find((l) => l.code === initialLocale)?.dir === "rtl" ? "rtl" : "ltr";

  const currencyCookie = cookieStore.get(CURRENCY_COOKIE)?.value?.toUpperCase() ?? null;
  const initialCurrency =
    currencyCookie && isSupportedDisplayCurrency(currencyCookie)
      ? currencyCookie
      : currencyForLocale(initialLocale);

  return (
    <html
      lang={initialLocale}
      dir={localeDir}
      data-scroll-behavior="smooth"
      className={initialTheme === "dark" ? "dark" : ""}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript signedIn={!!initialUser} />
      </head>
      <body className="font-sans">
        <LanguageProvider initialLocale={initialLocale}>
          <CurrencyProvider initialCurrency={initialCurrency}>
            <NavigationLoader />
            <UserProvider initialUser={initialUser} initialTheme={initialTheme}>
              <CartProvider>
                <CookieConsentProvider>
                  <ImpersonationBanner />
                  {children}
                  <GlobalCinematicCaptions />
                  <FeedbackPrompt />
                  <FaqChatbot />
                  <SiteGoogleAnalytics />
                </CookieConsentProvider>
              </CartProvider>
            </UserProvider>
          </CurrencyProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
