# opp2c-site

Site for opp2c.com (GitHub Pages).

- `/` landing page (OPP2C branding)
- `/app/` browser-only demo of the ERP test build (v38.6: full-audit fixes, contract currency with exchange rate). Data stays in each visitor's browser (IndexedDB/localStorage). Not indexed (`noindex`).

To update the demo: copy the new single-file build to `app/index.html` and keep the "OPP2C public demo notice" block (style + script before `</body>`) and the `noindex`/favicon lines in `<head>`.
