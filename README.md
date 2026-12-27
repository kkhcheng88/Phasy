# Phasy

A private self-care physiotherapy app built around an **interactive whole-body
3D muscle map**. Domain terms are defined in [CONTEXT.md](CONTEXT.md).

## Run

```powershell
node prototypes/session-flow/server.mjs
```

Open **http://localhost:8770/**, or the printed LAN address on a phone connected
to the same Wi-Fi. `prototypes/session-flow/start.cmd` also starts the server.
Node.js is the only runtime dependency; browser modules and models are included.

## MVP1: the body is the starting point

- Rotate, zoom, peel layers and select any of the model's **425 muscle parts**.
  Region shortcuts move the camera and filter the optional muscle search; they
  do not limit which body areas can be selected.
- Low back includes iliocostalis, longissimus, quadratus lumborum and multifidus
  in the model. The TMJ shortcut includes separate left/right joint observations,
  plus masseter and temporalis on both sides.
- Select a muscle directly to see available landmark, Trigger point and Check
  information. Record what movement provokes the Complaint in your own words.
- A Check records Tenderness, Familiar pain, Pain shape, actual referred
  locations, pressure/method and other observations. No eight-screen questionnaire
  is required to reach the press assessment.
- Clicking the model records a user-selected position. Stored observations leave
  markers and update the muscle's score colour. Re-check reuses the same point
  and retains the before/after scores. Familiar pain is recorded separately from
  tenderness; neither automatically establishes a diagnosis.
- Keep separate Member records in IndexedDB and export a JSON backup. Backup
  schema version 2 includes `mapChecks` plus any legacy Session records.
- This entry point does not import or invoke the LLM module. A saved key cannot
  activate it. The map and all of its assets are served locally.

**Content coverage is distinct from anatomy coverage.** The original Library has
20 neck/shoulder Trigger point descriptions. `assessment-library.json` adds sourced
masseter, temporalis and lower-back assessment areas. It distinguishes Trigger
point searches from general palpation areas and avoids importing invasive
procedures or applying shoulder-pressure settings to the face. Other muscles
remain selectable and recordable, with gaps shown honestly.

**Markers are the Member's observations.** The Library still lacks verified 3D
coordinates for a book-based Trigger point atlas. The app does not disguise a
muscle centroid as a book point. Check instructions remain linked to landmarks
and sources; user-found points are explicitly stored with their provenance.

## MVP2 and retained experiments

MVP2 will add LLM reasoning **to the body-centred workflow**: interpretation of
free descriptions, context-aware follow-up, selection among allowed Checks and
treatments, and explanations. The Library remains authoritative for positions
and methods.

The old Session questionnaire is retained as a development prototype at
`/index.html` (fixed rules) or `/index.html?mvp=2` (explicit LLM opt-in). It is no
longer the MVP home page. The treatment-teaching variants remain available at
`/?demo=teaching&variant=A`. No real provider was called during these changes.

See [the MVP plan](docs/mvp-plan.md) and
[related GitHub projects](.scratch/phasy/research/github-similar-projects.md).

## Checks

```powershell
node prototypes/session-flow/check-library.mjs
node prototypes/session-flow/test/map.mjs
node prototypes/session-flow/test/run.mjs --real
```

The map test requires the app server to be running. `PHASY_TEST_ORIGIN` overrides
its default `http://localhost:8770`. Tests use the existing `puppeteer-core` under
`.scratch/phasy/data/bodyparts3d/build/node_modules` and Chrome; `PHASY_BROWSER`
can override the executable. The legacy suite runs its own mock server. In a
constrained test environment, `PHASY_BROWSER_ARGS` accepts additional flags as a
JSON array. Browser QA includes real model clicks, low-back press and Re-check,
TMJ, persisted scores and no external requests.

Still to implement: a clinically checked 3D Trigger point atlas, complete
assessment/treatment coverage for all muscles, Complaint-linked Follow-up
Sessions, backup restore, progress charts and production/offline hosting. Actual
phone trials with the owner and wife remain necessary.
