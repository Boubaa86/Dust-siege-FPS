using UnityEngine;
using UnityEngine.UI;

/// <summary>Local Unity runtime proof. This is a foundation, not a port of game modes.</summary>
public sealed class NativeBootstrap : MonoBehaviour
{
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
        sunObject.transform.rotation = Quaternion.Euler(48f, -32f, 0f);

        var player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        player.name = "Native_Player_Preview";
        player.transform.position = new Vector3(0f, 1f, 0f);
        player.GetComponent<Renderer>().material = MaterialFor(new Color(.28f, .34f, .31f));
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
        AddStatusCanvas();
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
        text.text = "WARWORLD · UNITY 6 NATIVE TEST\nLocal 3D rendering active — native port in progress";
        text.font = Resources.GetBuiltinResource<Font>("Arial.ttf");
        text.fontSize = 26;
        text.color = Color.white;
        text.alignment = TextAnchor.UpperLeft;
    }
}
