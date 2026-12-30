This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

When `DATABASE_URL` points to localhost or 127.0.0.1 on port 55439, the development and local preview scripts check the database before starting Next.js. They reuse an active server or open the existing PGlite database at `var/ui-postgres`. Keep the terminal that started the database open while other previews use it. If the directory is missing, restore it from backup or set `DATABASE_URL` to another configured PostgreSQL instance.

When the dev script opens the original local UI snapshot, it applies the seven missing December catalog and checkout migrations in one transaction before opening the socket. An already running database is checked read-only. Restart the owning dev script if an older snapshot is still running. The preview updater skips current objects and stops on partially applied changes.

Development uses Turbopack. To troubleshoot with Webpack, run `npm run dev -- --webpack`. You can edit the homepage in `src/app/page.tsx`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
push
