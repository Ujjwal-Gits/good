# Sujan & Anisha · online wedding invitation

Two designs, frontend only (Vite). Vercel builds it with `npm run build` and serves `dist/`.

| Design  | Link                       |
|---------|----------------------------|
| Rajdwar | `/rajdwar/sujan-anisha`    |
| Chitra  | `/chitra/sujan-anisha`     |

Any name after the design works (`vercel.json` rewrites `/rajdwar/*` and `/chitra/*`), so the link can be renamed
without code changes.

## Editing
Everything the guests read is in **`src/config.js`**: names, parents, the family list (`relatives`), dates, venues,
the card wording, photos and music. Still placeholders there: the dates/times/venues of both ceremonies and the
bride's parents. For a Google Maps link on a venue, fill its `mapQuery`.

Photos live in `public/photos/sujan/` (`-lg` 1280px and `-sm` 720px WebP).

## Run locally
```
npm install
npm run dev      # http://localhost:5173/rajdwar/sujan-anisha
```

No RSVP form, no server, no tracking.
