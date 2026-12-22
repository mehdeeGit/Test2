# Tanbih rules: how they stay right

`deadlines-dz.json` is the only source of every date Tanbih shows: the app, the product page and the 30+ calendar feeds in `../cal/`.
It is written by Auress Labs from the official texts it cites. It is not tax advice.

## Monthly re-check (first working day of each month, about 30 minutes)

1. Read the news pages of the DGI (mfdgi.gov.dz), the CNAS, the CASNOS and the CNRC, and APS / Radio Algérienne for "prorogation",
   "report", "délai", "تمديد". Read the Journal officiel index for a new finance law or a decree that changes a deadline.
2. For each extension: add an entry to `overrides` (`key` = `<id>:<period>`, the new `date`, the `src` key, and the old date in
   `history`), and add the communiqué to `sources`. A balance payment (`irg_solde`, `ibs_solde`) follows its filing extension by itself.
3. When the Ministry of Religious Affairs announces a feast, add it to `holidays.confirmed` (`"<hijri year>-<month>-<day>": { "date", "src" }`).
4. Set `checked` to today on every rule you re-read, and the top-level `checked` to today.
   Rules with `stale_days: 30` (deadlines often extended by communiqué) show "à vérifier" after 30 days without a check;
   rules fixed by a code article have `stale_days: 180`.
5. In January, read the new finance law and move `horizon.to` so it stays at least 12 months after `checked`
   (the build refuses otherwise).
6. Run `node _tanbih/build.mjs` (it validates the file, writes the feeds, `app/rules.js` and the product page), then the engine
   test in auress-apps (`node tools/tanbih-engine-test.mjs <Test2 folder>`), commit and ask for "deploy".
   Subscribed calendars pick up the change within about a day.
