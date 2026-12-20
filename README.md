# LKNZMZD JobFlow 1.1.0

A Chrome Manifest V3 companion for [Career Manager](https://career.lknzmzd.com/). Collect a job from an open tab, compare its requirements with your CV, and track the application from Saved through Offer or Archive.

[Download for Chrome](https://github.com/lknzmzd/LKNZMZD-JOBFLOW/raw/main/release/JobFlow-1.1.0-Chrome.zip) · [Website ZIP](https://github.com/lknzmzd/LKNZMZD-JOBFLOW/raw/main/release/JobFlow-1.1.0-Cloudflare.zip) · [Cloudflare deployment guide](docs/CLOUDFLARE.md) · [Checksums](release/SHA256SUMS)

## New in 1.1

Open **Website** from the JobFlow popup or tracker. The bundled copy works offline. On the hosted page, choose **Connect extension** to activate the shortcuts for this tab. The website can open the tracker, a blank job form, My CV, Archive and Settings. It cannot retrieve records or submit applications. The demo uses separate example data.

**Upgrading from 1.0** — Save a backup under Settings & data first. Close the tracker, extract the new files into the original folder and click **Reload** in `chrome://extensions`. Keep the old extension installed. Loading a different folder can change the extension ID and open an empty workspace.

## Get started

1. Extract the Chrome ZIP to a permanent folder. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`. Pin JobFlow from Chrome’s Extensions menu. Chrome 130 or newer is required.
2. Open the JobFlow popup and click **Job tracker**. You can also use **Extension options**. Open **My CV**, paste your text or select a file, check the text and click **Save CV**.
3. On LinkedIn, Indeed or an employer’s site, open one role and expand its description. Click JobFlow. Highlight a passage first to capture only that text as the description. Review all fields, especially the employer and job link, then click **Save job**. Closing the popup discards unsaved edits.
4. Open a card and select any matched or missing term to inspect the source. Use **Edit job** to add exact requirements, notes, a next step and a date. Drag between stages, use the three-dot menu or change the stage inside a card. Stage history records each change.
5. Search, filter, sort or switch to list view. **Export** downloads visible jobs to CSV. **Settings & data → Save backup** includes the entire workspace and CV. Keep the backup private.

## Career Manager

**My CV → Import from Career Manager** requests optional access to the exact Career Manager site. It opens the web app in a background tab and reads your existing local profile in that Chrome profile. JobFlow displays the selected text before saving it. To use another deployment, choose **Data & privacy → Export JSON** in Career Manager and choose that file in **My CV**.

Open a job and choose **Career Manager goal**. Edit the draft, then click **Open draft in Career Manager**. Review the new goal and click **Save goal** there. Use **Copy draft** if the form has changed. Import again to refresh your CV after changes. There is no continuous sync.

## Demo

Open the standalone HTML in a normal desktop browser with local storage enabled. The nine postings, salaries, dates and CV are fictional. Use **Settings & data → Reset examples** to start over. The standalone demo supports manual job entry, file imports and a copyable goal draft. Tab capture and the direct Career Manager connection require the extension. Keep real records in the installed extension. Some browsers isolate or clear storage for local HTML files.

## How to interpret a match

The score is the rounded percentage of distinct detected terms found in the saved CV. Preferred terms count equally and are labelled when recognized. A short dictionary groups common English and German aliases. You can add up to 40 comma-separated exact terms per job. A numeric experience check compares an explicit years phrase in the posting with years mentioned in the CV. Verify the field and the dates yourself.

This is a keyword comparison. It cannot verify proficiency, work authorization, degree equivalence, negation, field-specific experience or hiring likelihood. A missing term can reflect a different phrase. Add evidence only for experience you have. If either the CV or the detected term list is empty, the match stays blank.

## Limitations and recovery

- Dynamic postings, login walls, collapsed text, embedded frames and changing page layouts can limit capture. Select the relevant passage first or use **Add job**. No bulk collection or automated applications are included.
- Supported imports are text PDFs up to 40 pages, DOCX body paragraphs, TXT, Markdown and Career Manager schema v1 JSON. Maximum file size is 10 MB and CV length is 100,000 characters. Scans require text from another source. Check the preview for missing columns, symbols or headings.
- Dates are visible in the tracker. They do not trigger operating-system notifications. Archived jobs are kept until deleted.
- Restore accepts JobFlow backups up to 50 MB and 2,000 jobs. Back up before replacing a workspace. CSV is for reporting only. A Career Manager JSON export is a CV source, separate from a JobFlow backup.
- See [Data and permissions](docs/PRIVACY.md) and [Development and QA](docs/DEVELOPMENT.md).

## Cloudflare and automatic deployments

[Connect this repository in Cloudflare Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) using branch `main`, no framework, build command `npm run build:pages` and output directory `dist/site`. The [guide](docs/CLOUDFLARE.md) covers GitHub access, testing, domain setup and rollback. Use the site download after deployment to get an extension that recognizes the production Pages hostname.

## Build from source

Use Node.js 24 and npm in this directory.

```sh
npm ci
npm run build:pages
npx playwright install chromium
npm run test:browser
npm run test:extension
```

Load `dist/chrome` as the unpacked extension. The website is under `dist/site`. The standalone demo HTML and the complete Cloudflare archive are under `dist`. No keys, backend, registration or external AI service are required.
