using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using UnityEngine;
using NativeWebSocket;

public class WarworldNetwork : MonoBehaviour
{
    const string ServerUrl = "wss://dust-siege-server-1.onrender.com";

    [Serializable] class JoinMessage { public string t="join"; public string room; public string name; public string uid; public string token=""; public bool auth=false; }
    [Serializable] class PositionMessage { public string t="p"; public float x; public float z; public float ya; public int k; public int d; }
    [Serializable] class ArenaInputMessage { public string t="in"; public float x; public float z; public float ya; public float pt; public int w; }
    [Serializable] class ArenaShotMessage { public string t="shot"; public int w; public float dx; public float dy; public float dz; }
    [Serializable] class PeerInfo { public string id; }
    [Serializable] class ServerMessage
    {
        public string t;
        public string id;
        public string from;
        public string host;
        public PeerInfo[] peers;
        public float x;
        public float z;
        public int w;
        public int hd;
        public int boss;
        public string message;
    }

    class RemotePlayer
    {
        public GameObject root;
        public Vector3 target;
        public float yaw;
    }

    readonly Dictionary<string,RemotePlayer> remotes = new Dictionary<string,RemotePlayer>();
    readonly Dictionary<int,GameObject> arenaEnemies = new Dictionary<int,GameObject>();
    WebSocket socket;
    WarworldBootstrap owner;
    Transform localPlayer;
    string room = "salon";
    string uid;
    string selfId;
    string playerName = "Joueur";
    float sendTimer;
    bool sendBusy;
    bool connecting;
    bool arenaMode;
    public bool IsConnected => socket != null && socket.State == WebSocketState.Open;
    public bool IsArena => arenaMode;
    public string Status { get; private set; } = "Solo";

    public void Init(WarworldBootstrap bootstrap,Transform player)
    {
        owner = bootstrap;
        localPlayer = player;
        uid = PlayerPrefs.GetString("ww_native_device_uid","");
        if (string.IsNullOrEmpty(uid))
        {
            uid = Guid.NewGuid().ToString("N");
            PlayerPrefs.SetString("ww_native_device_uid",uid);
            PlayerPrefs.Save();
        }
    }

    public void Connect(string roomName="salon") { ConnectCoop(roomName); }

    public async void ConnectCoop(string roomName="salon")
    {
        await ConnectRoom(roomName,false,"");
    }

    public async void ConnectArena(string roomName="salon",string accessToken="")
    {
        await ConnectRoom(roomName,true,accessToken);
    }

    async System.Threading.Tasks.Task ConnectRoom(string roomName,bool authoritativeArena,string accessToken)
    {
        if (socket != null && (socket.State == WebSocketState.Open || socket.State == WebSocketState.Connecting))
        {
            Status = "Déconnecte-toi de la salle actuelle avant d'en rejoindre une autre.";
            owner.SetWorldMessage(Status);
            return;
        }

        arenaMode = authoritativeArena;
        connecting = true;
        selfId = null;
        room = string.IsNullOrWhiteSpace(roomName) ? "salon" : roomName.Trim().Substring(0,Mathf.Min(32,roomName.Trim().Length));
        playerName = "Joueur-"+uid.Substring(0,4);
        Status = authoritativeArena ? "Connexion à l'arène serveur…" : "Connexion au serveur coop…";
        owner.SetWorldMessage(Status);

        try
        {
            socket = new WebSocket(ServerUrl);
            socket.OnOpen += OnOpen;
            socket.OnMessage += OnMessage;
            socket.OnError += OnError;
            socket.OnClose += OnClose;
            pendingAccessToken = accessToken ?? "";
            await socket.Connect();
        }
        catch (Exception ex)
        {
            connecting = false;
            Status = "Connexion multijoueur impossible : "+ex.Message;
            owner.SetWorldMessage(Status);
        }
    }

    string pendingAccessToken = "";

    async void OnOpen()
    {
        JoinMessage join = new JoinMessage
        {
            room=room,
            name=playerName,
            uid=uid,
            token=pendingAccessToken,
            auth=arenaMode
        };
        await SendText(JsonUtility.ToJson(join));
        connecting = false;
        Status = arenaMode ? "Connexion reçue · synchronisation de l'arène…" : "Serveur connecté · entrée dans "+room;
        owner.SetWorldMessage(Status);
    }

    void OnMessage(byte[] bytes)
    {
        string raw = Encoding.UTF8.GetString(bytes);
        ServerMessage message;
        try { message=JsonUtility.FromJson<ServerMessage>(raw); }
        catch (Exception) { return; }
        if (message == null || string.IsNullOrEmpty(message.t)) return;

        if (message.t == "welcome")
        {
            selfId = message.id;
            if (message.peers != null)
                foreach (PeerInfo peer in message.peers)
                    if (peer != null) AddRemote(peer.id);
            Status = arenaMode ? "ARÈNE SERVEUR · connecté à "+room : "COOP connecté · salle "+room;
            owner.SetWorldMessage(Status);
        }
        else if (message.t == "peer+")
        {
            AddRemote(message.id);
            Status = "Un joueur a rejoint la salle.";
        }
        else if (message.t == "peer-")
        {
            RemoveRemote(message.id);
            Status = "Un joueur a quitté la salle.";
        }
        else if (message.t == "p" && !arenaMode)
        {
            UpdateRemote(message.from,message.x,message.z, message.ya);
        }
        else if (message.t == "st" && arenaMode)
        {
            ApplyArenaState(raw,message);
        }
        else if (message.t == "kill" && arenaMode)
        {
            owner.OnArenaKill(message.boss > 0);
        }
        else if (message.t == "dead" && arenaMode)
        {
            owner.OnArenaDeath();
        }
        else if (message.t == "resp" && arenaMode)
        {
            owner.OnArenaRespawn(message.x,message.z);
        }
        else if (message.t == "over" && arenaMode)
        {
            Status = "Fin de la partie · résultats reçus du serveur";
            owner.SetWorldMessage(Status);
        }
        else if (message.t == "admin_message")
        {
            Status = "Message serveur : "+(message.message??"");
            owner.SetWorldMessage(Status);
        }
        else if (message.t == "full")
        {
            Status = "Salle complète. Essaie une autre salle.";
            owner.SetWorldMessage(Status);
            Disconnect();
        }
    }

    void UpdateRemote(string peerId,float x,float z,float yawRadians)
    {
        if (string.IsNullOrEmpty(peerId) || peerId == selfId || peerId == uid) return;
        RemotePlayer remote = AddRemote(peerId);
        if (remote == null) return;
        remote.target = new Vector3(x,1f,z);
        remote.yaw = yawRadians * Mathf.Rad2Deg;
    }

    void ApplyArenaState(string raw,ServerMessage message)
    {
        List<List<string>> playerRows = ExtractRows(raw,"pl");
        foreach (List<string> row in playerRows)
        {
            if (row.Count < 7) continue;
            string id = row[0];
            float x=ParseFloat(row[1]), z=ParseFloat(row[2]), yaw=ParseFloat(row[3]);
            float hp=ParseFloat(row[4]);
            bool alive=ParseFloat(row[6]) > 0;
            if (id == selfId)
                owner.ApplyArenaState(x,z,yaw,hp,alive);
            else
                UpdateRemote(id,x,z,yaw);
        }

        List<List<string>> enemyRows = ExtractRows(raw,"en");
        HashSet<int> seen = new HashSet<int>();
        foreach (List<string> row in enemyRows)
        {
            if (row.Count < 8 || !int.TryParse(row[0],out int id)) continue;
            seen.Add(id);
            float x=ParseFloat(row[1]), z=ParseFloat(row[2]), yaw=ParseFloat(row[3]);
            float hp=ParseFloat(row[4]);
            bool boss=ParseFloat(row[6]) > 0;
            bool dead=ParseFloat(row[7]) > 0;
            if (dead)
            {
                if (arenaEnemies.TryGetValue(id,out GameObject deadObject))
                {
                    if (deadObject != null) Destroy(deadObject);
                    arenaEnemies.Remove(id);
                }
                continue;
            }

            if (!arenaEnemies.TryGetValue(id,out GameObject enemy) || enemy == null)
            {
                enemy = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                enemy.name = boss ? "Serveur · Boss" : "Serveur · Ennemi";
                enemy.layer = 2;
                enemy.transform.localScale = boss ? new Vector3(1.7f,2.4f,1.7f) : new Vector3(.9f,1.8f,.9f);
                Renderer renderer = enemy.GetComponent<Renderer>();
                Material material = new Material(Shader.Find("Standard"));
                material.color = boss ? new Color(.37f,.04f,.05f) : new Color(.58f,.14f,.11f);
                renderer.sharedMaterial = material;
                arenaEnemies[id] = enemy;
            }
            enemy.transform.position = new Vector3(x,1f,z);
            enemy.transform.rotation = Quaternion.Euler(0,yaw*Mathf.Rad2Deg,0);
        }

        List<int> stale = new List<int>();
        foreach (KeyValuePair<int,GameObject> pair in arenaEnemies)
        {
            if (!seen.Contains(pair.Key))
            {
                if (pair.Value != null) Destroy(pair.Value);
                stale.Add(pair.Key);
            }
        }
        foreach (int id in stale) arenaEnemies.Remove(id);
        owner.SetArenaWave(message.w);
    }

    List<List<string>> ExtractRows(string json,string key)
    {
        List<List<string>> rows = new List<List<string>>();
        int keyIndex = json.IndexOf("\""+key+"\"",StringComparison.Ordinal);
        if (keyIndex < 0) return rows;
        int arrayStart = json.IndexOf('[',keyIndex);
        if (arrayStart < 0) return rows;
        int depth=0,rowStart=-1;
        bool inString=false,escaped=false;
        for (int i=arrayStart;i<json.Length;i++)
        {
            char ch=json[i];
            if (inString)
            {
                if (escaped) { escaped=false; continue; }
                if (ch=='\\') { escaped=true; continue; }
                if (ch=='"') inString=false;
                continue;
            }
            if (ch=='"') { inString=true; continue; }
            if (ch=='[')
            {
                depth++;
                if (depth==2) rowStart=i+1;
            }
            else if (ch==']')
            {
                if (depth==2 && rowStart>=0)
                {
                    rows.Add(SplitFields(json.Substring(rowStart,i-rowStart)));
                    rowStart=-1;
                }
                depth--;
                if (depth==0) break;
            }
        }
        return rows;
    }

    List<string> SplitFields(string row)
    {
        List<string> fields = new List<string>();
        StringBuilder current = new StringBuilder();
        bool inString=false,escaped=false;
        foreach (char ch in row)
        {
            if (inString)
            {
                current.Append(ch);
                if (escaped) escaped=false;
                else if (ch=='\\') escaped=true;
                else if (ch=='"') inString=false;
            }
            else if (ch=='"') { inString=true; current.Append(ch); }
            else if (ch==',') { fields.Add(CleanField(current.ToString())); current.Length=0; }
            else current.Append(ch);
        }
        if (current.Length>0) fields.Add(CleanField(current.ToString()));
        return fields;
    }

    string CleanField(string value)
    {
        string v=value.Trim();
        if (v.Length>=2 && v[0]=='"' && v[v.Length-1]=='"')
            v=v.Substring(1,v.Length-2).Replace("\\\"","\"").Replace("\\\\","\\");
        return v;
    }

    float ParseFloat(string value)
    {
        if (float.TryParse(value,NumberStyles.Float,CultureInfo.InvariantCulture,out float parsed)) return parsed;
        return 0;
    }

    RemotePlayer AddRemote(string peerId)
    {
        if (string.IsNullOrEmpty(peerId)) return null;
        if (remotes.TryGetValue(peerId,out RemotePlayer current)) return current;
        GameObject avatar = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        avatar.name = "Coop player "+peerId;
        avatar.layer = 2;
        avatar.transform.localScale = new Vector3(.9f,1.8f,.9f);
        Renderer renderer = avatar.GetComponent<Renderer>();
        Material material = new Material(Shader.Find("Standard"));
        material.color = new Color(.15f,.58f,.92f);
        renderer.sharedMaterial = material;
        GameObject marker = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        marker.name = "Player marker";
        marker.transform.SetParent(avatar.transform,false);
        marker.transform.localPosition = new Vector3(0,1.25f,0);
        marker.transform.localScale = new Vector3(.25f,.25f,.25f);
        marker.GetComponent<Renderer>().sharedMaterial = material;
        Collider markerCollider = marker.GetComponent<Collider>();
        if (markerCollider != null) Destroy(markerCollider);
        marker.layer = 2;
        RemotePlayer remote = new RemotePlayer { root=avatar, target=Vector3.zero, yaw=0 };
        remotes[peerId]=remote;
        return remote;
    }

    void RemoveRemote(string peerId)
    {
        if (string.IsNullOrEmpty(peerId) || !remotes.TryGetValue(peerId,out RemotePlayer remote)) return;
        if (remote.root != null) Destroy(remote.root);
        remotes.Remove(peerId);
    }

    void Update()
    {
        foreach (RemotePlayer remote in remotes.Values)
        {
            if (remote.root == null) continue;
            remote.root.transform.position = Vector3.Lerp(remote.root.transform.position,remote.target,Time.deltaTime*10f);
            remote.root.transform.rotation = Quaternion.Slerp(remote.root.transform.rotation,Quaternion.Euler(0,remote.yaw,0),Time.deltaTime*10f);
        }

        if (!IsConnected || localPlayer == null || sendBusy) return;
        sendTimer += Time.deltaTime;
        float rate = arenaMode ? .066f : .12f;
        if (sendTimer < rate) return;
        sendTimer = 0;

        if (arenaMode)
        {
            ArenaInputMessage input = new ArenaInputMessage
            {
                x=localPlayer.position.x,
                z=localPlayer.position.z,
                ya=localPlayer.eulerAngles.y*Mathf.Deg2Rad,
                pt=owner.CameraPitch*Mathf.Deg2Rad,
                w=owner.ServerWeaponIndex
            };
            _ = SendPosition(JsonUtility.ToJson(input));
        }
        else
        {
            PositionMessage position = new PositionMessage
            {
                x=localPlayer.position.x,
                z=localPlayer.position.z,
                ya=localPlayer.eulerAngles.y*Mathf.Deg2Rad,
                k=WarworldProfile.Kills,
                d=0
            };
            _ = SendPosition(JsonUtility.ToJson(position));
        }
    }

    public void SendArenaShot(int weapon,float directionX,float directionY,float directionZ)
    {
        if (!IsConnected || !arenaMode) return;
        ArenaShotMessage shot = new ArenaShotMessage { w=weapon, dx=directionX, dy=directionY, dz=directionZ };
        _ = SendPosition(JsonUtility.ToJson(shot));
    }

    async System.Threading.Tasks.Task SendPosition(string value)
    {
        sendBusy = true;
        await SendText(value);
        sendBusy = false;
    }

    async System.Threading.Tasks.Task SendText(string value)
    {
        if (socket == null || socket.State != WebSocketState.Open) return;
        try { await socket.SendText(value); }
        catch (Exception ex) { Status = "Envoi réseau interrompu : "+ex.Message; }
    }

    void OnError(string error)
    {
        connecting = false;
        Status = "Erreur réseau : "+error;
        if (owner != null) owner.SetWorldMessage(Status);
    }

    void OnClose(WebSocketCloseCode code)
    {
        connecting = false;
        Status = "Déconnecté du serveur.";
        arenaMode = false;
        foreach (string id in new List<string>(remotes.Keys)) RemoveRemote(id);
        foreach (int id in new List<int>(arenaEnemies.Keys))
        {
            if (arenaEnemies[id] != null) Destroy(arenaEnemies[id]);
            arenaEnemies.Remove(id);
        }
        if (owner != null) owner.SetWorldMessage(Status);
    }

    public async void Disconnect()
    {
        if (socket == null) return;
        try { await socket.Close(); }
        catch (Exception) { }
        socket = null;
        connecting = false;
        arenaMode = false;
        foreach (string id in new List<string>(remotes.Keys)) RemoveRemote(id);
        foreach (int id in new List<int>(arenaEnemies.Keys))
        {
            if (arenaEnemies[id] != null) Destroy(arenaEnemies[id]);
            arenaEnemies.Remove(id);
        }
        Status = "Mode solo";
        if (owner != null) owner.SetWorldMessage(Status);
    }

    void OnDestroy()
    {
        if (socket != null) socket.Close();
    }
}
