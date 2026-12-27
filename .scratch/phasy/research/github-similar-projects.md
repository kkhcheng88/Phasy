# GitHub projects related to Phasy

Research snapshot: **2026-11-11, Asia/Shanghai** (the session crossed midnight; retrieval completed around 2026-11-10 16:00 UTC). Commit dates below are **UTC dates returned by GitHub**, not dates inferred from repository activity labels.

## Decision

Keep Phasy's existing `prototypes/session-flow` and `prototypes/3d-muscle-view`. In this bounded search, no inspected repository supplies Phasy's complete workflow: sided muscle Tenderness scores, Complaint and Provoking situation, Library-backed Checks, one Treatment plan including Manual techniques / Vacuum cupping / Stretches, and repeated Re-checks across Sessions. The useful reuse is in small patterns, data structure ideas and optional later camera tooling.

The strongest references for **MVP1** are:

1. **wger:** separate a reusable exercise definition from a dated Session and its observations; carry source and license metadata on each content asset.
2. **free-exercise-db:** small versionable JSON entries and schema validation for a fixed Library. Use it as a schema/search reference; independently author and check Phasy's treatment content, and do not import the uncertain exercise photographs.
3. **Z-Anatomy:** layer visibility and reversible selection interactions, translated into the existing Three.js prototype. Its Unity application is not a replacement architecture.

These are engineering recommendations inferred from the inspected code, not assessments of clinical efficacy. Stars, attractive screenshots, a physiotherapy name, and a permissive code license do not validate clinical content.

## Scope and method

Context read: `CONTEXT.md` and `.scratch/phasy/map.md`. The current instruction overrides the older map's LLM timing: **MVP1 makes no LLM calls; MVP2 may understand free descriptions, ask follow-up questions, and rank items already in the checked Library.**

Used the connected GitHub search and read tools for public repository discovery, READMEs, source files, LICENSE files, repository metadata, and default-branch commits. Supplemented those with the original BodyParts3D archive and Google model documentation. Queries included physiotherapy, rehabilitation exercise app, muscle pain tracker, pain tracker body map, 3D anatomy, Z-Anatomy, wger and free exercise db. Clinic administration projects were mostly irrelevant. PTCharlie was excluded because it generates educational case studies rather than supporting Phasy's actual Session workflow.

No repository was cloned, installed or executed. Code observations are a static sample, not a full security, correctness or clinical review. “Not found” refers to the inspected material, not a proof that a feature or permission cannot exist elsewhere. All eight repositories returned `archived: false`; the dates below show why that flag alone is not evidence of active maintenance.

## Shortlist

| Repository / category | Most useful part | MVP1 fit | MVP2 fit | Reuse position |
| --- | --- | --- | --- | --- |
| [ReMotion](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp) — similar home rehabilitation app | Guided exercise controls and short post-Session questionnaire | UI reference only | No verified Library-constrained LLM design | MIT code; inspect assets separately; advertised pose workflow differs from sampled code |
| [PAIN-MAP-TRACKER](https://github.com/Jooz-max/PAIN-MAP-TRACKER) — body-location diary | Left/right region selection and dated entries | Small interaction reference | Voice button is a placeholder | Public source with no license found; do not treat as reusable open source |
| [physio-pose](https://github.com/samkit-jain/physio-pose) — exercise recognition | Explicit prerequisites and exercise phase transitions | Not required | Optional future camera experiment, separate from LLM | No license found; conceptual reference only |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) — pose infrastructure | Browser PoseLandmarker API | Not required | Optional later camera work, not the LLM layer | Apache-2.0 code; track model and dependency notices |
| [BodyParts3D mirror](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) — anatomy data tooling | FMA identifiers, name tables, model conversion examples | Relevant to the existing anatomy pipeline | Same geometry layer | MIT software; separately licensed geometry; prefer official source for new data acquisition |
| [Z-Anatomy](https://github.com/LluisV/Z-Anatomy) — 3D anatomy viewer | Layer slider, selection and undo interactions | Good design reference | Same viewer layer | CC BY-SA 4.0 project declaration; model attribution and bundled dependency terms need separate handling |
| [wger](https://github.com/wger-project/wger) — workout and progress app | Session records and asset-level licensing | Strong data-model reference | Fixed IDs can remain retrieval targets; no matching LLM implementation verified | AGPL-3.0-or-later software; content licenses vary by entry |
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) — exercise dataset | JSON Schema, fixed IDs, muscles/instructions/image references | Strong Library-format reference | Fixed IDs can remain retrieval targets | Unlicense repository/data declaration; photograph rights explicitly unresolved by maintainer |

## 1. ReMotion: close product vocabulary, substantial implementation caveats

Repository: [Smritiii29/ReMotion_Personalised_PhysiotherapyApp](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp).

**What is actually useful.** The [README](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/blob/e0a70084d79ab4ae20c048895a8520d4072d2dff/README.md) presents home rehabilitation, exercise sessions, form feedback and progress tracking. The inspected [PostSessionFeedback component](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/blob/e0a70084d79ab4ae20c048895a8520d4072d2dff/src/components/PostSessionFeedback.tsx) implements a short one-question-at-a-time questionnaire for pain, difficulty, fatigue, confidence and overall impression. This is a useful reference for reducing phone-screen load.

**What the marketing does not establish.** The active section of [ExerciseSession.tsx](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/blob/e0a70084d79ab4ae20c048895a8520d4072d2dff/src/patient/ExerciseSession.tsx) advances from a timed `SIMULATION_SEQUENCE` and selects errors randomly. The questionnaire finishes with `console.log` and a callback, not a persistence implementation in that component. The README describes Flask and MediaPipe, whereas the inspected [backend/app.js](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/blob/e0a70084d79ab4ae20c048895a8520d4072d2dff/backend/app.js) is Express with Firebase authentication and routes. Thus the inspected screen is evidence of a UI prototype, not verified live movement assessment.

**Rights and maintenance.** [LICENSE](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/blob/e0a70084d79ab4ae20c048895a8520d4072d2dff/LICENSE) is MIT. The [source tree](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/tree/e0a70084d79ab4ae20c048895a8520d4072d2dff/src) contains GLB avatars; their individual provenance was not established in this review. Latest default-branch commit: [2026-01-30, README update](https://github.com/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/commit/e0a70084d79ab4ae20c048895a8520d4072d2dff). The [five-commit history](https://api.github.com/repos/Smritiii29/ReMotion_Personalised_PhysiotherapyApp/commits?per_page=5) is concentrated on 2026-01-29/30, with an initial code import followed by documentation/license changes; sustained maintenance was not demonstrated.

**Phasy fit.** MVP1: borrow questionnaire pacing and pause/end controls, preserving Phasy's own 0–10 scales and Re-check semantics. MVP2: no verified pattern here for an LLM restricted to Library IDs. No need to adopt Firebase, avatars or this app's architecture.

## 2. PAIN-MAP-TRACKER: minimal body-location diary

Repository: [Jooz-max/PAIN-MAP-TRACKER](https://github.com/Jooz-max/PAIN-MAP-TRACKER).

The [README](https://github.com/Jooz-max/PAIN-MAP-TRACKER/blob/d4637ead99c71215a0748cce4179f1c96a56db04/README.md) describes a mobile-friendly body pain tracker. [boy.html](https://github.com/Jooz-max/PAIN-MAP-TRACKER/blob/d4637ead99c71215a0748cce4179f1c96a56db04/boy.html) supplies separate left/right limb buttons, prompts for details, and stores `userId`, `bodyPart`, `details` and `createdAt` in Firestore. History is queried by person and descending time. The voice action explicitly says it is not implemented.

This is a useful reference for a simple location → note → dated history interaction. It does not supply anatomical muscle selection, separate Tenderness / Test movement scores, fixed Checks, or Phasy's treatment-and-Re-check loop. Its Firebase account design also differs from Phasy's one-phone local Members.

**Rights and maintenance.** No LICENSE file or explicit reuse grant was found in the [inspected snapshot](https://github.com/Jooz-max/PAIN-MAP-TRACKER/tree/d4637ead99c71215a0748cce4179f1c96a56db04); rights for the body PNGs were not established either. Classify this as public source, not verified open source. Latest default-branch commit: [2025-06-20, boy.html update](https://github.com/Jooz-max/PAIN-MAP-TRACKER/commit/d4637ead99c71215a0748cce4179f1c96a56db04).

**Phasy fit.** MVP1: an independently implemented history interaction only. MVP2: free descriptions could map to Phasy Body zones, but this repository provides no working voice/LLM mapping to borrow.

## 3. physio-pose: small explicit exercise state machines

Repository: [samkit-jain/physio-pose](https://github.com/samkit-jain/physio-pose).

The [README](https://github.com/samkit-jain/physio-pose/blob/e710dabe1f181050edc647049fd6aa2a2bd3d8df/README.md) lists three sided exercises. [physio.py](https://github.com/samkit-jain/physio-pose/blob/e710dabe1f181050edc647049fd6aa2a2bd3d8df/physio.py) uses Python, OpenCV, PyTorch and OpenPifPaf, records keypoints to CSV and dispatches exercise functions. [left_heel_slides.py](https://github.com/samkit-jain/physio-pose/blob/e710dabe1f181050edc647049fd6aa2a2bd3d8df/exercises/left_heel_slides.py) separates prerequisites (one person, visible leg, expected orientation) from phase transitions based on joint angle.

The useful idea is explicit “not ready / starting position / moving / returning / complete” state, rather than an opaque correctness score. The same file also illustrates why thresholds require independent checking: its prose describes one target angle while its condition uses another. These thresholds are not Phasy Library evidence.

**Rights and maintenance.** No license was found in the [small inspected source tree](https://github.com/samkit-jain/physio-pose/tree/e710dabe1f181050edc647049fd6aa2a2bd3d8df). Linked exercise videos have their own rights. Latest default-branch commit: [2019-11-23, processing before DTW](https://github.com/samkit-jain/physio-pose/commit/e710dabe1f181050edc647049fd6aa2a2bd3d8df); this is a historical prototype, not evidence of current support.

**Phasy fit.** Neither MVP1 nor the specified MVP2 requires camera assessment. Keep this as a conceptual reference for a later optional camera experiment; do not copy unlicensed source or retrofit its desktop stack.

## 4. MediaPipe: maintained pose tooling, not muscle localization

Repository: [google-ai-edge/mediapipe](https://github.com/google-ai-edge/mediapipe).

The [PoseLandmarker TypeScript implementation](https://github.com/google-ai-edge/mediapipe/blob/43ea914c166a7ddb7456f66a9b58c2f32bf8bf9b/mediapipe/tasks/web/vision/pose_landmarker/pose_landmarker.ts) exposes model loading, detection and confidence configuration. The [official task documentation](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) describes browser support and 33 skeletal pose landmarks. These are not individual muscles or Trigger points; they do not establish a Search circle within 2 cm on a back. That limitation is an inference from the output representation, not a measured accuracy claim.

**Rights and maintenance.** [Source license](https://github.com/google-ai-edge/mediapipe/blob/43ea914c166a7ddb7456f66a9b58c2f32bf8bf9b/LICENSE): Apache-2.0. The linked [BlazePose GHUM model card](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf) also states Apache-2.0; record the exact model artifact/version and applicable notices if adopted. It excludes metric-accurate depth applications and discusses environmental limitations. The current [README privacy notice](https://github.com/google-ai-edge/mediapipe/blob/43ea914c166a7ddb7456f66a9b58c2f32bf8bf9b/README.md) distinguishes on-device input processing from API metrics sent to Google. Latest default-branch commit: [2026-11-10, C++ dependency refactoring](https://github.com/google-ai-edge/mediapipe/commit/43ea914c166a7ddb7456f66a9b58c2f32bf8bf9b).

**Phasy fit.** Defer for both MVPs unless camera scope is separately reopened. Pose ML and an LLM for language understanding are different features.

## 5. BodyParts3D mirror: relevant anatomy tooling with split rights

Repository: [Kevin-Mattheus-Moerman/BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D).

The [README](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/blob/f0eeb6e843380cfe6b83797cf8c3e1af74de5e61/README.md) identifies the data as BodyParts3D **3.0 / 20110915**, converted from OBJ to binary STL, with FMA identifiers, English name tables and one male body. [functions.jl](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/blob/f0eeb6e843380cfe6b83797cf8c3e1af74de5e61/src/functions.jl) contains OBJ→STL conversion and preview generation; [parts_list_e.txt](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/blob/f0eeb6e843380cfe6b83797cf8c3e1af74de5e61/assets/BodyParts3D_data/parts_list_e.txt) is a useful identifier/name reference. This is not a phone anatomy app and does not supply Phasy's clinical Library.

**Rights must be separated.** The mirror's [software LICENSE](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/blob/f0eeb6e843380cfe6b83797cf8c3e1af74de5e61/LICENSE) is MIT. Its [LICENSE_content](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/blob/f0eeb6e843380cfe6b83797cf8c3e1af74de5e61/LICENSE_content) labels the models and derived content CC BY-SA 2.1 Japan. In contrast, the original database's [official archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), updated **2025-02-27**, now specifies **CC BY 4.0** and a required BodyParts3D credit. Do not describe the mirror's models as MIT or assume its processed derivatives automatically inherit the archive's newer terms. For new Phasy geometry, prefer acquiring the original official dataset under its stated terms and recording conversions, attribution and provenance; retain the mirror's separate terms for material actually taken from it.

Latest default-branch commit: [2024-10-16, postprocessed right leg model](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/commit/f0eeb6e843380cfe6b83797cf8c3e1af74de5e61).

**Phasy fit.** MVP1: cross-check FMA mappings and data provenance while keeping the existing BodyParts3D→GLB pipeline. MVP2 uses the same stable muscle IDs; no LLM or rendering rewrite follows from this repository.

## 6. Z-Anatomy: useful viewer behavior, different runtime

Repository: [LluisV/Z-Anatomy](https://github.com/LluisV/Z-Anatomy), default branch `PC-Version`.

The [README](https://github.com/LluisV/Z-Anatomy/blob/6c7f9016bd5899ac8edafd31b9900c151df42ed6/README.md) identifies a Unity PC application and links models. [LayersSlider.cs](https://github.com/LluisV/Z-Anatomy/blob/6c7f9016bd5899ac8edafd31b9900c151df42ed6/Z-Anatomy%20PC/Assets/Scripts/LayersSlider.cs) compares visible objects before and after a drag and records show/hide commands. This is directly relevant to reversible peeling and layer visibility in Phasy, although the code targets Unity/C# rather than Three.js.

**Rights and maintenance.** The [LICENSE](https://github.com/LluisV/Z-Anatomy/blob/6c7f9016bd5899ac8edafd31b9900c151df42ed6/LICENSE) declares CC BY-SA 4.0 and explicitly points to additional model attribution documentation. That linked Google document could not be retrieved in this session, so model-specific attribution was not fully verified. The [Assets directory](https://github.com/LluisV/Z-Anatomy/tree/6c7f9016bd5899ac8edafd31b9900c151df42ed6/Z-Anatomy%20PC/Assets) also includes imported packages and plugins; the project-level declaration is not clearance for every bundled third-party item. Latest default-branch commit: [2024-12-25, layer/lexicon null-reference fixes](https://github.com/LluisV/Z-Anatomy/commit/6c7f9016bd5899ac8edafd31b9900c151df42ed6).

**Phasy fit.** MVP1: independently implement useful interaction patterns in the existing viewer. MVP2: no special role. Phasy's map already records that missing muscles were sourced from BodyParts3D 3.0; this search gives no reason to reopen the decision to skip Z-Anatomy assets.

## 7. wger: strongest reference for records and asset-level provenance

Repository: [wger-project/wger](https://github.com/wger-project/wger).

The [README](https://github.com/wger-project/wger/blob/c6ee8a740137c498ee7221e6cd3d8ad84b4a9304/README.md) describes routines, measurements, progress, an exercise wiki, APIs and multiple users. [WorkoutSession](https://github.com/wger-project/wger/blob/c6ee8a740137c498ee7221e6cd3d8ad84b4a9304/wger/manager/models/session.py) records start/end time, routine/day, notes and subjective impression, including owner-timezone handling. [ExerciseImage](https://github.com/wger-project/wger/blob/c6ee8a740137c498ee7221e6cd3d8ad84b4a9304/wger/exercises/models/image.py) inherits a license model and carries UUID/history and image metadata. These are useful patterns for keeping definition, execution and content provenance separate.

It is a fitness application with a server and accounts. Its exercise/repetition/weight concepts do not directly implement familiar pain, sided Tenderness scores, Manual techniques, Vacuum cupping, or the same Test movement across Complaint Follow-ups. Adopting the whole Django application would add infrastructure while leaving Phasy's core domain to build.

**Rights and maintenance.** [Source headers](https://github.com/wger-project/wger/blob/c6ee8a740137c498ee7221e6cd3d8ad84b4a9304/wger/manager/models/session.py) and [README licensing](https://github.com/wger-project/wger/blob/c6ee8a740137c498ee7221e6cd3d8ad84b4a9304/README.md#license) specify **AGPL-3.0-or-later** code; exercise/ingredient data uses Creative Commons licenses specified per entry; documentation is CC BY-SA 4.0. Data/media must be checked individually. Do not silently copy AGPL code into a differently licensed app.

Latest default-branch commit: [2026-11-08, Ukrainian translation](https://github.com/wger-project/wger/commit/c6ee8a740137c498ee7221e6cd3d8ad84b4a9304). Maintenance is also supported by an actual [same-day 1RM consolidation change](https://github.com/wger-project/wger/commit/00f8d3e4e10b2e31277f49bb14ea4b4742c58ee4), not only translation churn.

**Phasy fit.** MVP1: model and provenance inspiration, independently implemented locally. MVP2: maintain stable checked Library IDs as the retrieval surface; no matching constrained LLM workflow was verified.

## 8. free-exercise-db: good schema reference, unsuitable photograph source

Repository: [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db).

The [README](https://github.com/yuhonas/free-exercise-db/blob/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/README.md) describes 800+ exercise entries and a searchable Vue frontend. The [JSON Schema](https://github.com/yuhonas/free-exercise-db/blob/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/schema.json) and [Upper Back Stretch entry](https://github.com/yuhonas/free-exercise-db/blob/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/exercises/Upper_Back_Stretch.json) show fixed IDs, muscles, equipment, instructions, category and image references. Entries can be stored locally without runtime inference. The example's “middle back” label is much broader than Phasy's sided individual muscles, and it lacks source evidence, Right amount, Checks, referral zones and treatment-specific fields.

**Text/schema versus images.** [LICENSE.md](https://github.com/yuhonas/free-exercise-db/blob/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/LICENSE.md) is the Unlicense and the repository presents its JSON dataset as public domain. This is evidence of the publisher's declaration for the supplied data/software, not clinical verification or independent provenance validation for every imported description. Crucially, the maintainer's [2023 answer on image licensing](https://github.com/yuhonas/free-exercise-db/issues/2#issuecomment-1609681281) says they do not know the images' source or whether they are royalty free; the [2024 answer](https://github.com/yuhonas/free-exercise-db/issues/12#issuecomment-2053904144) again points to that caveat. **Do not import the photographs on the strength of the repository Unlicense.** The README's separately credited favicon is another distinct asset, not exercise content.

Latest default-branch commit: [2026-09-27, README badge](https://github.com/yuhonas/free-exercise-db/commit/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5). More substantive recent evidence includes [2026-08-30 missing-image handling](https://github.com/yuhonas/free-exercise-db/commit/a859101d633a01c4a1a920d6a8ce41dabba0705f) and [2026-08-29 added exercise entries](https://github.com/yuhonas/free-exercise-db/commit/79ca7b47d77cd5a6dd7a50440e9f0bf24da6a142).

**Phasy fit.** MVP1: copy the idea of small validated entries with stable IDs, adding Phasy-specific fields and checked original content. MVP2: the same Library remains the closed set of selectable items; language interpretation does not turn this fitness dataset into an evidence base.

## Concrete next steps for Phasy

1. **Finish MVP1 on the current prototypes.** Add a persistent Session record linking Member, Complaint, unchanged Test movement, muscle ID + side, Check version/Pressure level, before/after Tenderness and movement scores, treatments performed and timestamps. Keep an unfinished Session resumable. wger offers useful record boundaries; Phasy's field meanings remain its own.
2. **Build a tiny, fully checked Library slice.** A small body-area slice should cover the complete Check → Treatment plan → Re-check loop before expanding to all focus muscles. Give each entry a stable ID, source locator, content version, review status and per-asset rights/credit. Schema validation is useful; importing a large fitness catalogue does not finish content verification.
3. **Improve the existing viewer's navigation.** Retain model ID + side as the link to records; make layer changes reversible and preserve the selected muscle while changing visibility. Keep geometry provenance distinct from Library content provenance.
4. **Keep MVP2's LLM behind the fixed Library boundary.** Free description → confirmed Body zones/Provoking situation → ranked existing item IDs. Validate returned IDs and ask for clarification when needed; do not let the model invent Trigger points or treatment instructions. This recommendation follows Phasy's scope, not a verified implementation in the shortlist.
5. **Defer camera recognition.** ReMotion's sampled pose UI is simulated, physio-pose is old and unlicensed, and MediaPipe landmarks do not answer the 2 cm back-marker question. None removes the need for a separate camera accuracy experiment.

The search supports targeted borrowing and continued local implementation. It does not justify replacing Phasy with an existing app, importing unverified treatment content, or treating a repository's popularity as clinical evidence.

