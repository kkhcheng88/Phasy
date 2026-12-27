# Prototype: teaching a treatment without video

Type: prototype
Label: wayfinder:prototype
Status: open
Blocked by: 01, 07, 09

## Question

How does the app teach a Stretch, a Manual technique and a Vacuum cupping step without video, so a Helper can follow it on the spot? Try one of each on the 3D view (e.g. highlighted muscle, direction arrows, pressure and hold time, a step timer) and let the owner and his wife react.

From [How a Session runs](06-how-a-session-runs.md): treatment is one Treatment plan per Session, one round per method (cupping → Manual techniques → Stretches). Cupping shows all cup placements at once on the 3D body and runs one 5–10 min timer.

## Progress — 2026-11-11

- Built on the existing Session route: `?demo=teaching&variant=A` is a read-only,
  key-free preview; a real Treatment plan offers “試用 3D 步驟教學”.
- Three structurally different layouts: A one-step cards, B model/text comparison,
  C checklist. The floating switcher preserves clock state and does not reload the model.
- Real Library instructions, source references and Right amount; all cupping items
  together with one shared clock, and separate clocks for other items. Timers use
  the Library's lower-bound duration, never a guessed time. Pause/resume/reset work.
- Embedded BodyParts3D highlights whole muscles by the Library's mesh IDs. Can show
  surrounding muscles; deep targets are initially isolated. No made-up Tenderness
  scores in teaching mode. The original standalone viewer remains a labeled demo.
- Three.js 0.186.0 is now served locally with its MIT notice, removing the CDN
  dependency. The existing model files and visible BodyParts3D credit are preserved.
- Browser QA: 390 px mobile and 1280 px desktop; all three layouts, Check list,
  model target changes without reload, clocks, no-Helper restriction and the
  standalone viewer. No external requests or page errors in the teaching preview.

**Still open:** the Library does not contain checked 3D Trigger point/cup coordinates.
No approximate Search circles, cup centres or direction arrows have been fabricated;
the Helper follows the existing landmark/placement text. Verified positions, actual
phone testing and the owner/wife verdict are still needed. Do not mark this ticket
resolved or promote a layout merely because desktop checks pass.
