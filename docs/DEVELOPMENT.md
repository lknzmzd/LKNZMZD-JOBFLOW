# JobFlow development and QA

## Project map

| File | Responsibility |
| --- | --- |
| src/manifest.json | Chrome Manifest V3 entry points, minimum version and access scope |
| src/capture.mjs | Injected single-tab reader, DOM selectors and JobPosting JSON-LD |
| src/core.mjs | Link normalization, duplicate checks, history, CSV, CV matching and goal projection |
| src/storage.mjs | IndexedDB transactions and backup validation |
| src/career.mjs | Optional site grant, profile read and new goal form |
| src/imports.mjs | Local PDF, DOCX and text extraction |
| src/popup.jsx | Review and save the current advertisement |
| src/dashboard.jsx, src/panels.jsx, src/components.jsx | Board, list, filters, editing, privacy controls and evidence |
| src/demo.mjs | Standalone demo seed and local dates |
| src/connect.mjs, src/navigation.mjs, src/routes.mjs | Trusted website clicks, five allowed actions and extension service worker |
| web/ | Static landing page, illustration, launch UI, production origins and security headers |
| build.cjs | React app, local icons, notices, independent demo, site and ZIP generation |

The build uses esbuild and npm dependencies pinned by the lock file. The PDF.js 5.6.205 minified module and worker in vendor/pdf are copied from the upstream pdfjs-dist package, with its license and version. Keep both files on the same release. The demo embeds these modules so PDF extraction works offline. The Chrome build loads both from its own extension origin. Third-party notices ship in the extension and the HTML. All demo listings are fictional. Referenced company names and marks belong to their owners.

Use Node 24. Follow the build commands in the README. To create a Chrome ZIP, archive the **contents** of dist/chrome with manifest.json at the root. Do not package the demo, node_modules, user data or test records in the Chrome ZIP.

## Companion contract

This adapter targets Career Manager v0.2.0, schemaVersion 1. The static Pages app and the private server share an export shape. Only the static app at https://career.lknzmzd.com/ is used for direct access. Server deployments can use a file export. The adapter does not require Career Manager code changes.

1. On a user click, request optional access to that origin and open a fresh tab. The import action reads the existing career-manager v1 IndexedDB database, workspaces store, personal key, snapshot.document. If absent, the import exits without creating the database. The importer returns only headline, summary and record kind/title/level/details fields, excluding goals.
2. JobFlow projects these fields into editable CV text. The user must save the preview. No imported data is used as HTML.
3. For an outgoing goal, show and allow editing of the draft, then open /#goal on the same origin. Match the current English **Add goal** button, click it and fill title, details and evidenceUrl in the open form. The user controls **Save goal** in the companion. There is no direct write to Career Manager storage.
4. Unknown data shapes, denied access or missing form controls lead to explicit fallback instructions. CSV is a reporting format. JobFlow backup JSON and Career Manager workspace JSON have different schemas.

## Verification

Run npm run build:pages for unit tests, build and ZIP validation. Build before running the browser suite. The suite uses Playwright with isolated contexts and local fixtures for all web destinations. Set CHROMIUM_PATH to use a local Chromium executable. Tests simulate the chrome.tabs, chrome.permissions and chrome.scripting interfaces and run the actual bundled functions against fixture pages.

For companion integration testing, optionally set CAREER_BUNDLE to an offline browser IIFE compiled from the separately maintained Career Manager frontend/src/main.tsx entry in production Pages mode, with a #root mount point. Do not include production records. The test seeds one temporary profile, imports it, verifies that the goal draft leaves the revision unchanged and saves it to that isolated database. Without this optional bundle the suite uses a minimal HTML form.

The companion tests can use either a local Career Manager build or the fallback form. The tests cover desktop and mobile layouts, drag and drop, filters, saved records, duplicate URLs, status changes, file imports, the goal handoff, selected text and sample job markup. The site suite exercises the built website and routes with simulated Chrome messaging, including an isolated demo under the Pages content security policy. Use npm run test:extension with Playwright’s full Chromium to load the actual unpacked extension in a temporary profile. The HTTPS site uses a local fixture. No live accounts are needed.

## Release packaging

Build with a clean environment and no Cloudflare variables to produce portable archives. Copy the two ZIP files from dist and dist/site/downloads into release and refresh SHA256SUMS for a new version. The website ZIP contains the Chrome download. The Chrome ZIP includes an offline copy of the site without a recursive archive. The Git build publishes fresh assets from dist/site independently of release snapshots. Refer to [Cloudflare deployment](CLOUDFLARE.md) for the production build settings.

### Before store submission

- Load the unpacked build in a clean Chrome profile and check for manifest or runtime errors. Pin the extension and test an unsupported tab and a normal HTTPS tab.
- Try one real job each on LinkedIn, Indeed and an employer site. Check hidden text, selected text precedence, company, job link, work mode and duplicate prevention.
- Test the optional site permission with both decline and accept. Confirm revocation under Settings. Test a new profile, an existing local profile and JSON fallback.
- Verify that the goal remains a draft until saved and that the CV, notes and evidence references are absent from the draft.
- Back up a test workspace, clear it, restore it, and confirm the CV, next dates and histories. Check the CSV in the intended spreadsheet application.
- Confirm the current privacy disclosure, dependency licenses and store materials before any public release.
