# Registration Form (Demo)

> **Demo only.** This lives on the `demo/register-form` branch and is never merged to `master` or deployed.
> Signing up shows a pop-up with the badge data; nothing is sent or saved.

The `/register/` page has a sign-up form that shows people the badge they'll get while they type their name.
If a name is too long for the badge, the text shrinks to the template's minimum size, then turns red and asks for a
shorter version (or an email to codecamp@cvdevgroup.org for the long one). The preview follows the same rule the
badge printer (BadgeGenerator) uses, so the name you see is the name that prints.

## How the page works

```text
content/register/_index.md            calls {{< register >}}
layouts/shortcodes/register.html      reads the badge data, trims bleed, resizes images, writes the form
assets/js/register/
  join.js       joins name fields into one line (prefix + first name, last name + ", " + suffix)
  fit.js        shrinks text to fit its box; places it on the baseline
  state.js      works out EMPTY / FITS / TOO_LONG / OVERRIDE_FITS / OVERRIDE_TOO_LONG
  preview.js    draws the badge and card images with the live name on top
  csv.js        builds the BadgeGenerator CSV row shown after "Sign up"
  register.js   wires everything together
assets/css/register.css
```

`join.js` and `fit.js` are the JavaScript half of the rule in BadgeGenerator's
[`docs/pipeline/text-fit.md`](https://github.com/cvDevGroup/BadgeGenerator/blob/demo/live-name-fields/docs/pipeline/text-fit.md).
Change them only together with BadgeGenerator's `python/text_fit.py`.

## Where the badge data lives

```text
content/register/badges/              headless bundle (index.md: never rendered or listed)
  charset.json                        characters the badge font can draw (from BadgeGenerator)
  <year>/                             one folder per camp year; the page uses campYear from hugo.toml
    cards/<card template>/template.json   copy of the BadgeGenerator card template
    <category>/                       one folder per category, e.g. attendee, speaker
      category.json
      badge-front.png                 4"x6" badge rendered by BadgeGenerator
      card-front.png                  business card rendered with the role and without a name
```

`category.json`:

| Key | Meaning |
|---|---|
| `label` | Button text in the form, e.g. `Speaker` |
| `role` | Role printed on the card and written to the CSV `role` column |
| `order` | Button order (lowest first) |
| `cardTemplate` | Folder name under `<year>/cards/`, and the CSV `template` value |
| `badgeTemplate` | BadgeGenerator badge template the badge image came from (for the export recipe) |
| `cardSlot` | `x, y, width, height` of the card on the badge, copied from the badge template's card slot rectangle |

The form shows an input for each name field the card's live layers use (`prefix`, `firstName`, `lastName`,
`suffix`), so a card that has no suffix layer gets no suffix input.

The build fails with a message naming the file if an image is missing, a `category.json` is not valid JSON, or
`cardTemplate` points at a missing template. If `campYear` has no folder, the page says registration isn't open
yet and the build logs a warning.

The `badges` bundle sets `publishResources = false`, so only the trimmed, resized WebP images are published —
not the print-size PNGs.

## Adding a category

1. In BadgeGenerator, make sure a badge template exists for the category, and that the card template validates:
   `python python/validate_template.py templates/<card template>`.
2. Add a row pair for the category to [`registration/export.csv`](registration/export.csv) (a badge row and a card
   row, with `role` set and the name fields empty) and re-run the export below.
3. Create `content/register/badges/<year>/<category>/` with `category.json`, and copy in the two images.
4. Run `hugo server` and check the new button on `/register/`.

## Rendering the images (manual export)

The images are rendered by BadgeGenerator's normal compositor, with the name fields left empty so only the artwork
and role draw. With BadgeGenerator checked out next to this repo (`../BadgeGenerator`) and its Python environment
set up (see its README; the star map needs the HYG catalog in `../BadgeGenerator/data/`):

```bash
# from the cvccSite root
../BadgeGenerator/python/.venv/Scripts/python ../BadgeGenerator/python/compositor.py \
  --config docs/registration/export.json     # macOS/Linux: .venv/bin/python
```

[`registration/export.json`](registration/export.json) uses a fixed `random_seed`, so re-running with the same rows
in the same order gives the same skies. It expects a star map at `../BadgeGenerator/output/starmap-2027-demo.png`
(make one in BadgeGenerator's Star Map screen, or with `python/starmap_gen.py`, and save it under that name).

Then copy from `../BadgeGenerator/output/site-export/`:

| From | To |
|---|---|
| `<category>-badge.png` | `content/register/badges/<year>/<category>/badge-front.png` |
| `<category>-card_front.png` | `content/register/badges/<year>/<category>/card-front.png` |
| `../BadgeGenerator/templates/<card template>/template.json` | `content/register/badges/<year>/cards/<card template>/template.json` |
| `../BadgeGenerator/python/tests/fixtures/charset.json` | `content/register/badges/charset.json` |
| `../BadgeGenerator/python/tests/fixtures/fit-cases.json` | `content/register/fit-test/fit-cases.json` |

**Nothing checks that these copies are current.** If the card template or the fit rule changes in BadgeGenerator,
re-run the export and copy everything again.

## Checking the preview matches the printer

Run `hugo server -D` and open `/register/fit-test/`. It runs the browser's fit rule on every case in
`fit-cases.json` (generated by BadgeGenerator's Python code) and compares the text, font size, fit, width, x and
baseline (within 0.5px). The page title reads `PASS n/n` or `FAIL k/n`. The page is a draft, so it is never built for
the live site.

The badge font is bold Arial, loaded with `local("Arial Bold")`. On a device without it, the form says it can't check
the name and keeps Sign up disabled rather than guess with a different font.
