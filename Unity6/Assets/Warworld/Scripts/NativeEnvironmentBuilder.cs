using System.Collections.Generic;
using UnityEngine;

/// <summary>Procedural military environment art for the WARWORLD Unity 6 native prototype.</summary>
public static class NativeEnvironmentBuilder
{
    private static readonly Color[] GrassColors =
    {
        new Color(.16f, .22f, .12f),
        new Color(.22f, .27f, .14f),
        new Color(.29f, .31f, .17f)
    };

    public static void Build(GameObject ground, Light sun)
    {
        if (ground == null) return;

        ground.GetComponent<Renderer>().material = CreateGroundMaterial();
        if (sun != null)
        {
            sun.intensity = 1.12f;
            sun.color = new Color(1f, .94f, .83f);
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = .78f;
            sun.shadowResolution = Application.isMobilePlatform
                ? UnityEngine.Rendering.LightShadowResolution.Medium
                : UnityEngine.Rendering.LightShadowResolution.High;
        }

        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(.48f, .57f, .68f);
        RenderSettings.ambientEquatorColor = new Color(.30f, .34f, .29f);
        RenderSettings.ambientGroundColor = new Color(.12f, .15f, .10f);
        RenderSettings.ambientIntensity = 1.05f;
        RenderSettings.fog = true;
        RenderSettings.fogColor = new Color(.56f, .62f, .63f);
        RenderSettings.fogMode = FogMode.Linear;
        RenderSettings.fogStartDistance = 62f;
        RenderSettings.fogEndDistance = 155f;
        CreateProceduralSkybox();

        CreateGrass();
        CreateRocks();
        CreateFieldBarriers();
        CreateTrees();
        CreateBuildings();
        CreateMilitaryVehicle();
    }

    private static Shader LitShader()
    {
        return Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
    }

    private static Material CreateSurfaceMaterial(Color tint, int seed, float smoothness, float metallic, Vector2 tiling)
    {
        Material material = new Material(LitShader());
        material.color = Color.white;
        material.mainTexture = CreateSurfaceTexture(tint, seed);
        material.mainTextureScale = tiling;
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", smoothness);
        if (material.HasProperty("_Metallic")) material.SetFloat("_Metallic", metallic);
        if (material.HasProperty("_Cull")) material.SetFloat("_Cull", 0f);
        return material;
    }

    private static Texture2D CreateSurfaceTexture(Color tint, int seed)
    {
        int size = Application.isMobilePlatform ? 256 : 512;
        Texture2D texture = new Texture2D(size, size, TextureFormat.RGBA32, true);
        texture.name = "WARWORLD_Procedural_Surface_" + seed;
        texture.wrapMode = TextureWrapMode.Repeat;
        texture.filterMode = FilterMode.Trilinear;
        texture.anisoLevel = Application.isMobilePlatform ? 2 : 8;
        var random = new System.Random(seed);
        var pixels = new Color[size * size];

        for (int y = 0; y < size; y++)
        for (int x = 0; x < size; x++)
        {
            float broad = Mathf.PerlinNoise((x + seed) * .012f, (y - seed) * .012f);
            float medium = Mathf.PerlinNoise((x + seed * 3) * .055f, (y + seed) * .055f);
            float fine = (float)random.NextDouble() * .11f;
            float shade = Mathf.Clamp(.66f + (broad - .5f) * .38f + (medium - .5f) * .20f + fine, .38f, 1.18f);
            pixels[y * size + x] = new Color(
                Mathf.Clamp01(tint.r * shade),
                Mathf.Clamp01(tint.g * shade),
                Mathf.Clamp01(tint.b * shade),
                1f);
        }

        texture.SetPixels(pixels);
        texture.Apply(true, true);
        return texture;
    }

    private static Texture2D CreateSoilTexture()
    {
        return CreateSurfaceTexture(new Color(.29f, .36f, .19f), 4817);
    }

    private static Material CreateGroundMaterial()
    {
        Material material = new Material(LitShader());
        material.color = Color.white;
        material.mainTexture = CreateSoilTexture();
        material.mainTextureScale = new Vector2(9f, 9f);
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", .02f);
        material.name = "WARWORLD_Realistic_Field_Ground";
        return material;
    }

    private static void CreateProceduralSkybox()
    {
        Shader shader = Shader.Find("Skybox/Procedural");
        if (shader == null) return;
        Material sky = new Material(shader);
        sky.name = "WARWORLD_Atmospheric_Sky";
        if (sky.HasProperty("_SunSize")) sky.SetFloat("_SunSize", .035f);
        if (sky.HasProperty("_AtmosphereThickness")) sky.SetFloat("_AtmosphereThickness", 1.15f);
        if (sky.HasProperty("_Exposure")) sky.SetFloat("_Exposure", 1.15f);
        if (sky.HasProperty("_SkyTint")) sky.SetColor("_SkyTint", new Color(.58f, .68f, .78f));
        if (sky.HasProperty("_GroundColor")) sky.SetColor("_GroundColor", new Color(.30f, .34f, .30f));
        RenderSettings.skybox = sky;
        if (!Application.isMobilePlatform) DynamicGI.UpdateEnvironment();
    }

    private static void CreateGrass()
    {
        int tuftCount = Application.isMobilePlatform ? 2400 : 6200;
        var vertices = new List<Vector3>[3];
        var triangles = new List<int>[3];
        for (int i = 0; i < 3; i++)
        {
            vertices[i] = new List<Vector3>(tuftCount * 9);
            triangles[i] = new List<int>(tuftCount * 9);
        }

        var random = new System.Random(9251);
        for (int i = 0; i < tuftCount; i++)
        {
            float x = Range(random, -55f, 55f);
            float z = Range(random, -55f, 55f);
            if (Mathf.Abs(x) < 5.2f && z > -3f && z < 40f) continue;

            int type = random.Next(0, 3);
            var list = vertices[type];
            for (int blade = 0; blade < 3; blade++)
            {
                float height = Range(random, .18f, .48f);
                float width = height * Range(random, .12f, .22f);
                float angle = Range(random, 0f, Mathf.PI * 2f) + blade * Mathf.PI / 3f;
                Vector3 side = new Vector3(Mathf.Cos(angle), 0f, Mathf.Sin(angle)) * width;
                Vector3 lean = new Vector3(Range(random, -.11f, .11f), 0f, Range(random, -.11f, .11f));
                int start = list.Count;
                list.Add(new Vector3(x, .018f, z) - side);
                list.Add(new Vector3(x, .018f, z) + side);
                list.Add(new Vector3(x, height, z) + lean);
                triangles[type].Add(start);
                triangles[type].Add(start + 2);
                triangles[type].Add(start + 1);
            }
        }

        for (int i = 0; i < 3; i++)
        {
            if (vertices[i].Count == 0) continue;
            var mesh = new Mesh { name = "WARWORLD_Grass_Tuft_Batch_" + i };
            mesh.indexFormat = vertices[i].Count > 65000
                ? UnityEngine.Rendering.IndexFormat.UInt32
                : UnityEngine.Rendering.IndexFormat.UInt16;
            mesh.SetVertices(vertices[i]);
            mesh.SetTriangles(triangles[i], 0);
            mesh.RecalculateNormals();
            var grass = new GameObject("Native_Grass_Tufts_" + i);
            grass.transform.position = Vector3.zero;
            grass.AddComponent<MeshFilter>().sharedMesh = mesh;
            grass.AddComponent<MeshRenderer>().sharedMaterial = CreateGrassMaterial(GrassColors[i], 9400 + i);
        }
    }

    private static Material CreateGrassMaterial(Color color, int seed)
    {
        Material material = CreateSurfaceMaterial(color, seed, 0f, 0f, new Vector2(1f, 1f));
        material.name = "WARWORLD_Grass_Albedo_" + seed;
        return material;
    }

    private static void CreateRocks()
    {
        var random = new System.Random(1773);
        Material rockMaterial = CreateSurfaceMaterial(new Color(.36f, .36f, .33f), 1773, .03f, 0f, new Vector2(1.5f, 1.5f));
        for (int i = 0; i < 22; i++)
        {
            float angle = (float)i / 22f * Mathf.PI * 2f;
            float radius = Range(random, 24f, 54f);
            var rock = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            rock.name = "Native_Field_Rock_" + (i + 1);
            rock.transform.position = new Vector3(Mathf.Cos(angle) * radius, .25f, Mathf.Sin(angle) * radius);
            rock.transform.localScale = new Vector3(Range(random, .5f, 1.5f), Range(random, .3f, .85f), Range(random, .55f, 1.3f));
            rock.transform.rotation = Quaternion.Euler(Range(random, -12f, 12f), Range(random, 0f, 360f), Range(random, -10f, 10f));
            rock.GetComponent<Renderer>().sharedMaterial = rockMaterial;
        }
    }

    private static void CreateFieldBarriers()
    {
        Material barrierMaterial = CreateSurfaceMaterial(new Color(.43f, .44f, .40f), 3301, .08f, 0f, new Vector2(1.2f, 1.2f));
        for (int i = 0; i < 6; i++)
        {
            float z = 7f + i * 5.2f;
            CreateBarrier(new Vector3(-7.2f, .58f, z), new Vector3(1.3f, 1.15f, 2.8f), i, barrierMaterial);
            CreateBarrier(new Vector3(7.2f, .58f, z + 1.5f), new Vector3(1.3f, 1.15f, 2.8f), i + 6, barrierMaterial);
        }
    }

    private static void CreateBarrier(Vector3 position, Vector3 scale, int index, Material material)
    {
        var barrier = GameObject.CreatePrimitive(PrimitiveType.Cube);
        barrier.name = "Native_Concrete_Barrier_" + index;
        barrier.transform.position = position;
        barrier.transform.localScale = scale;
        barrier.GetComponent<Renderer>().sharedMaterial = material;
    }

    private static void CreateTrees()
    {
        var random = new System.Random(6401);
        Material bark = CreateSurfaceMaterial(new Color(.27f, .20f, .12f), 6401, .02f, 0f, new Vector2(1f, 3f));
        Material leaves = CreateSurfaceMaterial(new Color(.20f, .31f, .14f), 6402, .01f, 0f, new Vector2(1f, 1f));
        for (int i = 0; i < 18; i++)
        {
            float angle = i * Mathf.PI * 2f / 18f;
            float radius = Range(random, 39f, 54f);
            Vector3 position = new Vector3(Mathf.Cos(angle) * radius, 0f, Mathf.Sin(angle) * radius);
            var tree = new GameObject("Native_Forest_Tree_" + (i + 1));
            tree.transform.position = position;
            float height = Range(random, 5.5f, 8.5f);
            var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            trunk.name = "Bark";
            trunk.transform.SetParent(tree.transform, false);
            trunk.transform.localPosition = new Vector3(0f, height * .5f, 0f);
            trunk.transform.localScale = new Vector3(.42f, height * .5f, .42f);
            trunk.GetComponent<Renderer>().sharedMaterial = bark;
            for (int crown = 0; crown < 6; crown++)
            {
                var canopy = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                canopy.name = "Leaf_Canopy_" + crown;
                canopy.transform.SetParent(tree.transform, false);
                canopy.transform.localPosition = new Vector3(
                    Range(random, -1.2f, 1.2f),
                    height * .68f + Range(random, -.7f, 1.6f),
                    Range(random, -1.2f, 1.2f));
                float size = Range(random, 1.3f, 2.25f);
                canopy.transform.localScale = new Vector3(size, size * Range(random, .72f, 1.15f), size);
                canopy.GetComponent<Renderer>().sharedMaterial = leaves;
            }
        }
    }

    private static void CreateBuildings()
    {
        Material concrete = CreateSurfaceMaterial(new Color(.48f, .47f, .42f), 8120, .04f, 0f, new Vector2(2f, 2f));
        Material roof = CreateSurfaceMaterial(new Color(.22f, .25f, .24f), 8121, .12f, .12f, new Vector2(2f, 2f));
        Material glass = new Material(LitShader());
        glass.color = new Color(.10f, .17f, .19f);
        if (glass.HasProperty("_Metallic")) glass.SetFloat("_Metallic", .45f);
        if (glass.HasProperty("_Smoothness")) glass.SetFloat("_Smoothness", .78f);

        CreateBuilding(new Vector3(-27f, 0f, 26f), concrete, roof, glass, 0);
        CreateBuilding(new Vector3(27f, 0f, 28f), concrete, roof, glass, 1);
    }

    private static void CreateBuilding(Vector3 position, Material concrete, Material roof, Material glass, int index)
    {
        var root = new GameObject("Native_Field_Building_" + index);
        root.transform.position = position;
        CreatePart(root.transform, PrimitiveType.Cube, "Concrete_Walls", new Vector3(0f, 2f, 0f), new Vector3(9f, 4f, 7f), concrete);
        CreatePart(root.transform, PrimitiveType.Cube, "Flat_Roof", new Vector3(0f, 4.12f, 0f), new Vector3(9.5f, .28f, 7.5f), roof);
        for (int side = -1; side <= 1; side += 2)
        {
            CreatePart(root.transform, PrimitiveType.Cube, "Window", new Vector3(side * 2.6f, 2.35f, -3.54f), new Vector3(1.5f, 1.05f, .08f), glass);
            CreatePart(root.transform, PrimitiveType.Cube, "Window_Frame_Top", new Vector3(side * 2.6f, 2.93f, -3.61f), new Vector3(1.66f, .07f, .08f), roof);
            CreatePart(root.transform, PrimitiveType.Cube, "Window_Frame_Bottom", new Vector3(side * 2.6f, 1.77f, -3.61f), new Vector3(1.66f, .07f, .08f), roof);
            CreatePart(root.transform, PrimitiveType.Cube, "Window_Frame_Left", new Vector3(side * 2.6f - .79f, 2.35f, -3.61f), new Vector3(.07f, 1.18f, .08f), roof);
            CreatePart(root.transform, PrimitiveType.Cube, "Window_Frame_Right", new Vector3(side * 2.6f + .79f, 2.35f, -3.61f), new Vector3(.07f, 1.18f, .08f), roof);
        }
        CreatePart(root.transform, PrimitiveType.Cube, "Entrance", new Vector3(0f, 1.1f, -3.57f), new Vector3(1.35f, 2.2f, .12f), roof);
    }

    private static void CreateMilitaryVehicle()
    {
        Material paint = CreateSurfaceMaterial(new Color(.25f, .32f, .20f), 9110, .18f, .22f, new Vector2(2f, 2f));
        Material rubber = CreateSurfaceMaterial(new Color(.035f, .04f, .035f), 9111, .08f, 0f, new Vector2(1f, 1f));
        Material glass = new Material(LitShader());
        glass.color = new Color(.08f, .15f, .17f);
        if (glass.HasProperty("_Metallic")) glass.SetFloat("_Metallic", .5f);
        if (glass.HasProperty("_Smoothness")) glass.SetFloat("_Smoothness", .75f);

        var root = new GameObject("Native_Military_Transport");
        root.transform.position = new Vector3(15f, 0f, -8f);
        CreatePart(root.transform, PrimitiveType.Cube, "Armored_Chassis", new Vector3(0f, .85f, 0f), new Vector3(2.4f, .9f, 4.2f), paint);
        CreatePart(root.transform, PrimitiveType.Cube, "Cabin", new Vector3(0f, 1.65f, -.35f), new Vector3(2.1f, .85f, 2.1f), paint);
        CreatePart(root.transform, PrimitiveType.Cube, "Windshield", new Vector3(0f, 1.68f, .73f), new Vector3(1.72f, .55f, .06f), glass);
        CreatePart(root.transform, PrimitiveType.Cube, "Front_Bumper", new Vector3(0f, .55f, 2.12f), new Vector3(2.55f, .22f, .22f), rubber);
        for (int side = -1; side <= 1; side += 2)
        for (int axle = -1; axle <= 1; axle += 2)
        {
            var wheel = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            wheel.name = "All_Terrain_Tire";
            wheel.transform.SetParent(root.transform, false);
            wheel.transform.localPosition = new Vector3(side * 1.2f, .48f, axle * 1.35f);
            wheel.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
            wheel.transform.localScale = new Vector3(.78f, .34f, .78f);
            wheel.GetComponent<Renderer>().sharedMaterial = rubber;
        }
    }

    private static GameObject CreatePart(Transform parent, PrimitiveType type, string name, Vector3 localPosition, Vector3 localScale, Material material)
    {
        var part = GameObject.CreatePrimitive(type);
        part.name = name;
        part.transform.SetParent(parent, false);
        part.transform.localPosition = localPosition;
        part.transform.localScale = localScale;
        part.GetComponent<Renderer>().sharedMaterial = material;
        return part;
    }

    private static float Range(System.Random random, float min, float max)
    {
        return min + (float)random.NextDouble() * (max - min);
    }
}
