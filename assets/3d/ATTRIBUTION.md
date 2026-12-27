# 3D Asset Attribution & Licenses

## `z-anatomy.glb` & `z-anatomy-manifest.json`

- **Source:** [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) (`Startup.blend`, CC BY-SA 4.0), derived from **BodyParts3D**, © The Database Center for Life Science (DBCLS) ([https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)).
- **License:** Creative Commons Attribution-ShareAlike 4.0 International ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
- **Adaptations made:** Extracted 4 addressable layers (`skin`, `bones`, `muscles`, `safety`) via headless Blender 4.2.23 LTS, converted coordinate frame to Three.js Y-up metres (`+X` anatomical left, `+Y` up, `+Z` front), simplified and compressed with `MeshoptSimplifier`, `KHR_mesh_quantization`, and `EXT_meshopt_compression`, and assigned per-vertex `_PART` attributes mapped in `z-anatomy-manifest.json`.

## Runtime Vendor Helpers (`vendor/`)

- `meshopt_decoder.mjs` — `meshoptimizer` v1.2.0 (MIT License, see `vendor/meshoptimizer-LICENSE.md`).
- `three-mesh-bvh.module.js` — `three-mesh-bvh` v0.10.0 (MIT License, see `vendor/three-mesh-bvh-LICENSE.txt`).
