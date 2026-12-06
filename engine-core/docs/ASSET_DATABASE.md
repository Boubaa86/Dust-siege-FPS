# Asset database v1

The asset database is metadata, not a file importer or renderer. It tracks project-owned asset identity and dependencies independently of file names.

Each record contains:
- Stable project ID.
- Relative project path.
- Declared asset type.
- Optional content hash for change detection/cache keys.
- Dependency IDs.
- Import settings as a JSON object.

The database rejects duplicate IDs, duplicate paths, missing dependencies and dependency cycles. Upserts validate a staged copy and commit atomically. Removing an asset referenced by another record is refused.

Format: `warworld-engine-assets`, version 1. See `formats/assets-v1.schema.json`.

Not yet included: filesystem scanning, actual model/texture/audio decoding, content-addressed cache storage, GPU upload or hot reload.
