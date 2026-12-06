# Filesystem asset scanner

`AssetScanner` recursively indexes regular files under a project root and produces an `AssetDatabase`. It skips common generated directories such as `.git`, `build`, `Build`, `Library`, `Temp` and `.vs`.

IDs are deterministic from the normalized relative path. Supported extension groups are identified as Mesh, Texture, Audio, Material, Prefab, Project, Shader or generic File. Existing import settings are retained for assets whose paths remain unchanged.

A 64-bit FNV-1a fingerprint is computed from file bytes. It is intended only for local change detection/cache invalidation; it is not cryptographic and must not be used for security or tamper verification.

The scanner does not decode or convert assets. Actual importers, metadata extraction, GPU upload and hot reload remain future work.
