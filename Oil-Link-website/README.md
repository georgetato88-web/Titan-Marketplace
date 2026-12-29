# Oil-Link

Used cooking oil collection and fresh cooking oil supply marketplace by Titan Tradelink (Pty) Ltd.
Next.js app on Vercel, with Supabase (Postgres, sign-in, row security).

## Run locally
    npm install
    npm run dev

## Database
The schema is in `supabase/migrations/`. It is already applied to the Titan-Marketplace Supabase project.
The app can only read tables; all changes go through database functions that check the caller.

## First-time setup
1. Supabase > Authentication > URL Configuration: set Site URL to your live Vercel address and add it to Redirect URLs.
2. Supabase > Authentication > SMTP: add your own email provider before inviting businesses.
3. Register your own account in the app, then add it as administrator (Supabase SQL editor):

       insert into public.platform_admins select id from auth.users where email = 'YOUR-EMAIL';

## Not yet built
Online payments, notifications, maps and distance matching, uploads, ratings, rewards points, several users per business.

Never commit secret or service-role keys.
