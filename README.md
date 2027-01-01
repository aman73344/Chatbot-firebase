This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Application structure

Application source belongs in the project root: `auth.ts`, `lib/`, `types/`, and
`app/`. Keep source files out of `.next/`; Next.js regenerates that directory
as build output. The API routes are in `app/api/auth/[...nextauth]/`,
`app/api/signup/`, and `app/api/health/`.

## Roles and access

- Users can use the chatbot and see their own conversations.
- Admins can view all conversations; conversations belonging to other users are read-only.
- Superadmins can view and delete all conversations, change user roles, and suspend or reactivate accounts.
- New accounts start as users. Bootstrap the first superadmin by setting the account's stored role to `superadmin` (`users/{uid}` in Firestore, or the matching `profiles` row's `role` in Supabase).

Firebase Admin can use either `GOOGLE_APPLICATION_CREDENTIALS`, set to the path
of a rotated service-account JSON file kept outside the repository, or
`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.
Credential sign-in also requires `FIREBASE_WEB_API_KEY` from the same Firebase
project as the service account.

## Database provider

Set `DB_PROVIDER=supabase`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in
both `.env.local` and Vercel's environment variables to use one shared database.
Keep the service-role key server-only; never expose it with a `NEXT_PUBLIC_`
variable. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL
Editor if the `profiles`, `chats`, and `messages` tables do not already exist.
Set `DB_PROVIDER=firestore` only if you intend to use Firebase for app data.
The app fails explicitly if the provider is missing or unsupported instead of
silently switching databases.

Auth.js also requires a private `AUTH_SECRET` in `.env.local`. Generate one
locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`
and never commit it.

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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
