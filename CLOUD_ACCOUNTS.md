# Black Dollar cloud accounts — next step

Device-local profiles work now. Real accounts (same card on any phone) need a
free Supabase project in the owner's name. One-time setup, about 5 minutes:

1. Go to supabase.com, sign up with your email, create a project named black-dollar (free plan).
2. In the project: SQL Editor > paste SUPABASE_SETUP.sql > Run.
3. Settings > API: copy Project URL and anon public key.
4. Put both into cloud-config.js (url + anonKey), commit, push. Accounts go live.
5. Authentication > Providers > Email: turn OFF "Confirm email" for instant signup,
   or leave it on for email-verified accounts.

Security: the anon key is safe to publish — row level security means each user
can only read/write their own profile row. Never put the service_role key in
the site. Passwords are handled by Supabase Auth, never stored by the site.
Real money still needs a licensed provider; cloud accounts only sync the card,
payment method info the user entered, and paper balance.
