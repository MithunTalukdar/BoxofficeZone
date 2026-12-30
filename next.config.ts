import type { NextConfig } from "next";
import { totalmem } from "node:os";

const limitedMemory = totalmem() <= 8 * 1024 ** 3;

const nextConfig: NextConfig = {
  // React Compiler adds heavy Babel transforms on every dev file compile; keep it enabled for production builds.
  reactCompiler: process.env.NODE_ENV === "production",
  // Keep recently visited routes warm without retaining the entire dashboard on small PCs.
  onDemandEntries: limitedMemory
    ? { maxInactiveAge: 90_000, pagesBufferLength: 12 }
    : { maxInactiveAge: 5 * 60_000, pagesBufferLength: 32 },
  allowedDevOrigins: ["localhost", "127.0.0.1", "::1", "87.76.191.31", "192.168.0.159"],
  experimental: {
    // Keep page generation workers from exhausting RAM on small development machines.
    ...(limitedMemory ? { cpus: 2, webpackMemoryOptimizations: true } : {}),
    optimizePackageImports: ["framer-motion", "gsap", "swiper", "@iconify/react", "lucide-react"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    const privateNoStore = [{ key: "Cache-Control", value: "private, no-store" }];
    const privateSources = [
      "/api/v1/admin/:path*",
      "/api/v1/organizer/:path*",
      "/api/v1/creator/:path*",
      "/api/v1/judge/:path*",
      "/api/v1/account/:path*",
      "/api/auth/:path*",
      "/api/cron/:path*",
      "/api/v1/projects/me",
      "/api/v1/projects/:id/file-password",
      "/api/v1/projects/:id/request-file-password",
      "/api/v1/projects/:id/url-change-request",
      "/api/v1/submissions/:path*",
      "/api/v1/tickets/:path*",
      "/api/v1/wishlist/:path*",
      "/api/v1/notifications/:path*",
      "/api/v1/notification-preferences/:path*",
      "/api/v1/reviews/me",
      "/api/v1/support/:path*",
      "/api/v1/download-requests/:path*",
      "/api/v1/dashboard-access/:path*",
      "/api/v1/project-images/:path*",
      "/api/v1/marketing/bookings/:path*",
      "/api/v1/marketing/upgrade-quote",
      "/api/v1/marketing/paypal/:path*",
      "/api/v1/marketing/razorpay/:path*",
      "/api/v1/webhooks/:path*",
      "/api/v1/feedback/:path*",
      "/api/v1/festivals/:slug/screening-access",
      "/api/v1/festivals/:slug/watch-playlist/:path*",
      "/api/v1/festivals/:slug/ticket/:path*",
      "/api/v1/festivals/:slug/vote/:path*",
      "/api/v1/festivals/donate/:path*",
      "/api/v1/public/check-email",
      "/api/v1/public/contact",
      "/api/v1/workshops/provider",
      "/api/v1/workshops/mine",
      "/api/v1/workshops/:slug/manage",
      "/api/v1/workshops/:slug/book",
      "/api/v1/workshops/:slug/waitlist",
      "/api/v1/workshops/:slug/attendance",
      "/api/v1/workshops/:slug/certificates",
      "/api/v1/workshops/:slug/transfer",
      "/api/v1/workshops/:slug/cancel",
      "/api/v1/public/project-otp/:path*",
      "/api/v1/public/quick-project/:path*",
      "/api/v1/public/refund-request",
      "/api/v1/public/video-status",
    ];
    const nosniff = [{ key: "X-Content-Type-Options", value: "nosniff" }];
    return [
      { source: "/api/v1/:path*", headers: nosniff },
      { source: "/api/cron/:path*", headers: nosniff },
      { source: "/api/auth/:path*", headers: nosniff },
      ...privateSources.map((source) => ({ source, headers: privateNoStore })),
    ];
  },
  async rewrites() {
    return [
      {
        source: "/auth/:path*",
        destination: "http://localhost:3001/auth/:path*",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/buy-and-sell",
        destination: "/tickets",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
