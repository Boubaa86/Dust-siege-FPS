# Built-in component registry — draft 0.1

The native registry defines stable component names, editor categories, descriptions and default property values.

| Category | Components |
|---|---|
| Core | Transform |
| Rendering | MeshRenderer, Camera |
| Lighting | DirectionalLight, PointLight |
| Audio | AudioSource |
| Physics | RigidBody, Collider, CharacterController |
| Animation | AnimationPlayer |

This is a metadata registry only. It does not imply that rendering, audio, physics or animation execution has been implemented. Runtime systems will consume these descriptors in later milestones. Project files may also contain custom component types.
