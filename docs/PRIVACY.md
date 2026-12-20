# JobFlow data and permissions

JobFlow 1.1.0 runs locally. The popup reads the current tab on demand to prepare a job draft. The user decides whether to save. HTML from job sites is treated as text. JobFlow does not fetch job ads in the background, send applications, contact recruiters or provide analytics.

| Access | Use |
| --- | --- |
| activeTab | Temporary access to the tab when the user invokes JobFlow |
| scripting | Read the main document and selected text, and run the requested Career Manager action |
| Optional access to https://career.lknzmzd.com/* | Read a local career snapshot or prepare an unsaved goal form after the user requests it |
| JobFlow website script | Handles launcher clicks on the exact HTTPS JobFlow home pages in this build |
| Extension service worker | Checks the sender and opens one of five built-in views |
| IndexedDB | Store job records, stage changes and saved CV text in this browser profile |

## Website connection

The packaged Website button opens a local extension page in offline builds or the production website in configured builds. The extension includes a small click handler for `https://jobflow.lknzmzd.com` and, on Pages production builds, the exact production Pages hostname. Only a top-level launcher page can connect. No content script runs automatically on job boards.

On the website, select **Connect extension** to enable the shortcuts in this tab. The webpage can observe the connection state. Only clicks on the five supported views can open an extension tab. No CV, job record, web history, credentials or application details pass through this connection. Use **Disconnect** or reload the page to stop it. Manage the underlying site access in Chrome’s extension settings.

The demo saves edits in a separate local database. Use fictional information. Reset examples from its settings or clear the website’s browser storage. Loading the site, downloading a ZIP or following external links sends ordinary web requests to those hosts. JobFlow adds no analytics scripts, tracking pixels or cloud accounts.

## Data flow

The saved record can contain a title, employer, URL, location, salary, work mode, posting, additional terms, application dates, notes, stage and history. JobFlow removes common tracking parameters, but job links can still contain private information. Review links before saving or sharing.

Reading a CV file extracts text locally. The original file is not retained by JobFlow. Imported career text includes the headline, summary and selected record fields. The direct importer excludes the profile name, location, evidence references, organization fields and goals. Free-text fields may still contain personal information.

A goal draft uses the title and employer, stage, planned next step, date, missing terms and an optional HTTPS job URL. Check all fields before opening the draft on Career Manager. The site can see content placed into its form. Clicking **Copy draft** puts the fields on the system clipboard. Opening a web link makes a normal browser request to the destination.

## User controls

- Edit or delete individual jobs. Use **My CV → Clear text → Remove saved CV** to remove the saved text.
- Use **Settings & data → Revoke site permission** to remove the optional site grant. This leaves previously imported text in place.
- Use **Settings & data → Clear workspace** and confirm to remove saved jobs and CV text. Uninstalling the extension can also remove its local data.
- Browser storage, exported files and copied text are unencrypted by JobFlow. Protect the browser profile and exports. Deleting a record here does not delete copies in Career Manager, downloads or other profiles.

There is no JobFlow account, remote database, activity tracking, background sync or remote model. The extension requests no permanent job-site host access.
