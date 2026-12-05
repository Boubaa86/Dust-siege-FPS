#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class NativeBuild
{
    [MenuItem("WARWORLD/Native Build/Build Android APK")]
    public static void BuildAndroid() => Build(BuildTarget.Android, "Builds/Android/WARWORLD.apk");

    [MenuItem("WARWORLD/Native Build/Build Windows EXE")]
    public static void BuildWindows() => Build(BuildTarget.StandaloneWindows64, "Builds/Windows/WARWORLD.exe");

    private static void EnsureNativeScene()
    {
        const string scenePath = "Assets/Warworld/Scenes/NativeTest.unity";
        if (AssetDatabase.LoadAssetAtPath<SceneAsset>(scenePath) != null) return;
        if (!AssetDatabase.IsValidFolder("Assets/Warworld/Scenes"))
            AssetDatabase.CreateFolder("Assets/Warworld", "Scenes");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        new GameObject("WARWORLD_Native_Bootstrap").AddComponent<NativeBootstrap>();
        EditorSceneManager.SaveScene(scene, scenePath);
        AssetDatabase.Refresh();
    }

    private static void Build(BuildTarget target, string output)
    {
        EnsureNativeScene();
        Directory.CreateDirectory(Path.GetDirectoryName(output));
        var options = new BuildPlayerOptions {
            scenes = new[] { "Assets/Warworld/Scenes/NativeTest.unity" },
            locationPathName = output, target = target, options = BuildOptions.StrictMode
        };
        BuildReport report = BuildPipeline.BuildPlayer(options);
        if (report.summary.result != BuildResult.Succeeded)
            throw new System.Exception($"WARWORLD {target} build failed: {report.summary.result}");
        Debug.Log($"WARWORLD {target} build succeeded: {output}");
    }
}
#endif
