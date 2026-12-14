# Build and deployment

## Infrastructure

The website is hosted on Cloudflare Pages at https://zaganblack.com, with source in the private GitHub repository `zagans-universe`. GitHub Pages is no longer the production host. Sanity Studio is deployed separately from the `zagan-cms` project.

## Local development

Use a Node.js version supported by the installed Vite release. Run `npm ci`, then `npm run dev`. Set the following in `.env.local` (never commit actual credentials):

```dotenv
VITE_EMAILJS_SERVICE_ID=
VITE_EMAILJS_TEMPLATE_ID=
VITE_EMAILJS_PUBLIC_KEY=
VITE_SANITY_PROJECT_ID=
VITE_SANITY_DATASET=production
```

VITE-prefixed values are exposed in the browser bundle. Never put a Sanity write token or other private credential in them. Sanity reads published content from the public dataset without a token. Configure allowed CORS origins for localhost, production and any preview origin used for testing.

## Cloudflare Pages

Expected build configuration (verify in dashboard): production branch `main`, build command `npm run build`, output directory `dist`, repository root as build root. Configure the same five environment variables for production and previews as needed.

`npm run build` runs TypeScript, Vite and `scripts/generate-routes.mjs`. The route script generates static entry pages and a `404.html` fallback; it still emits a legacy `.nojekyll` file from GitHub Pages. No change to the build script is required for this documentation update. Use `npm run preview` to test the output.

Review `git status`, build and test locally, commit and push to `main`. Verify the Cloudflare deployment and custom domain. Test direct room URLs, navigation, contact delivery, Sanity playback and artwork, shaders and fallback behavior. If necessary, restore a known-good deployment through Cloudflare and reconcile the source branch.

## CMS maintenance

Run `npm run dev` from the separate CMS project for local schema development; use `npx sanity deploy` to publish Studio changes. Normal album and track publication does not require redeploying Studio or the website. Keep CMS source backed up privately and revoke temporary migration tokens. Monitor asset storage and bandwidth.

## Repository hygiene

Keep `.env*` (except safe examples), `node_modules`, `dist`, and local backups out of version control. Keep internal documentation outside `public`; files in `public` are copied into the deployed site. Retain public copyright and third-party notices. Private source control does not make deployed client code, assets or the public Sanity dataset private.
