# StandUp AI

The Cloudflare Worker serves the site at `standup.vasko.blog`. The waitlist uses
the Cloudflare KV namespace bound as `KV` in `wrangler.jsonc` and sends a
designed welcome email through Resend.

The private news editor is available at `https://standup.vasko.blog/admin`.
Set a unique `ADMIN_PASSWORD` of at least 16 characters as a Cloudflare Worker
**Production runtime secret** to enable login. The editor stores posts and
resized cover images in the existing KV namespace; images are limited to 1 MB.
No extra storage service is required.

Before sending welcome emails:

1. Add `vasko.blog` in Resend and publish the DNS records Resend provides. Wait
   until the domain is verified; `hello@vasko.blog` must be an approved sender.
2. Add `RESEND_API_KEY` as a secret in the Cloudflare Worker settings. Never
   commit the key.
3. Redeploy the Worker after changing secrets or configuration.

The waitlist saves signups even if the email service is temporarily unavailable;
the page tells the visitor when the welcome email could not be sent. Resend
rejections are logged in the Worker logs to help diagnose delivery setup.