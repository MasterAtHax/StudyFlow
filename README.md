# StudyFlow

A small student planner built with plain HTML, CSS and JavaScript.

## Run it

1. Download or unzip the project.
2. Keep `index.html`, `style.css` and `app.js` in the same folder.
3. Open `index.html` in a modern browser.
4. Add tasks, due dates and classes. Your information is saved in that browser using localStorage.

No Node.js, npm, database or build step is needed.

## What's included

- Dashboard with task counts and upcoming deadlines
- Add, complete and delete tasks
- Task filters and priority labels
- Monthly calendar with task markers
- Manually editable weekday timetable
- Responsive layout for phones, tablets and computers

## About the SBHS Portal API

This version does **not** connect to the Student Portal yet. The supplied API guide says authenticated data requires an app registered in **My SBHS Apps**, OAuth 2.0 authorisation, and the `all-ro` scope. A browser-only app must be registered as a public/non-confidential client and use PKCE; an app secret must never be put in frontend JavaScript. The guide also says API results must not be stored centrally. This starter keeps planner entries in the user's own browser and does not send them to a server.

A real Portal integration should be added only after registering the app and confirming the current API endpoint details. Do not ask users for their school password.

## Files

- `index.html` — page structure
- `style.css` — appearance and responsive layout
- `app.js` — tasks, calendar, timetable and local saving

## SBHS Portal connection

1. In `config.js`, replace `PASTE_YOUR_SBHS_APP_ID_HERE` with the App ID shown for your registered **Public** app in My SBHS Apps.
2. Confirm the registered redirect URI is exactly `https://masterathax.github.io/StudyFlow/callback.html`.
3. Publish the updated files to the `main` branch used by GitHub Pages.
4. Open the live site, choose **SBHS Portal**, then select **Connect SBHS**.
5. Sign in only on the official SBHS authorisation page and approve the read-only `all-ro` scope.

The Portal page currently displays the returned JSON from each documented endpoint so that the integration does not guess field names or response shapes. Once the live response structures are confirmed, the timetable, notices and events can be presented as formatted StudyFlow components.

The browser makes requests directly to the SBHS API. Browser access depends on the Portal's CORS configuration; an endpoint may be available from a server but still reject browser-based requests. StudyFlow does not include a client secret and does not send Portal data to a StudyFlow backend.
