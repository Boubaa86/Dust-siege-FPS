using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using System.IO;

public static class WarworldBuild
{
    [MenuItem("WARWORLD/Build Android APK")]
    public static void BuildAndroid()
    {
        var scenePath="Assets/Scenes/Warworld.unity";
        if(!File.Exists(scenePath)) CreateScene();
        EditorUserBuildSettings.buildAppBundle=false;
        EditorUserBuildSettings.androidBuildSystem=AndroidBuildSystem.Gradle;
        PlayerSettings.productName="WARWORLD";
        PlayerSettings.companyName="WARWORLD Studio";
        PlayerSettings.applicationIdentifier="com.warworld.game";
        PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.Android,"com.warworld.game");
        PlayerSettings.Android.minSdkVersion=AndroidSdkVersions.AndroidApiLevel26;
        PlayerSettings.Android.forceInternetPermission=true;
        PlayerSettings.defaultInterfaceOrientation=UIOrientation.LandscapeLeft;
        PlayerSettings.SetScriptingBackend(BuildTargetGroup.Android,ScriptingImplementation.IL2CPP);
        PlayerSettings.Android.targetArchitectures=AndroidArchitecture.ARM64;
        PlayerSettings.SetManagedStrippingLevel(BuildTargetGroup.Android,ManagedStrippingLevel.Low);
        Directory.CreateDirectory("Build");
        var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
            scenes=new[]{scenePath}, locationPathName="Build/WARWORLD.apk",
            target=BuildTarget.Android, options=BuildOptions.None
        });
        if(report.summary.result!=BuildResult.Succeeded) throw new System.Exception("WARWORLD Android build failed: "+report.summary.result);
        Debug.Log("WARWORLD APK created: "+report.summary.outputPath);
    }

    static void CreateScene()
    {
        var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        var root=new GameObject("WARWORLD Bootstrap"); root.AddComponent<WarworldBootstrap>();
        Directory.CreateDirectory("Assets/Scenes");
        EditorSceneManager.SaveScene(scene,"Assets/Scenes/Warworld.unity");
    }
}
