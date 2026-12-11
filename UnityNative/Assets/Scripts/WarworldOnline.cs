using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

public class WarworldOnline : MonoBehaviour
{
    const string SupabaseUrl = "https://bkafwwkfosdqrhgummff.supabase.co";
    const string SupabasePublicKey = "sb_publishable_mxKzpUpR1k1EaNK4ow47lQ_xfe-BUaB";
    const string GameApi = "https://dust-siege-server-1.onrender.com";

    [Serializable] class AuthRequest { public string email; public string password; }
    [Serializable] class AuthResponse { public string access_token; public string refresh_token; public int expires_in; }
    [Serializable] class CloudSave { public int bank; public int xp; public int kills; public int bestWave; public int best; }
    [Serializable] class CloudEnvelope { public CloudSave data; }
    [Serializable] class SavePayload { public CloudSave data; }

    public string AccessToken { get; private set; }
    public bool IsSignedIn => !string.IsNullOrEmpty(AccessToken);
    public bool CloudLoaded { get; private set; }
    public string LastStatus { get; private set; } = "Non connecté";
    Coroutine syncRoutine;
    CloudSave pendingSave;

    public void SignIn(string email,string password,Action<string> completed)
    {
        StartCoroutine(AuthRoutine("token?grant_type=password",email,password,completed));
    }

    public void SignUp(string email,string password,Action<string> completed)
    {
        StartCoroutine(AuthRoutine("signup",email,password,completed));
    }

    IEnumerator AuthRoutine(string endpoint,string email,string password,Action<string> completed)
    {
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
        {
            completed?.Invoke("Saisis ton e-mail et ton mot de passe.");
            yield break;
        }

        AuthRequest payload = new AuthRequest { email=email.Trim(), password=password };
        byte[] body = Encoding.UTF8.GetBytes(JsonUtility.ToJson(payload));
        using (UnityWebRequest request = new UnityWebRequest(SupabaseUrl+"/auth/v1/"+endpoint,"POST"))
        {
            request.uploadHandler = new UploadHandlerRaw(body);
            request.downloadHandler = new DownloadHandlerBuffer();
            request.SetRequestHeader("Content-Type","application/json");
            request.SetRequestHeader("apikey",SupabasePublicKey);
            request.timeout = 20;
            yield return request.SendWebRequest();

            if (request.result != UnityWebRequest.Result.Success)
            {
                completed?.Invoke(ReadableAuthError(request));
                yield break;
            }

            AuthResponse response = null;
            try { response = JsonUtility.FromJson<AuthResponse>(request.downloadHandler.text); }
            catch (Exception) { response = null; }

            if (response == null || string.IsNullOrEmpty(response.access_token))
            {
                completed?.Invoke("Compte créé. Confirme l'adresse e-mail reçue, puis connecte-toi.");
                yield break;
            }

            AccessToken = response.access_token;
            CloudLoaded = false;
            yield return LoadCloudProgress();
            completed?.Invoke("Connecté · " + LastStatus);
        }
    }

    string ReadableAuthError(UnityWebRequest request)
    {
        string body = request.downloadHandler != null ? request.downloadHandler.text : "";
        if (string.IsNullOrEmpty(body)) return "Connexion impossible : vérifie Internet et réessaie.";
        if (body.IndexOf("Invalid login",StringComparison.OrdinalIgnoreCase)>=0) return "Identifiants incorrects.";
        if (body.IndexOf("Email not confirmed",StringComparison.OrdinalIgnoreCase)>=0) return "Confirme ton adresse e-mail avant de te connecter.";
        if (body.IndexOf("already registered",StringComparison.OrdinalIgnoreCase)>=0) return "Cette adresse possède déjà un compte. Essaie Connexion.";
        return "Erreur de connexion ("+(long)request.responseCode+"). Vérifie les informations puis réessaie.";
    }

    IEnumerator LoadCloudProgress()
    {
        using (UnityWebRequest request = UnityWebRequest.Get(GameApi+"/api/unity/progress"))
        {
            request.SetRequestHeader("Authorization","Bearer "+AccessToken);
            request.timeout = 15;
            yield return request.SendWebRequest();
            if (request.result == UnityWebRequest.Result.Success)
            {
                try
                {
                    CloudEnvelope envelope = JsonUtility.FromJson<CloudEnvelope>(request.downloadHandler.text);
                    bool hasNativeProgress =
                        request.downloadHandler.text.Contains("\\"bank\\":") ||
                        request.downloadHandler.text.Contains("\\"xp\\":") ||
                        request.downloadHandler.text.Contains("\\"kills\\":") ||
                        request.downloadHandler.text.Contains("\\"bestWave\\":");
                    if (envelope != null && envelope.data != null && hasNativeProgress)
                    {
                        WarworldProfile.MergeCloud(envelope.data.bank,envelope.data.xp,envelope.data.kills,envelope.data.bestWave);
                        LastStatus = "sauvegarde Unity cloud chargée";
                    }
                    else LastStatus = "nouveau profil Unity · progression locale conservée";
                }
                catch (Exception) { LastStatus = "compte connecté · sauvegarde locale conservée"; }
            }
            else LastStatus = "compte connecté · cloud indisponible, progression locale conservée";
        }
        CloudLoaded = true;
        RequestSync(WarworldProfile.Credits,WarworldProfile.XP,WarworldProfile.Kills,WarworldProfile.BestWave);
    }

    public void RequestSync(int credits,int xp,int kills,int bestWave)
    {
        if (!IsSignedIn || !CloudLoaded) return;
        pendingSave = new CloudSave { bank=credits, xp=xp, kills=kills, bestWave=bestWave, best=xp };
        if (syncRoutine == null) syncRoutine = StartCoroutine(SyncAfterDelay());
    }

    IEnumerator SyncAfterDelay()
    {
        yield return new WaitForSecondsRealtime(4f);
        if (IsSignedIn && pendingSave != null)
        {
            SavePayload payload = new SavePayload { data=pendingSave };
            byte[] body = Encoding.UTF8.GetBytes(JsonUtility.ToJson(payload));
            using (UnityWebRequest request = new UnityWebRequest(GameApi+"/api/unity/progress","PUT"))
            {
                request.uploadHandler = new UploadHandlerRaw(body);
                request.downloadHandler = new DownloadHandlerBuffer();
                request.SetRequestHeader("Content-Type","application/json");
                request.SetRequestHeader("Authorization","Bearer "+AccessToken);
                request.timeout = 15;
                yield return request.SendWebRequest();
                LastStatus = request.result == UnityWebRequest.Result.Success ? "sauvegarde cloud synchronisée" : "cloud non joignable · sauvegarde locale active";
            }
        }
        syncRoutine = null;
    }

    public void SignOut()
    {
        AccessToken = null;
        CloudLoaded = false;
        LastStatus = "Déconnecté";
        pendingSave = null;
        if (syncRoutine != null) StopCoroutine(syncRoutine);
        syncRoutine = null;
    }

    public void CheckServer(Action<string> completed)
    {
        StartCoroutine(CheckServerRoutine(completed));
    }

    IEnumerator CheckServerRoutine(Action<string> completed)
    {
        using (UnityWebRequest request = UnityWebRequest.Get(GameApi+"/health"))
        {
            request.timeout = 10;
            yield return request.SendWebRequest();
            completed?.Invoke(request.result == UnityWebRequest.Result.Success
                ? "Serveur WARWORLD accessible."
                : "Serveur temporairement indisponible. Le mode solo reste jouable.");
        }
    }
}
