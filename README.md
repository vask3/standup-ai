# StandUp AI

The Cloudflare Worker serves the site at `standup.vasko.blog`. The waitlist uses
the Cloudflare KV namespace bound as `KV` in `wrangler.jsonc` and sends a
designed welcome email through Resend.

The private news editor is available at `https://standup.vasko.blog/admin`.
Set a unique `ADMIN_PASSWORD` of at least 16 characters as a Cloudflare Worker
**Production runtime secret** to enable login. The editor stores posts and
resized cover images in the existing KV namespace; images are limited to 1 MB.
No extra storage service is required.

The internal project documents are available under `/in` and require access to
the `standup` project in `auth.vasko.blog`. Unauthenticated visitors are sent to
the auth service; the Worker verifies the returned token with
`/api/verify?project=standup`, then stores it in a Secure, HttpOnly cookie scoped
to `/in`. The auth project must allow this exact callback:
`https://standup.vasko.blog/auth/callback`. Owners, managers, and members with
access to the project can view the documents.

Before sending welcome emails:

1. Add `vasko.blog` in Resend and publish the DNS records Resend provides. Wait
   until the domain is verified; `hello@vasko.blog` must be an approved sender.
2. Add `RESEND_API_KEY` as a secret in the Cloudflare Worker settings. Never
   commit the key.
3. Redeploy the Worker after changing secrets or configuration.

The waitlist saves signups even if the email service is temporarily unavailable;
the page tells the visitor when the welcome email could not be sent. Resend
rejections are logged in the Worker logs to help diagnose delivery setup.