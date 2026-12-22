# Tunify

Hebrew music quiz for solo or pass-and-play. Use Node 24 and run `npm ci`, `npm test`, then `npm run dev -- --mode production` to enable the Supabase leaderboard. The bundled configuration contains only a public client key. The SQL migration has already run on the configured project. Set the Supabase Auth Site URL to the deployed site for email confirmation.

Build with `npm run build`. Serve dist over HTTP. For GitHub Pages publish the contents of dist at the root of the gh-pages branch and select that branch in Pages settings. Hash routing supports repository subpaths.

Refresh iTunes metadata from the project directory with `python3 catalog.py` before rebuilding. The browser streams previews from Apple. The compressed catalog contains metadata only. Review Apple usage terms and music rights before public distribution. Years are release dates supplied by Apple, including reissues. Difficulty uses search rank as a proxy. The device keeps history, favorites and rotation state. Public scores are opt-in and self-reported, unsuitable for prize competitions.
