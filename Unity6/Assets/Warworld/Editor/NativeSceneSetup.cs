#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

[InitializeOnLoad]
public static class NativeSceneSetup
{
    static NativeSceneSetup() { EditorApplication.delayCall += EnsureScene; }

    private static void EnsureScene()
    {
        const string folder = "Assets/Warworld/Scenes";
        const string path = folder + "/NativeTest.unity";
        if (AssetDatabase.LoadAssetAtPath<SceneAsset>(path) != null) return;
        if (!AssetDatabase.IsValidFolder("Assets/Warworld/Scenes"))
            AssetDatabase.CreateFolder("Assets/Warworld", "Scenes");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        new GameObject("WARWORLD_Native_Bootstrap").AddComponent<NativeBootstrap>();
        EditorSceneManager.SaveScene(scene, path);
        AssetDatabase.Refresh();
        Debug.Log("WARWORLD native test scene created.");
    }
}
#endif
