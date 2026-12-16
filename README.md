This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Local setup

1. Copy `.env.example` to `.env` and fill it in. The default `DATABASE_URL`
   points at the local Docker database below.
2. Start PostgreSQL in Docker and create the tables:

```bash
npm run db:up       # start the database
npm run db:migrate  # apply prisma/migrations
npm run db:down     # stop it, keeping the data
npm run db:reset    # wipe it and recreate the tables
```

3. Log in at `/login` with `ADMIN_USERNAME` / `ADMIN_PASSWORD` to manage projects.

Projects are case studies: each one has its own page at `/projects/<slug>` with a
photo slider, overview, challenge, solution and impact. Uploaded images are saved in
`./storage/uploads` (or a Cloudflare R2 bucket when the `R2_*` variables are set).

### Changing the database schema

Edit `prisma/schema.prisma`, then create a migration and commit it:

```bash
npx prisma migrate dev --name describe-the-change
```

Production applies pending migrations automatically when the container starts.

### Development server

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Dokploy

The app ships as a Docker image (`Dockerfile`). On start it runs
`prisma migrate deploy`, then the standalone Next.js server on port 3000.

1. **Database**: in your Dokploy project, create a PostgreSQL database and copy its
   *Internal Connection URL*.
2. **Application**: create an application from this Git repository,
   Build Type **Dockerfile**.
3. **Environment**: set `DATABASE_URL` (the internal URL), `ADMIN_USERNAME`,
   `ADMIN_PASSWORD`, `AUTH_SECRET`, `RESEND_API_KEY` and `GROQ_API_KEY`. See `.env.example`.
4. **Volume**: Advanced > Mounts > add a *Volume* mount with mount path
   `/app/storage`, so uploaded images survive redeploys.
5. **Domain**: add your domain with container port `3000` and HTTPS enabled.
6. Deploy.
