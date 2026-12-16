# Testing BerylCore

## Local results · 16 December 2026

The following checks ran on Windows with Node.js 24.18.1, npm 11.16.0 and headless Microsoft Edge. The [CI workflow](../.github/workflows/ci.yml) runs on Ubuntu with Playwright Chromium. Check the [GitHub Actions runs](https://github.com/trongbinh2k5-ctrl/CommerceHub/actions/workflows/ci.yml) for the result of a particular commit.

| Suite | Passed | Evidence |
| --- | ---: | --- |
| Node test runner | 362 | [API and integration tests](../server/tests), [review rules](../server/src/modules/reviews/review-rules.test.ts) and [shipping rules](../server/src/modules/shipping/shipping-ruler.test.ts) |
| Vitest | 21 | [Client API](../client/src/api.test.ts) and [Excel sheet](../client/src/ExcelSheet.test.ts) |
| Playwright | 52 | [Shopping, account, chat, staff and admin flows](../client/e2e) |
| Same-origin deployment | 3 | [Express hosting, session reload and payment form navigation](../client/e2e-deploy/same-origin.spec.ts) |
| SePay simulation | 2 | [Signed form submission, callback confirmation and gateway failure](../client/payment-e2e/sepay.spec.ts) |
| Vercel build | 1 | [Slow catalog response and preview replacement](../client/e2e-vercel/vercel.spec.ts) |

The 58 browser checks use temporary data. The SePay tests intercept the gateway form and simulate notifications. The Vercel test holds the product response, checks for four previews without purchase controls, then releases the response and waits for purchasable products. This verifies behavior during a delay. It does not measure Render startup time.

To repeat the preview measurement, run `npm run test:vercel --prefix client` after installing the dependencies and browser below. Its output records elapsed time from local navigation until the test observes four placeholders. The test also checks that all four images load. The timing varies with the machine and browser, so it has no performance threshold.

## Reproduce the checks

Start in the repository root with Node.js 24. Use a clean environment with the three committed lockfiles. MongoDB Memory Server downloads a binary on first use and starts a local replica set for transaction tests.

```sh
npm ci
npm run deps:install
npm run check
```

The last command checks documentation links, Prettier, ESLint, TypeScript builds, Vitest and the backend tests. To investigate a particular failure, run the corresponding script in [package.json](../package.json).

Install the [Playwright browser](https://playwright.dev/docs/ci) once if needed. Windows uses an existing Edge installation when available. Set `BROWSER_EXECUTABLE` to select a specific executable.

```sh
cd client
npx playwright install --with-deps chromium
cd ..
```

Stop any local demo server first. Browser suites start and stop their own services on ports 4173, 5001 or 5002. Run the commands in order because the Vercel test replaces the default client build.

```sh
npm run build --prefix client
npm run test:e2e --prefix client
npm run test:deploy --prefix client
npm run test:sepay --prefix client
npm run test:vercel --prefix client
```

## What to inspect

- [Checkout retry tests](../server/tests/checkout-idempotency.test.ts) check whether retries can create duplicate orders or decrement inventory twice.
- [GHN tests](../server/tests/ghn.test.ts) and [the shipping panel test](../client/e2e/ghn.spec.ts) exercise shipping with simulated carrier responses.
- [Refund completion](../client/e2e/refund-completion.spec.ts) covers the store recording an external transfer. The application does not send money.
- [Responsive layout tests](../client/e2e/visual.spec.ts) check phone, tablet and desktop widths. They cover one Chromium-based browser per run.

These checks do not verify real transfers, physical delivery, live mailbox access or capacity under production traffic.
