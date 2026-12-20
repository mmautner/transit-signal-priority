# Treating every vehicle the same puts bus riders last

A page about stoplights that wait for buses, at https://maxmautner.com/signal-priority/. An invented intersection with El Camino Real numbers: watch one bus with and without a stoplight that waits, see how many riders make it worth it, then see a year of it.

| Path | What |
|---|---|
| `site/model.js` | Every number on the page. No page code, so it runs under Node too |
| `site/app.js` | The opening animation, the chart, and the numbers in the text |
| `site/template.html` | Markup, styles and the methodology ("How this is worked out") |
| `site/og/make_og.mjs` | Draws the preview image, `site/og/index.png`, with the page's own code. Run it again if the drawing changes |
| `deploy.sh` | Test, build, upload to S3, invalidate CloudFront |
| `test/model.test.js` | Checks the model against textbook delay formulas |
| `build_site.py` | Builds `dist/signal-priority/` with maxmautner.com's head, header and footer |

```sh
node --test test/*.test.js
python3 build_site.py --dev
cd dist && python3 -m http.server 8791 --bind 127.0.0.1    # http://127.0.0.1:8791/signal-priority/
```

## Deploy

```sh
./deploy.sh --dry-run    # test, build and show what would upload
./deploy.sh              # upload changed files and invalidate /signal-priority/*
```

## Video

`share/film.sh` films one loop of the opening animation from the local preview: `share/stoplight-waits.mp4` for posts, `share/stoplight-waits.gif` for email. Neither is deployed. Rerun it if the animation changes.
