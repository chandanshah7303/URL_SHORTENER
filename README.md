# LinkForge

LinkForge is a MERN URL shortener: a React + TypeScript frontend and an Express + TypeScript API backed by MongoDB.

## Run locally

1. Install dependencies in `apps/api` and `apps/web` with `npm install`.
2. Copy `apps/api/.env.example` to `apps/api/.env`, add a MongoDB connection string, and set a private `JWT_SECRET` of at least 32 characters.
3. Copy `apps/web/.env.example` to `apps/web/.env`.
4. Start the API with `npm run dev` from `apps/api` and the frontend with `npm run dev` from `apps/web`.

The frontend defaults to the API at `http://localhost:5000`; Vite usually serves the web app at `http://localhost:5173` (or the next available port). A short link using `localhost` is only reachable on the computer that created it. Sending that URL to someone else sends them to *their own* computer, not yours.

## Make links reachable by other people

The app must be deployed to internet-accessible hosts (or exposed through a secure tunnel for a temporary demo). Configure the frontend **before building** it:

- `VITE_API_URL`: public API base URL ending in `/api/v1`, for example `https://api.example.com/api/v1`.
- `VITE_SHORT_URL_BASE`: public origin that receives short-code requests, for example `https://go.example.com`. If omitted, the frontend uses the API origin.

The public short-link host must route `GET /:shortCode` to the Express API, where the redirect endpoint lives. The API also needs a reachable MongoDB instance, and the deployed frontend must use the public API URL. Rebuild and redeploy the frontend after changing its `VITE_*` values because Vite embeds them at build time. Do not use `localhost` in deployed frontend environment variables.

For local development on one computer, leave both sample values as `localhost`. A temporary tunnel or deployment is needed for sharing links over the internet; running Vite locally alone does not publish the app.

## Verify builds

- API: run `npm run build` in `apps/api`.
- Web: run `npm run build` in `apps/web`.

The API health check is `GET /api/v1/health` on the API host.

## Deployment setup (Render API + Vercel web)

Deployment configuration is included in `render.yaml` and `apps/web/vercel.json`.

1. Push this repository to a Git provider.
2. Create a MongoDB Atlas database and allow connections from your API host. Keep the database password private.
3. In Render, create a Blueprint from the repository and deploy the `linkforge-api` web service. Set its `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and later `CORS_ORIGINS` to the exact Vercel site origin (for example `https://linkforge.vercel.app`, with no path or trailing slash). Render provides `PORT` automatically.
4. In Vercel, import the same repository and set the project root to `apps/web`. Configure `VITE_API_URL` as `https://<your-render-service>.onrender.com/api/v1` and `VITE_SHORT_URL_BASE` as `https://<your-render-service>.onrender.com`.
5. Deploy the Vercel site, copy its exact HTTPS origin into Render's `CORS_ORIGINS`, then redeploy the API. Redeploy the frontend after any change to its `VITE_*` settings.
6. Verify `https://<your-render-service>.onrender.com/api/v1/health`, register/sign in on the Vercel site, create a short link, and open it in a private window or another device.

Do not commit `.env` files or send database credentials or JWT secrets in chat. The project configuration prepares the services, but provisioning accounts, entering private values, and pushing the repository require your provider logins and actions.