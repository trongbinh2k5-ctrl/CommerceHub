# Deployment

The [public storefront](https://berylcore.vercel.app/) uses the Vite build on Vercel. Render runs the Express API. The browser requests relative URLs, so a user can refresh a product page or return from checkout without switching storefront hosts.

## Where to change settings

| Location | Configuration |
| --- | --- |
| Vercel project | Choose `client` as the root and Vite as the framework. The [project configuration](../client/vercel.json) builds with `--mode vercel`, publishes `dist`, forwards API and health requests, and handles React Router deep links. |
| Render service | Use the repository root. [render.yaml](../render.yaml) defines the build, start command, health check and optional same-origin frontend. The blueprint currently points to `frontend/full-implementation` with automatic deploys off. |
| Render environment | Configure the MongoDB connection, JWT secret and optional provider credentials there. Use [the server template](../server/.env.example) for variable names. Store secrets only on the server. |
| Public URLs | Set `PUBLIC_APP_URL` to `https://berylcore.vercel.app` and include that origin in `CORS_ORIGINS`. Use the same storefront for email links and the browser payment return. Configure provider notifications to reach the API separately. |
| MongoDB | Use a replica set for transactions. With `UPLOAD_STORAGE=gridfs`, uploaded product images persist across API restarts. |

Changing GitHub's default branch leaves deployment settings under each host's control. Before retiring a branch, check the production branch in Vercel, the linked branch in Render and the blueprint. Verify the deployed commit in each dashboard.

## Verification after a release

1. Open [the health endpoint through Vercel](https://berylcore.vercel.app/health) and check that the API responds. The first request may take longer after inactivity.
2. Open [the store](https://berylcore.vercel.app/). While the catalog loads, the Vercel build shows preview cards. Wait for the real catalog and prices before testing purchase controls.
3. Open a product from [the catalog](https://berylcore.vercel.app/products) and refresh its URL. The same product should load again.
4. Use a dedicated test account to check sign-in and reload behavior. Run checkout and payment simulations with [the isolated test suites](testing.md).

For a deployment where Express serves the built client and API from one host, see the [single-service Render guide](integrations/DEPLOY-RENDER.md).
