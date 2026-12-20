# Publish JobFlow with Cloudflare Pages

The website, demo and Chrome download share one build. Cloudflare serves only the static files in `dist/site`. Saved applications and CVs stay in the installed extension. There are no API keys, databases or server functions to configure.

[Open Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) · [Open the GitHub repository](https://github.com/lknzmzd/LKNZMZD-JOBFLOW) · [Inspect the Pages configuration](../wrangler.toml)

## 1. Connect the existing GitHub repository

1. Sign in to Cloudflare and select the account for the site. Under **Workers & Pages**, choose **Create application** and continue to **Pages**. Choose **Import an existing Git repository**.
2. Select **GitHub** and authorize the Cloudflare GitHub app for **lknzmzd/LKNZMZD-JOBFLOW**. When asked for repository access, choose only this repository. If it is missing, change the app’s repository selection in GitHub and reload the Cloudflare selector.
3. Choose the existing repository, then **Begin setup**. Use these settings.

| Setting | Value |
| --- | --- |
| Project name | `lknzmzd-jobflow` if available |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank for the repository root |
| Build command | `npm run build:pages` |
| Build output directory | `dist/site` |
| Node.js | 24, selected by the repository’s `.node-version` |
| Environment variables | None required on the first Git build |

4. Select **Save and Deploy**. In the log, check that dependencies installed and both test suites passed. Copy the production hostname Cloudflare actually assigns. A successful build on GitHub alone does not publish to Cloudflare.
5. Keep automatic deployments for `main` enabled. Future pushes rebuild the site and the downloadable Chrome ZIP. Installed unpacked extensions still need a manual update.

Use Git integration for ongoing deployment. The [prebuilt ZIP](../release/JobFlow-1.1.0-Cloudflare.zip) is a snapshot for local inspection or a separate Direct Upload project. A Direct Upload project cannot later be converted into a Git-integrated Pages project. The snapshot uses the bundled Website button and recognizes only the custom domain. For a live Pages connection download the extension from the Git-built site.

## 2. Verify the website and extension together

- Open the production home page, choose **Try live demo** and check for nine sample jobs. Use **Website** to return.
- Choose **Get for Chrome → Download Chrome ZIP**. Confirm that the archive contains `manifest.json` at its root. Extract it to a permanent folder. For an update, back up your workspace, replace the contents of the original folder and use **Reload** in Chrome.
- In desktop Chrome 130 or later, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select that folder. Pin JobFlow.
- Reload the production site. Choose **Connect extension**, then test **Job tracker**, **Add job**, **My CV**, **Archive** and **Settings**. Each opens a separate extension tab. Close the blank forms without saving. Choose **Disconnect** to end the connection for this page.
- Check **Website** in the popup and tracker. Downloads built by a production Pages deployment use the stable production hostname inferred from `CF_PAGES_URL` when `CF_PAGES_BRANCH=main`. A local or preview build opens an embedded copy.
- Check the home page response for the content security policy in [the headers file](../web/_headers). An unknown path should show the custom 404. Test on a phone for the responsive demo, and use desktop Chrome for the extension.

For a reproducible local check, run the following from the repository root with Node 24.

```sh
npm ci
npm run build:pages
npx playwright install chromium
npm run test:browser
npm run test:extension
python3 -m http.server 8788 --directory dist/site
```

Open [the local preview](http://localhost:8788/). Its install instructions, demo and ZIP work locally. The HTTP preview has no access to the installed tracker. The browser test checks response headers separately.

## 3. Optional custom domain

The proposed hostname is `jobflow.lknzmzd.com`. It is independent of `career.lknzmzd.com`. Check first that the desired subdomain is free and belongs to your account.

1. Open the **Pages project → Custom domains → Set up a custom domain**. Enter the hostname and continue. Review the proposed record. Stop if it would replace an existing service.
2. If Cloudflare manages the zone, confirm the proposed CNAME for the new host. Otherwise follow the displayed instructions at the DNS provider, pointing that subdomain at the actual production Pages hostname. Register the domain in Pages before adding the CNAME.
3. Wait until Cloudflare shows **Active** and verify HTTPS, the demo and the download. Leave the Pages hostname accessible for existing installations.
4. To point future Website buttons at the verified custom domain, set the **Production** build variable `JOBFLOW_SITE=https://jobflow.lknzmzd.com` and redeploy. Download the rebuilt ZIP and reload the extension in place. Both the stable Pages host and custom domain remain valid for that build.

## 4. Recovery

| Symptom | Action |
| --- | --- |
| The setup asks for a Worker deploy command | Go back to the Pages import flow. This project publishes static assets. |
| Build fails during dependency install | Check Node 24, the committed lockfile and automatic dependency installation. Include development dependencies. |
| Blank site or missing download | Verify `dist/site` as the output path. Never publish the project root or `dist/chrome`. Check the build log and retry the deployment. |
| Connect opens installation steps | Use the production host in the same Chrome profile. Install the production ZIP, allow its site access, and refresh the page. Hash previews, localhost and arbitrary sites cannot launch extension views. |
| Wrong Website destination | Check `CF_PAGES_BRANCH`, `CF_PAGES_URL` and any `JOBFLOW_SITE` override. The override accepts the proposed HTTPS domain or a single exact HTTPS Pages project host. Rebuild and reload the extension. |
| Previous records are missing | Verify you used the same profile and folder. Save any new records first, then use **Settings → Restore backup**. Restoring replaces the current workspace. |
| Production regression | Under **Deployments**, use the menu for the previous successful production deployment and choose **Rollback to this deployment**. Revert the source change before the next push. Reload the previous extension files separately if needed. |

## References

[Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Build variables](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Build image](https://developers.cloudflare.com/pages/configuration/build-image/) · [Headers](https://developers.cloudflare.com/pages/configuration/headers/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
