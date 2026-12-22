Awraqi site generators. All idempotent: run them again after a merge and they only add what is missing.
  node _studio/family-menu-add.mjs                   Awraqi in every menu and footer (Family and home column)
  python3 _studio/awraqi/patch_privacy.py .          the Awraqi notice in _privacy/build.mjs and its date in _privacy/config.json
  python3 _studio/awraqi/patch_studio.py .           the Awraqi card in /work/ (_studio/build.mjs, copy.json, extra.json)
  python3 _studio/awraqi/gen_page.py .               /solutions/family/awraqi/ from the Daftar Bayti shell, and the family hub card
  node _studio/build.mjs && node _privacy/build.mjs  rebuild the studio and privacy pages
If a merge conflicts in generated index.html files or in the two generators, take the other branch's version of those
files, then run the lines above in order (and that branch's own generators, such as _studio/menu-add.mjs).
App data and words (not needed for a merge):
  python3 _studio/awraqi/gen_data.py .                                   rules.json and missions.json (every source id checked)
  python3 _studio/awraqi/gen_words.py solutions/family/awraqi/app        words/ar.js and words/fr.js from strings.json
After changing an app file, bump its ?v= in app/index.html (and the data ?v= in app.js and sw.js, and CACHE in sw.js).
