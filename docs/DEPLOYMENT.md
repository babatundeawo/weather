# Deployment guide (no terminal needed)

You will use the GitHub website, GitHub Desktop and Windows File Explorer. Words like **repository** (a project folder on GitHub), **commit** (saving a snapshot) and **push** (sending it to GitHub) are explained as they appear.

## A. GitHub website: create the repository
1. Go to https://github.com/new while signed in as babatundeawo.
2. Repository name: `weather`
3. Choose **Public**. The free plan only publishes sites from public repositories.
4. Leave "Add a README" **off**. Click **Create repository**. You should see a mostly empty page with setup commands. Ignore them.

## B. GitHub Desktop: copy it to your PC
1. In GitHub Desktop choose File > Clone repository, pick `babatundeawo/weather`, then **Clone**.
2. Click **Show in Explorer** (Repository menu > Show in Explorer).
3. In File Explorer open the **View** tab > **Show** > tick **Hidden items**. This makes the `.github` folder visible.
4. Extract `weather-site.zip` **into this folder**, so `index.html` sits directly inside it (not inside another folder). If Windows asks to replace files, choose Replace.
5. Back in GitHub Desktop you should see about 25 changed files, including ones starting with `.github`. If `.github` is missing, redo step 3 and extract again.
6. In the Summary box type: `Add Harmattan weather app`
7. Click **Commit to main**, then **Push origin**.

## C. Get a free OpenWeather key
1. Sign up at https://home.openweathermap.org/users/sign_up and confirm your email.
2. Open https://home.openweathermap.org/api_keys and copy the key (a long mix of letters and numbers).
3. New keys can take up to a couple of hours to start working. A 401 error at first is normal.

## D. GitHub website: switch on Pages and add the key
1. Open https://github.com/babatundeawo/weather/settings/pages. Under **Build and deployment > Source** choose **GitHub Actions**.
2. Open Settings > **Secrets and variables** > **Actions** > **New repository secret**.
3. Name: `OPENWEATHER_API_KEY`. Secret: paste your key. Click **Add secret**.
4. Open the **Actions** tab. Click **Deploy to GitHub Pages** on the left, then **Run workflow** > **Run workflow**.
5. Wait for a green tick (about a minute). A red cross means open the run and read the red message; it says what is wrong in plain words.
6. Your site is at https://babatundeawo.github.io/weather/
7. Optional safety: Settings > **Code security** > turn on Dependabot alerts, secret scanning and push protection.

## E. Install on your phone and test
- **Android Chrome:** open the link, tap **Install** at the top of the page (or the browser menu > Install app).
- **iPhone Safari:** tap Share, then **Add to Home Screen**.
- **Offline test:** open the app once with data, switch on airplane mode, reopen it. You should see the last forecast and a banner saying you are offline.

## F. Quick checks
City search shows suggestions. Tapping one loads weather. The °C button flips to °F. Save city adds a chip. The theme button switches light and dark.

## G. If something goes wrong
| What you see | Cause and fix |
|---|---|
| Red cross in Actions about the secret | The secret is missing or misspelled. Re-add `OPENWEATHER_API_KEY` exactly, then Run workflow. |
| "OpenWeather did not accept the key" | The key is new. Wait up to two hours, or check you copied all of it. |
| Page not found at the link | Pages source is not set to GitHub Actions (step D1), or the first run has not finished. |
| Blank page | Open the Actions run and check it is green. Hard refresh with Ctrl+F5. |
| `.github` folder missing after extract | Hidden items were off. Do B3, extract again. |
| Old version still showing | Close and reopen the app. A "Refresh" message appears when an update is ready. |
| Too many requests | The free plan allows 60 calls a minute. Wait a minute. |

## H. Everyday changes
1. Change a file in the cloned folder (for example the text in `index.html`).
2. In GitHub Desktop write a short summary.
3. **Commit to main**, then **Push origin**. The site updates by itself in about a minute.

## Roll back
On GitHub open the **Commits** list, click the bad commit, choose **Revert**, create the pull request and merge it.
