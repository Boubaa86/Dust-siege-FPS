#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

public static class NativeBuild
{
    [MenuItem("WARWORLD/Native Build/Build Android APK")]
    public static void BuildAndroid()
    {
        PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
        Build(BuildTarget.Android, "Builds/Android/WARWORLD.apk");
    }

    [MenuItem("WARWORLD/Native Build/Build Windows EXE")]
    public static void BuildWindows() =>
        Build(BuildTarget.StandaloneWindows64, "Builds/Windows/WARWORLD.exe");

    private static void Build(BuildTarget target, string output)
    {
        NativeSceneSetup.CreateOrRepairScene();
        if (!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target), target))
            throw new System.Exception("The Unity Build Support module for " + target + " is not installed.");

        Directory.CreateDirectory(Path.GetDirectoryName(output));
        var options = new BuildPlayerOptions
        {
            scenes = new[] { NativeSceneSetup.ScenePath },
            locationPathName = output,
            target = target,
            options = BuildOptions.StrictMode
        };
        BuildReport report = BuildPipeline.BuildPlayer(options);
        if (report.summary.result != BuildResult.Succeeded)
            throw new System.Exception($"WARWORLD {target} build failed: {report.summary.result}");
        Debug.Log($"WARWORLD {target} build succeeded: {output}");
    }
}
#endif
