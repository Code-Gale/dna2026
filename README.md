# DNA-2026 — LP38AR Event Platform

Full-stack event registration, manual payment verification, ticket issuance, and check-in platform for **Lagos Province 38 Teenagers Dinner & Awards Night 2026**.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- MongoDB + Mongoose + Zod
- Auth.js (NextAuth v5) with role-based admin access
- Gmail SMTP via Nodemailer (Google App Password)
- S3-compatible private storage (or local `.storage` mock)
- PDFKit + QR codes + ExcelJS exports

## Setup

1. Install dependencies: `pnpm install`
2. Start MongoDB: `docker compose up -d`
3. Copy environment template: `cp .env.example .env.local` and set secrets
4. Run development server: `pnpm dev`
5. Bootstrap first admin:

```bash
curl -X POST http://localhost:3000/api/admin/bootstrap \
  -H "Content-Type: application/json" \
  -d "{\"secret\":\"$ADMIN_BOOTSTRAP_SECRET\",\"name\":\"Super Admin\",\"email\":\"admin@example.com\",\"password\":\"ChangeMe12345!\"}"
```

6. Sign in at `/admin/login`

## Testing on your phone (LAN)

Next.js 16 blocks dev scripts and HMR from network IPs unless you allowlist them. Set your PC’s Wi‑Fi IP (no `http://` or port) in `next.config.mjs` via `ALLOWED_DEV_ORIGINS` in `.env.local`, for example:

`ALLOWED_DEV_ORIGINS=192.168.100.168`

Restart `pnpm dev`, then open `http://<your-lan-ip>:3000` on the phone.

## Gmail SMTP setup

1. Use a Google account with 2-Step Verification enabled.
2. Create an **App Password** (Google Account → Security → App passwords).
3. Set in `.env.local`:
   - `GMAIL_USER=youraccount@gmail.com`
   - `GMAIL_APP_PASSWORD=16-character-app-password`
   - `EMAIL_FROM_NAME=LP38AR Dinner & Awards Night 2026`
4. The app connects to `smtp.gmail.com:465` (SSL) and verifies SMTP before sending.
5. Delivery attempts are stored in the `EmailLog` collection. Failed sends stay `FAILED` until retried.
6. Ticket email retries use `POST /api/admin/tickets/[ticketId]/resend` (re-sends existing PDF; does not create new tickets).
7. Other failed emails can be retried with `POST /api/admin/emails/[logId]/retry`.

If `GMAIL_USER` or `GMAIL_APP_PASSWORD` is missing, emails are logged as failed and nothing is reported as sent.

## Environment

See `.env.example` for all variables. Minimum required:

- `MONGODB_URI`
- `AUTH_SECRET` (32+ chars)
- `ADMIN_BOOTSTRAP_SECRET` (before first admin exists)
- `STORAGE_MOCK=true` for local file storage without S3
- `GMAIL_USER` + `GMAIL_APP_PASSWORD` (Google App Password) for live email delivery
- `EMAIL_FROM_NAME` for the display sender name

## Scripts

- `pnpm dev` — local development
- `pnpm build` — production build (TypeScript checked)
- `pnpm start` — production server
- `pnpm lint` — ESLint
- `pnpm typecheck` — TypeScript
- `pnpm test` — integration workflow tests (MongoDB Memory Server)

## Link previews (Open Graph / WhatsApp / social)

Set `AUTH_URL=https://dna.bcthq.com` in production so share URLs and `metadataBase` resolve correctly. The app generates a **1200×630** preview image at `/opengraph-image` (wine/gold LP38AR branding). After deploy, test with [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) or paste the link in WhatsApp; purge **Cloudflare** cache if an old preview is cached.

## Public flow

1. Register on the homepage (3-step modal)
2. Redirect to `/payment/[reference]` with secure contact verification
3. Transfer using admin-configured bank details
4. Upload receipt → status `PAYMENT_SUBMITTED`
5. Admin verifies payment → tickets can be issued → emails with PDF + QR

## Admin

- `/admin` — dashboard metrics
- `/admin/registrations` — booking search and detail
- `/admin/payments` — receipt verification workspace
- `/admin/check-in` — QR/manual check-in
- `/admin/settings` — event, ticket, bank, email settings
- `/admin/admins` — admin user management (super admin)

## Deployment (production)

Production target: **https://dna.bcthq.com**

This app runs as a **Next.js standalone** Node server behind **Nginx**, with **MongoDB** and the app in Docker. Nginx terminates TLS and proxies to the app on `127.0.0.1:3500` (Docker maps **host 3500 → container 3000**).

### Architecture

```text
Internet → Nginx (443) → Node app (Docker, :3500 on host) → MongoDB (Docker, internal)
                dna.bcthq.com              ↑
                                    receipts/tickets → S3 (recommended) or Docker volume `.storage`
```

Repository files for deploy:

| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage production image (`node server.js`) |
| `docker-compose.prod.yml` | `app` + `mongo` for the server |
| `.env.production.example` | Template for production secrets |
| `deploy/nginx/dna.bcthq.com.conf` | Nginx vhost (HTTPS + redirect) for `dna.bcthq.com` |
| `deploy/nginx/dna.bcthq.com.http-only.conf` | Temporary vhost before Certbot |

### 1. DNS

Create an **A record** (or CNAME if you use a load balancer):

| Host | Value |
|------|--------|
| `dna.bcthq.com` | Your VPS/public server IPv4 |

Wait for DNS to propagate before running Certbot.

### 2. Server requirements

- Linux VPS (Ubuntu 22.04/24.04 LTS recommended)
- [Docker Engine](https://docs.docker.com/engine/install/) + Docker Compose plugin
- Nginx
- Certbot (`certbot` + `python3-certbot-nginx`) for Let's Encrypt

Open firewall:

- `80/tcp` — HTTP (redirect + ACME)
- `443/tcp` — HTTPS
- **Do not** expose MongoDB (`27017`) or the app publicly; compose binds the app to `127.0.0.1:3500` only (container still listens on `3000`)

### 3. Clone and configure environment

On the server:

```bash
git clone <your-repo-url> dna-2026
cd dna-2026
cp .env.production.example .env.production
```

Edit `.env.production`:

| Variable | Production value |
|----------|-------------------|
| `AUTH_URL` | `https://dna.bcthq.com` |
| `AUTH_SECRET` | Random string, **≥ 32** characters (`openssl rand -base64 32`) |
| `ADMIN_BOOTSTRAP_SECRET` | Strong secret (≥ 16 chars); **remove or unset after first admin** |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Gmail App Password (see Gmail section above) |
| `STORAGE_MOCK` | `false` for real S3; `true` only if using the Docker volume for files |
| S3 vars | Required when `STORAGE_MOCK=false` (bucket, keys, endpoint) |

`docker-compose.prod.yml` sets `MONGODB_URI=mongodb://mongo:27017/dna2026` for the app container — you do not need a public Mongo URI.

### 4. Build and run with Docker

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f app
```

- **MongoDB data:** volume `mongo_data`
- **Local file storage** (if `STORAGE_MOCK=true`): volume `app_storage` → `/app/.storage`

Updates:

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

### 5. Nginx

**First time (no TLS yet):** use the HTTP-only vhost so `nginx -t` succeeds before certificates exist:

```bash
sudo cp deploy/nginx/dna.bcthq.com.http-only.conf /etc/nginx/sites-available/dna.bcthq.com
sudo ln -sf /etc/nginx/sites-available/dna.bcthq.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d dna.bcthq.com
```

Certbot adds HTTPS. For a stricter baseline (HTTP→HTTPS redirect, hardening headers), replace the site file with the full template:

```bash
sudo cp deploy/nginx/dna.bcthq.com.conf /etc/nginx/sites-available/dna.bcthq.com
sudo nginx -t && sudo systemctl reload nginx
```

If Let's Encrypt paths already exist on the server, you can install `deploy/nginx/dna.bcthq.com.conf` directly and skip the HTTP-only step.

The config sets `client_max_body_size 12m` (receipt uploads are capped at 5 MB in app code). Proxy headers (`X-Forwarded-Proto`, `Host`, etc.) are set for Auth.js behind TLS.

### 6. Bootstrap the first admin (once)

Only while **no** admin exists in the database:

```bash
curl -sS -X POST https://dna.bcthq.com/api/admin/bootstrap \
  -H "Content-Type: application/json" \
  -d '{
    "secret": "YOUR_ADMIN_BOOTSTRAP_SECRET",
    "name": "Super Admin",
    "email": "admin@yourdomain.com",
    "password": "YourSecurePassword12!"
  }'
```

Password must be **≥ 10 characters**. Then sign in at `https://dna.bcthq.com/admin/login`.

After bootstrap:

1. Remove `ADMIN_BOOTSTRAP_SECRET` from `.env.production` (or leave empty).
2. Recreate the app container: `docker compose -f docker-compose.prod.yml up -d --force-recreate app`

### 7. Post-deploy checklist

- [ ] `AUTH_URL` is `https://dna.bcthq.com`
- [ ] TLS certificate renews (`certbot renew` / systemd timer)
- [ ] Gmail sending verified (register test flow or admin email retry)
- [ ] S3 bucket private; only the app credentials can read/write
- [ ] MongoDB backed up (`mongodump` on schedule or managed Mongo)
- [ ] Bootstrap secret disabled after first admin
- [ ] Event/bank settings filled in **Admin → Settings**
- [ ] When registration should close: uncheck **Ticket sales open** in Admin → Settings (or set `REGISTRATION_CLOSED=1` in `.env.production` and recreate the app container)

### 8. Backups

**MongoDB** (from host, while stack is running):

```bash
docker compose -f docker-compose.prod.yml exec mongo \
  mongodump --archive=/data/db/backup-$(date +%F).archive --db=dna2026
docker compose -f docker-compose.prod.yml cp mongo:/data/db/backup-$(date +%F).archive ./backups/
```

Copy archives off the server regularly.

**Files:** use S3 versioning/lifecycle; if using `STORAGE_MOCK=true`, back up the `app_storage` volume.

### 9. Without Docker (optional)

On the server with Node 22 + pnpm and external MongoDB:

```bash
pnpm install --frozen-lockfile
pnpm build
NODE_ENV=production node .next/standalone/server.js
```

Use the same `.env.production` values and the same Nginx upstream (`127.0.0.1:3500`).

### 10. Troubleshooting

| Symptom | Likely fix |
|---------|------------|
| Admin login loops / CSRF | `AUTH_URL` must match public URL (`https://dna.bcthq.com`); Nginx must send `X-Forwarded-Proto https` |
| 502 Bad Gateway | App container down — `docker compose -f docker-compose.prod.yml logs app` |
| Receipt upload 413 | Increase `client_max_body_size` in Nginx (already 12m) |
| Emails not sent | Set `GMAIL_USER` / `GMAIL_APP_PASSWORD`; check Admin email logs |
| Bootstrap 403 | Admin already exists, or secret wrong / unset |
| Docker build `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` | Pull latest (Dockerfile sets `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` for installs), or wait ~24h after lockfile was generated |
| Docker build `ERR_PNPM_IGNORED_BUILDS` | Ensure `pnpm-workspace.yaml` is copied before `pnpm install` and lists `allowBuilds` (see repo); pull latest |
| Cloudflare **502**; app Up in Docker | Port map must be `127.0.0.1:3500:3000` (host→container). Wrong: `3500:3500`. Nginx upstream must match the **host** port (`127.0.0.1:3500` in `deploy/nginx`) |

## Security checklist

- HTTP-only session cookies (Auth.js)
- Server-side RBAC on all `/api/admin/*` routes
- Booking lookup requires matching contact email + optional token
- Private receipts/tickets in object storage with signed admin URLs
- Rate limiting on registration and receipt upload
- Audit logs for payments, tickets, check-in, settings, admin actions