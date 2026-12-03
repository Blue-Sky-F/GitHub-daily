# GitHub Daily

A lightweight Chinese homepage for discovering recently created GitHub repositories, plus a daily email digest.

## Live site

Visit **[GitHub Daily](https://Blue-Sky-F.github.io/GitHub-daily/)**.

## Preview

Open `index.html` in a browser, or serve this folder with any static web server. The project list uses the public GitHub Search API. Its unauthenticated rate limit applies to the browser view.

## Deploy with GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` publishes the site on every push to `main`. Create a GitHub repository, push this project to its `main` branch, and allow GitHub Actions to deploy Pages in the repository settings. The deployment URL appears in the workflow run summary.

## Daily email setup

The GitHub Actions workflow sends one digest each day at 08:00 China Standard Time (00:00 UTC). In the repository settings, configure:

- **Actions secret** `RESEND_API_KEY`: an API key from Resend.
- **Actions variable** `DIGEST_TO`: recipient email address.
- **Actions variable** `DIGEST_FROM`: a sender address verified with Resend.

Then enable Actions for the repository. Use **Actions → Daily GitHub project digest → Run workflow** to send a manual test. The workflow queries repositories created in the previous 24 hours and orders them by total stars. GitHub scheduled workflows can be delayed during periods of high load.
