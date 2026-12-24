# opp2c-site

Site for opp2c.com (GitHub Pages).

- `/` first page: request a demo, demo video, what's inside, training videos. The form sends to `https://app.opp2c.com/api/demo`
  (server code in the `erp` repo, `cloud/server/demo.ts`); requests are read on `https://app.opp2c.com/support.html`, Demo requests.
  "For enterprises" (`/#enterprise`) sends to the same place, with the number of people and a preferred day and time.
  Start free trial goes to `https://app.opp2c.com/signup.html` (also in the `erp` repo); it works only when the server has `SIGNUP_OPEN=1`.
  Log in goes to `https://app.opp2c.com/`: email and password only.
- `/training/` training videos. The list for both pages is `videos.js`: put a file under `/videos/` and write its path there.
- `/app/` browser-only demo of the ERP test build (v39.2). Not linked from the first page. Data stays in each visitor's browser. Not indexed (`noindex`).

- `/dp/` DayPebbles apps for children (home, My Day, Games, Talk). Self-contained static files; keep the `daypebbles-*` folders side by side.

To update the demo: copy the new single-file build to `app/index.html` and keep the "OPP2C public demo notice" block (style + script before `</body>`) and the `noindex`/favicon lines in `<head>`.

Fonts: IBM Plex Sans (OFL, `fonts/OFL.txt`). Screens in `/img/` show sample data with made-up names.
