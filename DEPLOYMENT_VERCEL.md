# Deployment Guide (Vercel + Hosted Collaboration Server)

This project can run on Vercel, but with one important architecture rule:

- Deploy the **Next.js app** to **Vercel**.
- Deploy the **Hocuspocus collaboration server** (`collaboration-server/`) to a separate host (Railway/Render/Fly/EC2).

Vercel does not run long-lived custom WebSocket servers as a background process for your repo, so Hocuspocus must be hosted separately.

---

## 1) Required final architecture

1. **Vercel** hosts the Next.js app (`app/`, `components/`, `hooks/`, `lib/`).
2. **External host** runs `collaboration-server` on a public `wss://` URL.
3. **LiveKit** remains on LiveKit Cloud (or your own LiveKit host).
4. **Supabase** remains your DB + auth backend.

---

## 2) Deploy collaboration server first (required)

Use `collaboration-server/` as a standalone Node service.

### Build/start commands
- Install: `npm ci`
- Build: `npm run build`
- Start: `npm run start`

### Required env for collaboration server
- `NODE_ENV=production`
- `HOCUSPOCUS_HOST=0.0.0.0`
- `HOCUSPOCUS_PORT=1234` (or platform-provided port)
- `COLLAB_TOKEN_SECRET=<long random secret (>=24 chars)>`
- `SUPABASE_URL=<https://...supabase.co>`
- `SUPABASE_SERVICE_ROLE_KEY=<service role key>`
- `COLLAB_DISABLE_PERSISTENCE=false`
- `COLLAB_UPDATE_FLUSH_MS=1800`
- `COLLAB_VERSION_INTERVAL=40`

After deploy, note your public WS endpoint, for example:

- `wss://collab-yourapp.up.railway.app`

---

## 3) Deploy Next.js app to Vercel

Connect the GitHub repo to Vercel and set **Root Directory = /** (repo root).

No code runtime changes are required for Vercel in this repo.

---

## 4) Vercel environment variables

Set these in Vercel Project Settings → Environment Variables:

### Public
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL` (your Vercel domain or custom domain)
- `NEXT_PUBLIC_HOCUSPOCUS_URL` (**external collab server wss URL**)
- `NEXT_PUBLIC_LIVEKIT_URL`
- `NEXT_PUBLIC_EDITOR_DEFAULT_TITLE`
- `NEXT_PUBLIC_ALLOW_GUEST_WRITE`
- `NEXT_PUBLIC_DEFAULT_WORKSPACE_ID`
- `NEXT_PUBLIC_WS_URL` (same as `NEXT_PUBLIC_HOCUSPOCUS_URL`)
- `NEXT_PUBLIC_SOCKET_URL` (same as `NEXT_PUBLIC_HOCUSPOCUS_URL`)

### Server-only
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_URL`
- `DATABASE_URL`
- `DIRECT_URL`
- `APP_URL` (same as public app URL)
- `HOCUSPOCUS_URL` (same as external collab URL)
- `COLLAB_TOKEN_SECRET` (must match collab-server secret)
- `COLLAB_TOKEN_TTL_SECONDS`
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `GROQ_API_KEY` (if AI routes used)
- `GROQ_MODEL_NAME` (optional)

Important:

- `COLLAB_TOKEN_SECRET` must be the same in both Vercel app and collaboration server.
- `NEXT_PUBLIC_HOCUSPOCUS_URL` must point to your deployed collaboration service URL.

---

## 5) Domain and CORS notes

- Use HTTPS/WSS in production (`https://...`, `wss://...`).
- If your collaboration host has origin restrictions/firewall rules, allow your Vercel domain.

---

## 6) Post-deploy verification

1. Open the Vercel app URL.
2. Log in and open a document.
3. Verify endpoint health:
   - `GET /api/health`
4. Verify collaboration:
   - Open same doc in two browsers
   - Check live cursor/presence and real-time text sync
5. Verify call flow:
   - Join call
   - Mute/unmute
   - Send in-call chat message

---

## 7) Common issues

### Collaboration connects locally but not in production
- Check `NEXT_PUBLIC_HOCUSPOCUS_URL` is `wss://...` (not `ws://...`).
- Confirm collab server is publicly reachable.
- Confirm `COLLAB_TOKEN_SECRET` matches both services.

### Call token route fails
- Check `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL` in Vercel env.

### Saves fail for Yjs state
- Check `SUPABASE_SERVICE_ROLE_KEY` is set in both services.
- Check `COLLAB_DISABLE_PERSISTENCE=false` in collaboration server.

---

## 8) What changed in this repository for Vercel

- Added this deployment guide for split architecture.
- Existing code already supports Vercel app + external Hocuspocus endpoint via env variables.
