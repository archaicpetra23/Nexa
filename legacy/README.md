# Legacy Archive

This directory preserves the previous Go/Vue implementation for reference only.
The active stack is the unified Next.js 14 application at the repository root.

## Contents

- `backend/` - legacy Go API, removed from the active build.
- `frontend-vue-full/` - legacy full Vue 3 frontend (the version that lived in
  `frontend/` before the latest Figma export).
- `_referensi_lama/` - old Vue reference screens.
- `docs/` - legacy documentation files replaced by the Next.js documents.
- `deployment/` - legacy deployment and multi-agent documents.
- `docker-compose.yml` - legacy Go + Vue compose file.

## Rules

- Do not import, execute, or deploy anything from this directory.
- Do not copy secrets from this directory. Any credential found here is
  considered compromised and must be rotated.
- The latest Figma export remains in `frontend/` and is the visual reference
  for the React port. The full legacy Vue implementation here is the reference
  for screens or flows that the latest export does not include.

## Git Tag

The pre-migration state is also preserved by the annotated tag `legacy-go-vue`.
