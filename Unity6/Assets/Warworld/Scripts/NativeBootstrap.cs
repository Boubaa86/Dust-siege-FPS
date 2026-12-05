using System;
using System.IO;
using System.Threading.Tasks;
using GLTFast;
using UnityEngine;
using UnityEngine.Networking;
using UnityEngine.UI;

/// <summary>Local Unity runtime proof with packaged soldier model and a basic training range.</summary>
public sealed class NativeBootstrap : MonoBehaviour
{
    private GameObject player;
    private Renderer fallbackRenderer;

    private void Awake()
    {
        Application.targetFrameRate = 60;
        Screen.sleepTimeout = SleepTimeout.NeverSleep;
        var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
        ground.name = "Native_Test_Ground";
        ground.transform.localScale = new Vector3(12f, 1f, 12f);
        ground.GetComponent<Renderer>().material = MaterialFor(new Color(.20f, .27f, .22f));

        var sunObject = new GameObject("Native_Sun");
        var sun = sunObject.AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.intensity = 1.15f;
        sunObject.transform.rotation = Quaternion.Euler(48f, -32f, 0f);\n        NativeEnvironmentBuilder.Build(ground, sun);

        CreateTrainingRange();

        player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        player.name = "Native_Player";
        player.transform.position = new Vector3(0f, 1f, 0f);
        fallbackRenderer = player.GetComponent<Renderer>();
        fallbackRenderer.material = MaterialFor(new Color(.28f, .34f, .31f));
        var primitiveCollider = player.GetComponent<CapsuleCollider>();
        if (primitiveCollider != null) Destroy(primitiveCollider);

        var cameraObject = new GameObject("Native_Player_Camera");
        cameraObject.transform.SetParent(player.transform, false);
        cameraObject.transform.localPosition = new Vector3(0f, .65f, 0f);
        cameraObject.tag = "MainCamera";
        cameraObject.AddComponent<Camera>();
        cameraObject.AddComponent<AudioListener>();
        var controller = player.AddComponent<CharacterController>();
        controller.height = 1.8f;
        controller.radius = .34f;
        controller.center = Vector3.zero;
        player.AddComponent<NativeWalkController>();
        player.AddComponent<NativeCombatController>();
        AddStatusCanvas();
    }

    private static void CreateTrainingRange()
    {
        float[] distances = { 9f, 14f, 20f, 27f, 35f };
        float[] lanes = { -3f, 0f, 3f, -1.5f, 1.5f };
        for (int i = 0; i < distances.Length; i++)
        {
            GameObject target = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            target.name = "Native_Target_" + (i + 1);
            target.transform.position = new Vector3(lanes[i], 1f, distances[i]);
            target.transform.localScale = new Vector3(.72f, 1.05f, .72f);
            target.GetComponent<Renderer>().material = MaterialFor(new Color(.42f, .19f, .12f));
            target.AddComponent<NativeTargetDummy>();
        }
    }

    private async void Start()
    {
        await LoadLocalSoldier();
    }

    private async Task LoadLocalSoldier()
    {
        string relativePath = "Warworld/assets/Military_Male_03.glb";
        string uri = Path.Combine(Application.streamingAssetsPath, relativePath).Replace("\\", "/");
        try
        {
            using (var request = UnityWebRequest.Get(uri))
            {
                var operation = request.SendWebRequest();
                while (!operation.isDone) await Task.Yield();
                if (request.result != UnityWebRequest.Result.Success)
                    throw new Exception(request.error);

                var importer = new GltfImport();
                bool loaded = await importer.LoadGltfBinary(request.downloadHandler.data, new Uri(uri));
                if (!loaded) throw new Exception("glTFast could not load Military_Male_03.glb");

                var modelRoot = new GameObject("WARWORLD_Soldier_Model");
                modelRoot.transform.SetParent(player.transform, false);
                modelRoot.transform.localPosition = new Vector3(0f, -.9f, 0f);
                modelRoot.transform.localScale = Vector3.one * .95f;
                bool instantiated = await importer.InstantiateMainSceneAsync(modelRoot.transform);
                if (!instantiated)
                {
                    Destroy(modelRoot);
                    throw new Exception("glTFast could not instantiate the soldier model");
                }
                if (fallbackRenderer != null) fallbackRenderer.enabled = false;
                Debug.Log("WARWORLD local soldier model loaded from packaged StreamingAssets.");
            }
        }
        catch (Exception exception)
        {
            Debug.LogWarning("WARWORLD soldier asset unavailable; native capsule fallback retained. " + exception.Message);
        }
    }

    private static Material MaterialFor(Color color)
    {
        var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        var material = new Material(shader);
        material.color = color;
        return material;
    }

    private static void AddStatusCanvas()
    {
        var canvasObject = new GameObject("Native_Status_UI", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
        canvasObject.GetComponent<Canvas>().renderMode = RenderMode.ScreenSpaceOverlay;
        var scaler = canvasObject.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1920, 1080);
        var label = new GameObject("Native_Status", typeof(RectTransform), typeof(Text));
        label.transform.SetParent(canvasObject.transform, false);
        var rect = label.GetComponent<RectTransform>();
        rect.anchorMin = new Vector2(.03f, .90f);
        rect.anchorMax = new Vector2(.97f, .98f);
        rect.offsetMin = rect.offsetMax = Vector2.zero;
        var text = label.GetComponent<Text>();
        text.text = "WARWORLD · UNITY 6 NATIVE TEST\nLocal 3D rendering + packaged soldier model";
        text.font = Resources.GetBuiltinResource<Font>("Arial.ttf");
        text.fontSize = 26;
        text.color = Color.white;
        text.alignment = TextAnchor.UpperLeft;
    }
}
