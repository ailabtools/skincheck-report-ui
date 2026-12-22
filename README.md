# SkinCheck Report UI
[![CI](https://github.com/ailabtools/skincheck-report-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/ailabtools/skincheck-report-ui/actions/workflows/ci.yml)

An English Next.js template for turning a Skin Analysis Pro response into a report. Explore scores in **Overview**, compare image layers and region outlines in **Skin maps**, review **Care plan**, then choose **PDF → Print / Save PDF**. The step numbers follow the analysis workflow, with photo capture as Step 1.

[Explore the interactive sample report](https://www.skincheck.pro/developer-api-docs/homepage-sample-report)

![SkinCheck Report UI overview](docs/preview-overview.png)

## Five-minute start

Use Node.js 20.9 or newer with npm.

```sh
git clone https://github.com/ailabtools/skincheck-report-ui.git
cd skincheck-report-ui
npm install
npm run dev
```

Open [the local app](http://127.0.0.1:3000). **Demo** uses a bundled portrait, Pro analysis, English care report and sample catalog. You can try every step offline after installation. No account, API key or camera access is needed.

**Import JSON** reads a successful Pro response in the browser, up to 32 MiB. Select the complete API response, its `data` object or its original `data.result` payload. Try `src/config/skin-analyze-sample/pro-api-response.json` to see the difference between analysis alone and the complete demo. Only embedded image layers load. A file without a portrait, advice or products will leave those items out. Import does not upload the file or store it on the server. Select **Demo** or reload to reset.

## Live analysis on your server

Live requests consume API credits. Use only portraits you have permission to process. Keep this template on loopback until you have added user authentication, access controls, rate limits and per-user spending limits at your gateway. The route checks same-origin browser requests, but anyone with direct access to an unprotected server could spend its credits.

1. Copy `.env.example` to `.env.local`. Set `SKINCHECK_API_KEY` on the server only. Keep it out of browser code, public environment variables, URLs, logs and source control. Keep the default `SKINCHECK_API_BASE_URL` unless you operate a trusted HTTPS gateway.
2. Restart the app and choose **Analyze photo**. Select a front-facing JPEG up to 8 MiB, with each dimension between 201 and 4095 pixels. Choose **Include skincare advice** only if you want a second, separately billed task.
3. Choose **Run analysis**. The browser sends the JPEG to the local server. A successful analysis remains available if the optional care task fails. With no key, the app offers setup instructions and `POST /api/analyze` returns 501 without contacting SkinCheck.

`src/pages/api/analyze.js` accepts raw `image/jpeg`. The optional `?advice=1` sends the full successful Pro `data` object for English advice. The server client in `src/lib/skincheck-client.js` uses native fetch and includes TypeScript declarations. It checks both HTTP and business errors, polls every 2.5 seconds by default and never retries paid submissions. Allow for 90 seconds per request and up to six minutes for polling when setting your gateway timeouts. Check task status before resubmitting after a timeout.

Review upstream [API behavior and credit rules](https://www.skincheck.pro/developer-api-docs) and the [OpenAPI contract](https://www.skincheck.pro/openapi.json). Configure consent, retention and log redaction for your deployment. A saved PDF may include a portrait and sensitive information.

## Customize the report

- Set your name in `src/config/brand.js` for the toolbar, browser title and print view. Adjust colors and type in `src/config/stitch-tokens.json` and the styles under `src/styles/`.
- The parser under `src/adapters/skin-analysis-parser/` normalizes observations. `src/adapters/professional-report.js` builds the shared model for the interactive and print views.
- To attach your own SKUs, supply `recommendationData` when creating the record in `src/pages/index.jsx`. Use `src/config/skin-analyze-sample/product-recommendation.en.json` as a shape reference. Map `priority_concerns` and each step’s `covered_concerns` to the care report’s concern IDs. Add steps to `morning`, `evening` or `special_care` with a `product` and optional `alternatives`. Use your own product IDs, names, brands and trusted HTTPS purchase URLs. The demo uses inactive links. Live catalog selection belongs to your application.

## Checks and local production build

```sh
npm test
npm run lint
npm run build
npm start
```

Tests use local fixtures and mocked requests. Keep real portraits and credentials out of test data.

## Scope and license

This report is for cosmetic skincare information. It does not diagnose medical conditions or prescribe treatment. Consult a qualified healthcare professional for medical concerns.

The template is distributed under the [MIT License](LICENSE). Bundled Inter and Newsreader fonts use the [SIL Open Font License](public/fonts/OFL.txt). Material Symbols Outlined uses [Apache 2.0](public/fonts/Apache-2.0.txt) with [attribution](public/fonts/NOTICE.txt).
