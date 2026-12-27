# Phasy

A personal self-care physiotherapy app for a Helper to examine and treat a Receiver's muscles on a 3D body. It follows physiotherapy trigger point and vacuum cupping principles (never Traditional Chinese Medicine) and runs statelessly and offline from a verified Library.

## Language

### People

**Helper** (幫手):
The person examining and treating the Receiver. Phasy v2 always assumes a Helper is guiding hands-on care.
_Avoid_: therapist, practitioner, physio

**Receiver** (受助者):
The person whose pain is being examined and treated right now.
_Avoid_: patient, client, user, member

### Assessment

**Pain area** (痛處):
The spot on the 3D body where the Receiver feels pain or discomfort, matched to one or more Body zones.
_Avoid_: symptom, problem, diagnosis

**Candidate muscle** (懷疑肌肉):
A muscle ranked from the Library as a likely source of the Pain area — either a nearby local muscle or a distant referral-source muscle.
_Avoid_: suspected diagnosis

**Confirmed muscle** (確認目標):
A Candidate muscle whose Trigger point reproduces Familiar pain during Examination, ready for Massage or Cupping (immediately or inside the current treatment list).
_Avoid_: diagnosed muscle

**Familiar pain** (平時那種痛):
The Receiver's recognition that pressing a Trigger point reproduces the same pain they feel. It confirms a Candidate muscle as a Confirmed muscle.

**Examination** (按壓檢查):
A quick, visually animated hands-on press on a Candidate muscle's Trigger point Search circle to test whether it reproduces Familiar pain.
_Avoid_: clinical test, diagnosis, palpation form

### Muscles & 3D Visuals

**Library** (知識庫):
The fixed, offline, verified set of physiotherapy facts (grounded in Travell and Trail Guide) the app relies on: Body zones, muscles, Trigger point positions, Referral zones, Examination animations, Massage animations, Cupping placements, and optional Stretches.
_Avoid_: database, content, AI-generated positions

**Trigger point** (激痛點):
A tender, taut spot in a muscle; pressing it can reproduce pain locally or in a distant Referral zone.
_Avoid_: knot, acupoint

**Referral zone** (牽涉痛範圍):
The body surface area where a Trigger point's pain is felt, often far from the Trigger point itself. Stored as a set of Body zones so tapping a Pain area surfaces both local and distant culprits.
_Avoid_: pain map

**Body zone** (身體分區):
A named small surface area on one side of the 3D body used to match a tapped Pain area to each muscle's Referral zone.
_Avoid_: grid square

**Search circle** (搜尋圈):
The visual circle (about one to two finger widths across) rendered on the 3D body showing where to find and press a Trigger point, paired with bony-landmark cues and an animation.
_Avoid_: exact point

**Cupping zone** (拔罐位置圈):
The visual ring or gliding path rendered on the 3D body showing where to place static cups or slide cups safely on a muscle.
_Avoid_: meridian point

**Bony landmark** (骨性標記):
A palpable bony bump or ridge on the Receiver's body (such as C7, the spine of the scapula, or the iliac crest) used as a tactile starting point to guide the Helper toward a Search circle or Cupping zone.
_Avoid_: anatomical landmark jargon

**Avoid zone** (敏感避開區):
A body area that must not receive deep pressure or vacuum cups (such as the anterior neck vessels, spinous processes, scapular spine, kidney area, or superficial sciatic nerve path), highlighted on demand when relevant.
_Avoid_: contraindication table

### Treatments

**Massage** (按摩):
Hands-on press-hold or gliding strokes applied by the Helper to a Confirmed muscle's Trigger point or fibers, guided by on-3D animations and brief sensation cues.
_Avoid_: manual therapy, 手法

**Cupping** (拔罐):
Vacuum cupping using pump or silicone cups that lift soft tissue by suction — either static cups (定罐) or sliding cups (走罐). Strictly physiotherapy soft-tissue work, never TCM fire cupping.
_Avoid_: fire cupping, TCM cupping, meridian, acupoint

**Stretch** (伸展):
An optional brief held position offered after Massage or Cupping to help the muscle relax.
_Avoid_: sketch

**Right amount** (合適程度):
Brief safety and sensation guidance shown alongside animations: comfortable ache versus warning signals (numbness, sharp pain) and rough timing.
_Avoid_: clinical dose, pressure level
