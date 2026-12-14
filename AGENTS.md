<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Project Architecture

- **Framework**: Next.js 15 (App Router)
- **Database ORM**: Prisma
- **Database Provider**: PostgreSQL (Dokploy in production, Docker Compose locally)
- **Deployment**: Docker image (`Dockerfile`, Next.js `standalone` output) on Dokploy; migrations run on container start
- **Authentication**: Single admin account from env (`ADMIN_USERNAME` / `ADMIN_PASSWORD`), HMAC-signed session cookie (`lib/session.ts`)
- **Styling**: Tailwind CSS, shadcn/ui
- **File storage**: `lib/storage.ts`, disk at `<STORAGE_DIR or ./storage>/uploads` (a mounted volume at `/app/storage` in Docker), or Cloudflare R2 when `R2_*` env is set (any S3-compatible bucket via `S3_*`)
- **Admin Protection**: `proxy.ts` checks the session cookie; the admin page and server actions verify it again via `lib/auth.ts`.

**Key Conventions**:
- Prisma is used strictly for database querying and mutations.
- Schema changes: edit `prisma/schema.prisma`, then `npx prisma migrate dev --name <change>` and commit the migration folder.
- **Code Quality**: All code must follow ESLint guidelines and pass `npm run lint`.
- **Deployment Readiness**: Code must successfully pass `npm run build` before considering work finished.
