# Setting up accounts

The game is ready for accounts but shows none until this is done. You need a Supabase project and a Google Cloud project. The names of pages and buttons may differ a little from what is written here.

## 1. Supabase

1. Create a project at https://supabase.com.
2. Open the SQL editor, paste all of `supabase/schema.sql` and run it once.
3. Under Authentication, URL Configuration, set the Site URL to `https://hellhorde.vercel.app/`. Add the same address to the Redirect URLs, and `http://localhost:8080/` for trying it at home. Add any other address the game is played at.

## 2. Google

1. In Supabase, open Authentication, Sign In / Providers, Google. Copy the callback URL shown there.
2. At https://console.cloud.google.com create a project and fill in the consent screen: name, contact email, and the address of `privacy.html`.
3. Create an OAuth client of the type "Web application" and add the callback URL as an authorized redirect URI.
4. Paste the client ID and client secret into the Google page in Supabase and switch it on. The secret belongs only there, never in this repository or a chat.
5. While the consent screen is in testing, only the test users you list can sign in. Publish it to let everybody in.

## 3. The game

1. In Supabase, find the project URL and the **publishable** key (in older projects the `anon` key).
2. Put both into `js/cloud.js`. They are meant to be public. Never use the `secret` or `service_role` key: it passes all the rules.
3. Fill in the contact email in `privacy.html`.

## 4. Try it

1. Sign in on a computer and win a wave. The Account page should say that everything is saved.
2. Sign in on a phone. The same stars and souls should appear.
3. Put the phone in flight mode, earn souls on both, and go online again. The game should ask which one to keep.

## Good to know

- Supabase can pause free projects that are not used for a while. The game goes on without it and syncs once the project runs again.
- A battle goes on from the start of its wave on another device, not from the middle of it.
- The rows are limited to 1 MB for each profile and three profiles for each player.
