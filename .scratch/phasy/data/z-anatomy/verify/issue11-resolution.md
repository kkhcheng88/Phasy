## Resolution

Exported, optimized, manifested, and mobile-verified the lightweight **Z-Anatomy** 3D GLB asset from local `Startup.blend` using headless **Blender 4.2.23 LTS** + `MeshoptSimplifier` / `KHR_mesh_quantization` / `EXT_meshopt_compression`.

### Deliverables & Paths
- **3D GLB Asset:** `assets/3d/z-anatomy.glb` — **2.91 MB** (`3,048,932` bytes; well under the 5–8 MB phone budget; smaller than legacy BodyParts3D low-res `body-low.wasm` at 2.95 MB while carrying all 4 layers at higher core-region fidelity).
- **JSON Mesh-ID Manifest:** `assets/3d/z-anatomy-manifest.json` (`370.1 KB`) — complete catalog of all 5 core regions (**56 core muscle groups**, all verified L/R), **16 bony landmark groups**, **52 on-demand safety structures**, and full per-layer `_PART` index maps.
- **Offline Runtime Decoders & Attribution:**
  - `assets/3d/vendor/meshopt_decoder.mjs` (`29 KB`, MIT)
  - `assets/3d/vendor/three-mesh-bvh.module.js` (`296 KB`, MIT)
  - `assets/3d/ATTRIBUTION.md` (CC BY-SA 4.0 Z-Anatomy + DBCLS BodyParts3D attribution)
- **Reproducible Build & Verification Scripts:**
  - `.scratch/phasy/data/z-anatomy/za_extract.py` (Blender 4.2 headless 4-layer extractor, converts CURVE vessels/nerves to meshes)
  - `.scratch/phasy/data/z-anatomy/build/build_z_anatomy.mjs` (simplifier + Meshopt GLB packer + manifest builder)
  - `.scratch/phasy/data/z-anatomy/verify/index.html` & `verify.mjs` (Three.js + `three-mesh-bvh` mobile QA harness + 7 visual QA screenshots)

### 4 Addressable Layers & Coordinate Frame
- **Coordinates:** Three.js Y-up metres (`+X` anatomical Left, `-X` anatomical Right, `+Y` Up, `+Z` Front; body bounds `0.68 × 1.71 × 0.294 m`).
- **Node & Attribute Convention:** Every layer is a single merged mesh node (`skin`, `bones`, `muscles`, `safety`) carrying a `uint16` `_PART` vertex attribute and `node.userData.parts` array, enabling 3–6 total draw calls (including dual-pass solid-target + translucent-ghost deep-muscle focus with zero geometry duplication):
  - **`skin`**: `242` anatomical surface regions, `64,524` tris (border-locked simplification + cross-seam smooth normals → seamless translucent skin shell + tap-to-region picking).
  - **`bones`**: `257` orientation bones (skull/mandible, C1–L5, sacrum, ribs + costal cartilages, clavicle, scapula, pelvis, limbs), `99,173` tris.
  - **`muscles`**: `431` individual skeletal muscles (L/R), `420,238` tris (`0.35 mm` absolute error on all 5 core regions; `0.70 mm` on limbs).
  - **`safety`**: `52` on-demand arteries, veins, nerves, and organs (`38,224` tris at `0.15 mm` error), covering anterior/lateral neck (carotid arteries, internal/external jugular, subclavian vessels, vertebral arteries, grouped brachial plexus L/R, vagus & accessory nerves), TMJ (facial nerve VII, superficial temporal & facial arteries), shoulder (suprascapular & axillary neurovascular structures), lower back (kidneys L/R, abdominal aorta, IVC), and hips/glutes (sciatic nerve, superior/inferior gluteal vessels/nerves, femoral neurovascular bundle).

### Upstream Z-Anatomy Quirks Fixed & Legacy BodyParts3D Fallbacks
1. **Upstream Trapezius Name Swap (Fixed in Manifest):** Z-Anatomy `Startup.blend` swaps the names of `Ascending part of trapezius muscle` (`Y = 1.415–1.575 m`, upper occiput-to-shoulder fibers) and `Descending part of trapezius muscle` (`Y = 1.120–1.414 m`, lower T12-to-scapular-spine fibers). Our manifest maps `m-trap-upper` and `m-trap-lower` strictly by verified 3D geometry and confirmed visually (`07-upper-trapezius-check.png`).
2. **Missing `.l` Suffix on Iliocostalis Colli (Normalized):** `Iliocostalis colli muscle` (`X = +0.025..+0.075 m`) is the left side of `Iliocostalis colli muscle.r`; normalized cleanly to `side: "L"` (`mu-iliocostalis-colli-muscle-l`).
3. **Muscle Requiring Legacy BodyParts3D Fallback (`Semispinalis capitis` / 頭半棘肌):** Z-Anatomy lacks a dedicated `Semispinalis capitis` mesh (only `Spinalis capitis` covering upper cervical/occipital `Y = 1.449–1.573 m` plus `Semispinalis colli`). Documented in `manifest.bodyparts3dFallbacks` with legacy BodyParts3D 4.0 fallback IDs `FJ1538` (R) / `FJ1538M` (L).
4. **Minor Geometry Caveat (`Multifidus lumborum` / 腰多裂肌):** Present and visually usable in Z-Anatomy (`mu-multifidus-lumborum-muscle-l/r`), though its lower edge stops ~12 mm above the top of the sacrum (~24 mm short of the sacral posterior surface). Legacy warped BodyParts3D 3.0 fallback `FMA22878` (R) / `FMA22879` (L) documented if sacral-attachment precision is ever needed.

### Mobile Three.js + `three-mesh-bvh` Verification (`390×844 @2x`, Headless Edge)
- **GLB Load + Meshopt Decode:** `34 ms` (localhost)
- **One-time `MeshBVH` Build (all 4 layers, 622k tris):** `311 ms`
- **Raycasting (60 grid rays on full body):**
  - Default Three.js `Raycaster`: median **`31.6 ms`** (p95 `41.3 ms`, avg `33.46 ms`)
  - With `three-mesh-bvh` (`firstHitOnly: true`): median **`<0.1 ms`** (avg **`0.043 ms`**, p95 **`0.2 ms`**) — **>700× speedup**
- **Draw Calls:** `3` (full body: skin + bones + muscles) / `6` (deep-muscle solid+ghost focus + on-demand safety layer)
- **Visual QA Verified:** 7 mobile screenshots reviewed (full back, full front, deep QL + right kidney, deep piriformis + sciatic nerve, SCM/scalenes + carotid/jugular/brachial plexus, TMJ masseter/temporalis + facial nerve/artery, and upper trapezius fix check) — clean translucent skin silhouette, crisp bones, accurate deep-muscle reveal, zero Z-fighting or winding defects.
