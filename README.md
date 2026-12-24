# Fahim Zaman | Portfolio Studio

## প্রথমবার চালানোর নিয়ম

Node.js 24 এবং npm লাগবে। ZIP ফাইলটি সম্পূর্ণ Extract করুন। Windows x64 হলে Start-Windows.cmd ফাইলটি ডাবল ক্লিক করতে পারেন। প্রথমবার টার্মিনালে দেখানো অস্থায়ী পাসওয়ার্ডটি ব্যক্তিগত রাখুন। বিল্ড শেষ হলে ব্রাউজার থেকে http://localhost:3000 খুলুন। Dashboard-এর জন্য http://localhost:3000/admin খুলুন। প্রথম Login ID হলো fahim। সাইন ইন করে নতুন পাসওয়ার্ড দিন। এরপর নতুন পাসওয়ার্ড দিয়ে আবার লগইন করুন। টার্মিনাল বন্ধ করলে লোকাল সাইট বন্ধ হবে।

নিজে কমান্ড চালাতে চাইলে প্রজেক্ট ফোল্ডারে টার্মিনাল খুলে নিচের ধাপগুলো অনুসরণ করুন।

## Install

Node.js 24 with npm is recommended. Run commands from this directory. Use one install method.

- Standard installation on a supported Node platform uses `npm ci`.
- Windows x64 and glibc Linux x64 can use `npm run install:offline` with the bundled npm tarballs in vendor/. The local installer uses the integrity digests from package-lock.json. On other platforms npm ci downloads the appropriate native binaries. Do not mix node_modules between platforms.
- Windows PowerShell users can run npm.cmd in place of npm.

## Start

```sh
npm ci
npm run admin
npm run dev
```

Visit http://localhost:3000 for Work, About, Vlog, Fun and Resume. Visit http://localhost:3000/admin or use Login in the footer. The Vlog editor is at /admin#vlog.

The admin command creates an account on the current server and prints a one-time password for the ID fahim. Sign in, change the password to at least 12 characters and sign in again. The ID can be changed at the same time or later under Account. Running the command again leaves the current account intact. If access is lost, use `npm run admin -- --reset` from a private server terminal. Reset revokes all active sessions. No account, passwords or private inbox records are prepackaged.

## Production

### Vercel (Turso + Vercel Blob)

Vercel's filesystem is ephemeral, so production storage lives outside the
deployment:

1. Create a [Turso](https://turso.tech) database and set `TURSO_DATABASE_URL`
   and `TURSO_AUTH_TOKEN` in the Vercel project (Production). The account,
   content, sessions and inbox are stored there; tables are created on first
   use and the starter content is served until the first dashboard save.
2. Create a **private** Vercel Blob store and connect it to the project.
   Vercel adds `BLOB_READ_WRITE_TOKEN` automatically. The browser uploads
   directly to Blob (file bytes never pass through a Vercel Function, so the
   12 MB image/PDF and 40 MB video limits still work), and files are served
   through `/api/uploads/...` so draft uploads stay admin-only and published
   files become public, exactly as with local storage.
3. Set `PORTFOLIO_URL` to the exact public origin including https, and set
   `CRON_SECRET` to a long random value. `vercel.json` schedules a daily
   keep-alive cron (`/api/cron/keepalive`) that runs one small query so the
   free Turso database is not archived for inactivity.
4. Create the admin account against the production database from your own
   machine: put `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in `.env.local`,
   run `npm run admin`, check the printed database host is your Turso host,
   then sign in at `https://your-domain.example/admin` with the temporary
   password and change it. `npm run admin -- --reset` replaces the login and
   revokes all sessions. Keep the token out of git and chat.
5. Deploy. Published changes are visible on the next page load without
   rebuilding.

Without the Turso/Blob env vars the app falls back to a local libSQL file and
local uploads folder (below), so local development and tests need no cloud
accounts. Do not rely on that fallback on Vercel: edits and uploads there are
lost when the instance is replaced.

### Self-hosted Node server

Stop the development server before building. For a fresh production server install first, set the environment variables, then run the admin command once on the host that owns the data directory.

```sh
npm run check
npm run build
npm test
npm start
```

- Use a Node server with one writable, persistent filesystem. This project runs from the domain root.
- Copy .env.example to .env.local or use server environment variables. Set PORTFOLIO_URL to the exact public origin, including https, for canonical URLs, cookies and form submissions. For ordinary local testing leave it unset. Restart after changing settings. Use an HTTPS reverse proxy in production. Set its upload limit above 40 MB. Only set TRUST_PROXY=1 when the proxy overwrites X-Real-IP and direct connections are blocked.
- By default data/ holds the libSQL database file and uploads. Set PORTFOLIO_DATA to a persistent absolute folder outside public/ when hosting. Use the same path for the admin command and the running server. Before upgrades stop the server and back up the entire data folder, including any SQLite sidecar files. Keep it private.
- Booking requests go into Dashboard → Inbox. To also send notifications supply RESEND_API_KEY, MEETING_FROM (a verified sender), and MEETING_EMAIL (your destination). Without all three no outgoing notification is attempted. Accepted means the provider accepted the message. Check the inbox for failed notifications. No live mail credentials are included.
- The starter site includes six sample Vlog entries and sample Fun albums. Review them before public launch. Changes made only inside a separate browser preview are not bundled. All saved dashboard edits are stored in the database (Turso on Vercel, the local file when self-hosted). Use Save changes before leaving the page. Published changes are visible on the next page load without rebuilding.
- Vlog → Posts supports articles, photos and videos. Set Visibility to Draft to keep a post private. Design and Topics control its appearance and filters. The SEO tab supports a custom slug, search title, description and alt text. Posts render on the server at /vlog/[slug]. The sitemap and robots file are generated dynamically.
- In Page text, click a line in the page preview or use Find text. Change the logo, award photos, and portraits in Photos & logo. Resume supports the bundled PDF, an uploaded PDF, or editable text with Print / Save PDF.
- All supplied fonts, images, icons, resume files and the MP4 reel are local under public/images. Uploaded images and PDFs can be up to 12 MB each. Videos can be MP4 or WebM up to 40 MB. For widest browser support use MP4 with H.264 and AAC. External social destinations and optional embeds use their providers. Use uploads for self-contained playback.

## Source and tests

- pages/ contains the Next.js page routes and API handler. components/ renders the page and SEO head.
- client/ contains the interactive portfolio, gallery, dashboard, image editor and preview logic. lib/ contains page templates, initial content, Vlog renderer and storage (Turso/libSQL database, Vercel Blob or local uploads). Edit seed content before the first dashboard save. After that the database takes priority.
- npm run check scans local asset references. npm test starts the built app on a temporary port, uses a fresh temporary local database, checks public pages and protected editing, uploads, publish flows, draft visibility, video range requests and the inbox, then cleans up. It disables outgoing email.
- package-lock.json pins the dependencies. vendor/ contains original npm package archives with their bundled licenses. No downloaded build output, .env.local or node_modules are required in this archive.

## Work galleries and Expertise

- Select a category under My Work to open its own page. Each project has a shareable address, complete image sequence, optional video and an expandable embedded viewer. Category and project addresses survive reordering and renaming after the first save.
- Studio → Projects → Edit category → Edit lets you set a project thumbnail, link, video and images. If the thumbnail is empty, the first uploaded image or category cover is used. The Preview button opens the current category or project with your unsaved edits.
- Public embeds depend on the provider and the original post's permissions. The viewer does not redirect visitors out of the portfolio. Upload the complete image series or video for reliable access when an embed is unavailable or limited.
- Studio → Expertise controls the service cards in About. Add, reorder, edit or remove a card. To add details use one line per point. Icons support upload and crop. Save changes to publish. Resume content and the Tools list remain independent.
- For upgrades, back up and retain the existing data directory. The first read converts the previous three service cards to editable records. The website development card is omitted. A save persists the new format.

## Full projects

Open /work/branding/nateshor-agro-ltd for the 13-panel Nateshor Agro project. The 13 original WebP panels are local. The project is added once to Branding when upgrading an existing portfolio, or linked to its existing record by Behance project ID. After saving, your own changes and removals take priority.

In Studio → Projects, open a category, add a project and paste a public Behance gallery URL or the whole iframe in Public project URL. Only the source link is retained. Existing local galleries are reused. For new work, the server attempts an image import from the public project and its image CDN. Review the result and order before saving. This is a local snapshot. It does not synchronize future Behance changes. Some projects provide only a cover, require verification or omit lazy-loaded panels. When needed, copy the loaded artwork into the import box or use Add media. Text blocks, videos and interactive modules are not automatically imported. The private browser preview has no server proxy and is subject to browser cross-origin restrictions.

Project sequence → Add media accepts mixed images and animated GIFs (12 MB each) and MP4 or WebM video (40 MB each). Use the arrows to reorder. Continuous layout joins the panels without gaps. Videos play inline with controls. The GIF file is preserved. Click Save changes when ready. To ensure local viewing, upload all panels before publishing. Link-only entries still use the provider preview when no files are available.

## Playing a public post from a link

In Projects or Vlog → Video, paste a direct public post URL or a supported embed snippet. The editor extracts an approved URL and rebuilds the iframe. It does not execute the pasted code. Choose Test embed and check playback before saving. A newly pasted supported video link selects online playback. An external player needs an internet connection and the provider's permission to show that post on another domain.

Supported links include Facebook videos, Reels and posts, Instagram Reels and posts, YouTube videos and Shorts, direct TikTok posts, Vimeo videos and Behance projects. The authenticated Next.js server tries to resolve supported Facebook, Instagram and TikTok share redirects to public addresses. It checks for common Facebook plugin warnings. Some providers require sign-in, block redirects or restrict embedded playback. A recognized address alone does not guarantee playback.

The browser-only private preview has no redirect server. Paste the full address after opening the shared link or use the platform's embed code. The demo remembers the resolved Facebook permalink and the embed restriction observed for the example Reel in December 2026. Neither version downloads or rehosts social videos.
