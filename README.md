# BG27 The Edge

**30 days. £10,000. What's your edge?**

A solo investing and prediction game with play money. Buy fictional shares and commodities, back fictional football
results and take positions on simulated economic events. Your score is the profit you make in 30 days; beat your own
best runs.

- Play: open `index.html` through any static web server (ES modules don't load from `file://`), e.g.
  `python3 -m http.server` and visit http://localhost:8000. On GitHub Pages, serve from the repository root.
- Test: `node test/sim.mjs [games]` plays hundreds of worlds with bots and checks balance, calibration,
  accounting and determinism.
- Specification: [`docs/spec.md`](docs/spec.md). Notes for contributors: [`CLAUDE.md`](CLAUDE.md).

No real money is involved, and every company, club and person is fictional.
