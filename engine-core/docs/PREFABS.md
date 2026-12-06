# Prefab system

Prefab files use the `.wprefab` extension and JSON format `warworld-engine-prefab`, version 1.

A prefab contains a named graph of local nodes. Each node has a local ID, name, optional parent ID, local transform and typed component data. Local IDs only need to be unique inside the prefab.

## Instantiation

`Prefab::instantiate(scene, instance_id, instance_name)` copies the complete hierarchy into a destination scene. Resulting IDs use the deterministic form `<instance-id>::<local-id>`. This makes repeated instances independent and prevents accidental collisions. The root can receive a custom display name. The method returns a local-ID-to-scene-ID map.

The current implementation copies component data as JSON metadata. It does not yet execute component systems, render meshes, simulate physics or provide live prefab inheritance/overrides.

## Example

```json
{
  "format": "warworld-engine-prefab",
  "version": 1,
  "name": "Crate",
  "nodes": [
    {
      "id": "root",
      "name": "Crate",
      "parent": null,
      "transform": {
        "position": [0, 0, 0],
        "rotation": [0, 0, 0],
        "scale": [1, 1, 1]
      },
      "components": [
        { "type": "MeshRenderer", "properties": { "mesh": "crate.mesh" } }
      ]
    }
  ]
}
```

See `formats/prefab-v1.schema.json` for the JSON Schema.
