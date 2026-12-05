#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

/// <summary>Creates the isolated native test scene only when explicitly requested.</summary>
public static class NativeSceneSetup
{
    private const string Folder = "Assets/Warworld/Scenes";
    public const string ScenePath = Folder + "/NativeTest.unity";

    [MenuItem("WARWORLD/Native Build/Create or Repair Test Scene")]
    public static void CreateOrRepairScene()
    {
        if (AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath) != null)
        {
            Debug.Log("WARWORLD native test scene already exists.");
            return;
        }

        if (!AssetDatabase.IsValidFolder("Assets/Warworld"))
            AssetDatabase.CreateFolder("Assets", "Warworld");
        if (!AssetDatabase.IsValidFolder(Folder))
            AssetDatabase.CreateFolder("Assets/Warworld", "Scenes");

        // Additive mode protects the scene currently being edited in the user's project.
        Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Additive);
        try
        {
            new GameObject("WARWORLD_Native_Bootstrap").AddComponent<NativeBootstrap>();
            if (!EditorSceneManager.SaveScene(scene, ScenePath))
                throw new System.Exception("Unity could not save " + ScenePath);
        }
        finally
        {
            if (scene.IsValid() && scene.isLoaded)
                EditorSceneManager.CloseScene(scene, true);
        }

        AssetDatabase.Refresh();
        Debug.Log("WARWORLD native test scene created without replacing the open scene.");
    }
}
#endif
