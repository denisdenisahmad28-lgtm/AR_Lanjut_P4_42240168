# AR_Lanjut_P4_42240168 — PlayCanvas WebAR (P1–P4)

- **Nama:** Ahmad Denis Fayumi | **NIM:** 42240168 | **Kelas:** RPL KIP 5A 2024
- **Mata Kuliah:** Augmented Reality Advanced (RKK-0601) — STMIK IKMI Cirebon
- **Collaborator:** oci-cmd

| File | Pasang pada Entity | Fungsi |
|---|---|---|
| `scripts/p1_arPlacement.js` | Camera | WebXR Hit-Test + fallback kamera WebRTC |
| `scripts/p2_pipelineMonitor.js` | Camera | HUD FPS, mode, posisi 6-DoF, Nama/NIM |
| `scripts/p3_occlusionLight.js` | OcclusionCylinder | Depth mask + light estimation |
| `scripts/p4_cloudSync.js` | VirtualCube | Sinkron cloud JSON, latensi, offline fallback, alarm Web Audio, tombol PUT |
| `cloud_status.json` | — | Data endpoint (GitHub Raw / Firebase RTDB) |

Endpoint contoh (GitHub Raw): `https://raw.githubusercontent.com/denisdenisahmad28-lgtm/AR_Lanjut_P4_42240168/main/cloud_status.json`
(repo harus Public agar Raw bisa dibaca; tombol PUT hanya berfungsi di Firebase RTDB mode Test.)
