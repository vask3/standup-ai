# StandUp AI

The Cloudflare Worker serves the site at `standup.vasko.blog`. The waitlist uses
the Cloudflare KV namespace bound as `KV` in `wrangler.jsonc` and sends a
designed welcome email through Resend.

The internal workspace is available at `https://standup.vasko.blog/in`.
Owners and managers of the `standup` project in `auth.vasko.blog` can manage
news (including edits and drafts), homepage and roadmap content, internal-only
reports, and the change log with CSV export. The Worker verifies the auth token
on every internal page and API request. Sign out clears the local cookie and
ends the `auth.vasko.blog` session. The token is stored in a Secure, HttpOnly
cookie scoped to `/in`. The auth project must allow this exact callback:
`https://standup.vasko.blog/auth/callback`.

The staff mail gateway is available at `https://standup.vasko.blog/mail`.
Project members, managers, and owners authenticate through `auth.vasko.blog`
before being redirected to ABV webmail. Each employee must also sign in to ABV
with their own `@standup.vasko.blog` mailbox credentials; the site never stores
ABV passwords. ABV mailbox accounts and the domain's CNAME, MX, and SPF records
must be configured with ABV before mail can be used.

The site stores editable content, news, internal reports, and change-log entries
in the existing Cloudflare KV namespace. Cover images are limited to 1 MB.
Owners and managers can publish PDFs (up to 4 MB each) to the public
`/documents` library with a title and description generated from the PDF by
OpenRouter. Review and edit the suggested description before publishing; PDF
contents are sent to OpenRouter when generating it. Documents can be removed
from the library in the workspace. News attachments remain separate and are
available only while linked from a published news item.

The workspace includes a newsletter composer for subscribed waitlist members
(up to 1,000 recipients per send). Messages can be plain text or HTML, are sent
in Resend batches of 100, and include a one-click unsubscribe link. Unsubscribed
members remain on the waitlist but are excluded from later newsletters. The
sponsor email composer sends from the configured verified sender and appends
the fixed Vasil Terziev signature as both plain text and a styled HTML block.
Email actions and document uploads are recorded in the internal change log.
Review the recipient count and message carefully before confirming a send.

The Wrangler Preview configuration currently uses the production KV namespace,
as explicitly approved for this project. Changes made to news, waitlist records,
or other KV data from a Preview deployment will affect production data.

The internal workspace can generate document descriptions and optionally
expand news drafts with OpenRouter's free model router. Set the API key as a
Cloudflare Worker secret with
`npx wrangler secret put OPENROUTER_API_KEY`. The default model is
`openrouter/free`; it can be changed with the `OPENROUTER_MODEL` Worker
variable. Only the headline, summary, and draft body are sent, after an editor
clicks the button. The AI output replaces the draft text in the editor only;
an owner or manager must review and publish it manually. Free model availability
and usage limits are controlled by OpenRouter and may change.

Before sending welcome emails:

1. Add `vasko.blog` in Resend and publish the DNS records Resend provides. Wait
   until the domain is verified; `hello@vasko.blog` must be an approved sender.
2. Add `RESEND_API_KEY` as a secret in the Cloudflare Worker settings. Never
   commit the key.
3. Redeploy the Worker after changing secrets or configuration.

The waitlist saves signups even if the email service is temporarily unavailable;
the page tells the visitor when the welcome email could not be sent. Resend
rejections are logged in the Worker logs to help diagnose delivery setup.