using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using NativeWebSocket;

public class WarworldNetwork : MonoBehaviour
{
    const string ServerUrl = "wss://dust-siege-server-1.onrender.com";
    [Serializable] class JoinMessage { public string t="join"; public string room; public string name; public string uid; public string token=""; public bool auth=false; }
    [Serializable] class PositionMessage { public string t="p"; public float x; public float z; public float ya; public int k; public int d; }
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
        public float ya;
        public string message;
    }
    class RemotePlayer
    {
        public GameObject root;
        public Vector3 target;
        public float yaw;
    }

    readonly Dictionary<string,RemotePlayer> remotes = new Dictionary<string,RemotePlayer>();
    WebSocket socket;
    WarworldBootstrap owner;
    Transform localPlayer;
    string room = "salon";
    string uid;
    string playerName = "Joueur";
    float sendTimer;
    bool sendBusy;
    public bool IsConnected => socket != null && socket.State == WebSocketState.Open;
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

    public async void Connect(string roomName="salon")
    {
        if (IsConnected) { Status="Déjà connecté au salon "+room; owner.SetWorldMessage(Status); return; }
        room = string.IsNullOrWhiteSpace(roomName) ? "salon" : roomName.Trim().Substring(0,Mathf.Min(32,roomName.Trim().Length));
        playerName = "Joueur-"+uid.Substring(0,4);
        Status = "Connexion au serveur coop…";
        owner.SetWorldMessage(Status);
        try
        {
            socket = new WebSocket(ServerUrl);
            socket.OnOpen += OnOpen;
            socket.OnMessage += OnMessage;
            socket.OnError += OnError;
            socket.OnClose += OnClose;
            await socket.Connect();
        }
        catch (Exception ex)
        {
            Status = "Connexion coop impossible : "+ex.Message;
            owner.SetWorldMessage(Status);
        }
    }

    async void OnOpen()
    {
        JoinMessage join = new JoinMessage { room=room, name=playerName, uid=uid, auth=false };
        await SendText(JsonUtility.ToJson(join));
        Status = "Serveur connecté · entrée dans "+room;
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
            Status = "COOP connecté · salle "+room;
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
        else if (message.t == "p")
        {
            string peerId = message.from;
            if (string.IsNullOrEmpty(peerId) || peerId == selfId || peerId == uid) return;
            RemotePlayer remote = AddRemote(peerId);
            remote.target = new Vector3(message.x,1f,message.z);
            remote.yaw = message.ya * Mathf.Rad2Deg;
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

        if (!IsConnected || localPlayer == null) return;
        sendTimer += Time.deltaTime;
        if (sendTimer < .12f || sendBusy) return;
        sendTimer = 0;
        PositionMessage position = new PositionMessage
        {
            x=localPlayer.position.x,
            z=localPlayer.position.z,
            ya=localPlayer.eulerAngles.y*Mathf.Deg2Rad,
            k=WarworldProfile.Kills,
            d=0
        };
        _ = SendPosition(position);
    }

    async System.Threading.Tasks.Task SendPosition(PositionMessage message)
    {
        sendBusy = true;
        await SendText(JsonUtility.ToJson(message));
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
        Status = "Erreur réseau : "+error;
        if (owner != null) owner.SetWorldMessage(Status);
    }

    void OnClose(WebSocketCloseCode code)
    {
        Status = "Déconnecté du serveur coop.";
        foreach (string id in new List<string>(remotes.Keys)) RemoveRemote(id);
        if (owner != null) owner.SetWorldMessage(Status);
    }

    public async void Disconnect()
    {
        if (socket == null) return;
        try { await socket.Close(); }
        catch (Exception) { }
        socket = null;
        foreach (string id in new List<string>(remotes.Keys)) RemoveRemote(id);
        Status = "Mode solo";
        if (owner != null) owner.SetWorldMessage(Status);
    }

    void OnDestroy()
    {
        if (socket != null) socket.Close();
    }
}
