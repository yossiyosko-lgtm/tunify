# Tunify

Hebrew music quiz for solo or pass-and-play. Use Node 24 and run `npm ci`, `npm test`, then `npm run dev -- --mode production` to enable the Supabase leaderboard. The bundled configuration contains only a public client key. The SQL migration has already run on the configured project. Set the Supabase Auth Site URL to the deployed site for email confirmation.

Build with `npm run build`. Serve dist over HTTP. For GitHub Pages publish the contents of dist at the root of the gh-pages branch and select that branch in Pages settings. The build generates individual route directories for GitHub Pages. Legacy hash links are upgraded in the browser. The primary site deploys the static build to main on created-byai.github.io.

Refresh iTunes metadata from the project directory with `python3 catalog.py` before rebuilding. The browser streams previews from Apple. The compressed catalog contains metadata only. Review Apple usage terms and music rights before public distribution. Years are release dates supplied by Apple, including reissues. Difficulty uses search rank as a proxy. The device keeps history, favorites and rotation state. Public scores are opt-in and self-reported, unsuitable for prize competitions.

## Community difficulty

Apply migrations in order, then pipe the output of python3 seed.py into the project SQL console once for the bundled track IDs. Postgres jobs request an artist every 15 minutes and periodically add artists from Apple charts. Imports stop above 350 MB of database size. Previews stream directly from Apple. Chart genre tags and release years are approximate.

The client estimates familiarity with four prior observations based on iTunes position. Easy weights recognition cubed, hard weights nonrecognition cubed, both with a small exploration floor. Medium favors intermediate recognition. A browser profile has one editable anonymous vote per track. Only a correct song counts as recognized. Timeouts, artist-only guesses and skips count as missed. The latest completed round replaces the previous vote for that profile and track.

## Music search

The original Base44 player and scorecard presentation is adapted in Original.jsx. Search starts locally and calls the iTunes API after a typing pause. Artist matching uses Apple IDs where available. Favorites and personal artist selections stay in local storage. Run python3 artist_ids.py after refreshing the bundled catalog. The Eurovision selection in eurovision.py matches a curated set of participating songs by artist and title and uses the contest year. Available recordings can differ from the live performance.
