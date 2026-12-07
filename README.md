# StandUp AI

The Cloudflare Worker serves the site at `standup.vasko.blog`. The waitlist uses
the Cloudflare KV namespace bound as `KV` in `wrangler.jsonc` and sends a
designed welcome email through Resend.

Before deploying email support:

1. Verify `vasko.blog` in Resend so `hello@vasko.blog` is an approved sender.
2. From the project root, run `npx wrangler secret put RESEND_API_KEY` and enter
   the Resend API key when prompted. Do not commit the key.
3. Run `npx wrangler deploy`.

The waitlist saves signups even if the email service is temporarily unavailable;
the page tells the visitor when the welcome email could not be sent.