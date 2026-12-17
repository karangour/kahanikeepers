# Kahani Keepers

The code for www.kahanikeepers.com. Only what the site actually uses lives here.

```
KahaniKeepers/
  website/                   the live site, exactly as it is served
    index.html               home page (and its images, favicon, sample PDFs)
    companion/               shared engine for every book's listening companion
    kt_anandarama_sarma/     one folder per book, named after the family
      book/                  the digital book    -> /kt_anandarama_sarma/book/
      av/                    the companion       -> /kt_anandarama_sarma/av/
  tools/                     helper scripts (lead-notifier.gs runs in Google Apps Script)
  .github/workflows/         publishes website/ to GitHub Pages on every push to main
```

Design files, interview recordings and transcripts used to build a book are not kept
here. Only the web-ready pieces made from them (sized images, chosen clips, book text)
go into `website/`.

## How the site goes live

Every push to `main` that touches `website/` publishes that folder to GitHub Pages
(repo karangour/kahanikeepers). The folder layout inside `website/` is the web
address layout, so moving a folder there changes its link.

## Run it on this computer

```bash
python3 -m http.server 8123 --directory website
```

Then open http://localhost:8123/.

## Adding a new book

1. Make `website/<family-name>/` for what goes online:
   - `book/`: copy `website/kt_anandarama_sarma/book/` and replace `book-data.js` and `img/`.
   - `av/`: copy `website/kt_anandarama_sarma/av/` and follow `website/companion/README.md`.
2. Push to `main`. It's live at `www.kahanikeepers.com/<family-name>/book/` and `/av/`.

Keep folder names lowercase with underscores (no spaces), since they become web addresses.
