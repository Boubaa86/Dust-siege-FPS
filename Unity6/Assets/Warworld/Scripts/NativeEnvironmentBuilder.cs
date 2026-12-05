using System.Collections.Generic;
using UnityEngine;

/// <summary>Lightweight procedural military training-ground dressing for the native prototype.</summary>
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
            sun.intensity = 1.05f;
            sun.color = new Color(1f, .94f, .82f);
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = .72f;
            sun.shadowResolution = UnityEngine.Rendering.LightShadowResolution.Medium;
        }

        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(.48f, .54f, .59f);
        RenderSettings.ambientEquatorColor = new Color(.28f, .31f, .27f);
        RenderSettings.ambientGroundColor = new Color(.13f, .15f, .12f);
        RenderSettings.fog = true;
        RenderSettings.fogColor = new Color(.58f, .61f, .57f);
        RenderSettings.fogMode = FogMode.Linear;
        RenderSettings.fogStartDistance = 48f;
        RenderSettings.fogEndDistance = 115f;

        CreateGrass();
        CreateRocks();
        CreateFieldBarriers();
    }

    private static Material CreateGroundMaterial()
    {
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        Material material = new Material(shader);
        material.color = Color.white;
        material.mainTexture = CreateSoilTexture();
        material.mainTextureScale = new Vector2(5f, 5f);
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", .08f);
        return material;
    }

    private static Texture2D CreateSoilTexture()
    {
        const int size = 256;
        Texture2D texture = new Texture2D(size, size, TextureFormat.RGB24, true);
        texture.name = "WARWORLD_Procedural_Soil_Texture";
        texture.wrapMode = TextureWrapMode.Repeat;
        texture.filterMode = FilterMode.Bilinear;
        var random = new System.Random(4817);
        var pixels = new Color[size * size];
        for (int y = 0; y < size; y++)
        for (int x = 0; x < size; x++)
        {
            float broad = Mathf.PerlinNoise(x * .025f, y * .025f);
            float fine = (float)random.NextDouble() * .12f;
            float shade = Mathf.Clamp01(.68f + (broad - .5f) * .34f + fine);
            pixels[y * size + x] = new Color(.27f * shade, .25f * shade, .18f * shade);
        }
        texture.SetPixels(pixels);
        texture.Apply(true, true);
        return texture;
    }

    private static void CreateGrass()
    {
        const int bladeCount = 1800;
        var vertices = new List<Vector3>[3];
        var triangles = new List<int>[3];
        for (int i = 0; i < 3; i++)
        {
            vertices[i] = new List<Vector3>();
            triangles[i] = new List<int>();
        }

        var random = new System.Random(9251);
        for (int i = 0; i < bladeCount; i++)
        {
            float x = Range(random, -55f, 55f);
            float z = Range(random, -55f, 55f);
            if (Mathf.Abs(x) < 5.2f && z > -3f && z < 40f) continue;

            int type = random.Next(0, 3);
            float height = Range(random, .12f, .32f);
            float width = height * Range(random, .16f, .25f);
            float angle = Range(random, 0f, Mathf.PI);
            Vector3 side = new Vector3(Mathf.Cos(angle), 0f, Mathf.Sin(angle)) * width;
            Vector3 lean = new Vector3(Range(random, -.08f, .08f), 0f, Range(random, -.08f, .08f));
            var list = vertices[type];
            int start = list.Count;
            list.Add(new Vector3(x, .015f, z) - side);
            list.Add(new Vector3(x, .015f, z) + side);
            list.Add(new Vector3(x, height, z) + lean);
            triangles[type].Add(start);
            triangles[type].Add(start + 2);
            triangles[type].Add(start + 1);
        }

        for (int i = 0; i < 3; i++)
        {
            if (vertices[i].Count == 0) continue;
            var mesh = new Mesh { name = "WARWORLD_Grass_Batch_" + i };
            mesh.SetVertices(vertices[i]);
            mesh.SetTriangles(triangles[i], 0);
            mesh.RecalculateNormals();
            var grass = new GameObject("Native_Grass_Batch_" + i);
            grass.transform.position = Vector3.zero;
            grass.AddComponent<MeshFilter>().sharedMesh = mesh;
            grass.AddComponent<MeshRenderer>().sharedMaterial = CreateGrassMaterial(GrassColors[i]);
        }
    }

    private static Material CreateGrassMaterial(Color color)
    {
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        Material material = new Material(shader);
        material.color = color;
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", 0f);
        if (material.HasProperty("_Cull")) material.SetFloat("_Cull", 0f);
        return material;
    }

    private static void CreateRocks()
    {
        var random = new System.Random(1773);
        Material rockMaterial = CreateRockMaterial();
        for (int i = 0; i < 18; i++)
        {
            float angle = (float)i / 18f * Mathf.PI * 2f;
            float radius = Range(random, 24f, 54f);
            var rock = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            rock.name = "Native_Field_Rock_" + (i + 1);
            rock.transform.position = new Vector3(Mathf.Cos(angle) * radius, .25f, Mathf.Sin(angle) * radius);
            rock.transform.localScale = new Vector3(Range(random, .5f, 1.5f), Range(random, .3f, .85f), Range(random, .55f, 1.3f));
            rock.transform.rotation = Quaternion.Euler(Range(random, -12f, 12f), Range(random, 0f, 360f), Range(random, -10f, 10f));
            rock.GetComponent<Renderer>().sharedMaterial = rockMaterial;
        }
    }

    private static Material CreateRockMaterial()
    {
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        Material material = new Material(shader);
        material.color = new Color(.30f, .31f, .28f);
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", .04f);
        return material;
    }

    private static void CreateFieldBarriers()
    {
        Material barrierMaterial = CreateBarrierMaterial();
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

    private static Material CreateBarrierMaterial()
    {
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        Material material = new Material(shader);
        material.color = new Color(.36f, .37f, .34f);
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", .12f);
        return material;
    }

    private static float Range(System.Random random, float min, float max)
    {
        return min + (float)random.NextDouble() * (max - min);
    }
}
