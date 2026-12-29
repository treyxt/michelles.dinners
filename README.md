# Michelle & Trey's Dinners

Pick the week's dinners and get one shopping list, priced at Whole Foods and Trader Joe's.

- **Dinners:** choose from the 20 regular dinners. Shared ingredients are counted once, and each dinner shows only what it would add.
- **Surprise me:** picks three dinners at random, within a budget if you set one.
- **List:** untick anything already at home. Tap a price to change it.
- **Kitchen:** mark what's in stock across all ingredients.

The site is plain HTML, CSS and JavaScript in `public/`, with no build step. To run it locally:

```sh
python3 -m http.server 8000 -d public
```

To pack the site into one file that opens without a server:

```sh
python3 scripts/build_single_file.py dinners.html
```

| To change | Edit |
|---|---|
| Dinners, ingredients, starting prices | `public/data.js` |
| Plate drawings | `public/plates.js` |

Picks, stock, budget and price changes are saved in the browser on each device, not on a server.
Starting prices were gathered on 2026-12-28 and are not confirmed for a specific store. A `~` in the list marks an estimate, an older price or a placeholder.

Fonts are Bricolage Grotesque and Figtree, both under the SIL Open Font License (see `public/fonts/`).
