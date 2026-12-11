using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;

public class WarworldBootstrap : MonoBehaviour
{
    enum Mode { RealWorld, Creative, Parkour, Arena }

    [Header("Runtime")]
    Material groundMat, roadMat, buildingMat, trimMat, enemyMat, bossMat, playerWeaponMat, checkpointMat, buildMat;
    Transform player;
    CharacterController controller;
    Camera cam;
    GameObject viewWeapon;
    GameObject vehicle;
    Rigidbody vehicleBody;
    bool drivingVehicle;
    Canvas canvas;
    GameObject worldRoot;
    WarworldOnline online;
    WarworldNetwork network;
    InputField emailField, passwordField;
    Text accountStatusText;
    Text statusText, objectiveText, healthText, ammoText, creditsText, hintText;
    GameObject modal;
    readonly List<WarworldEnemy> enemies = new List<WarworldEnemy>();
    readonly List<GameObject> buildObjects = new List<GameObject>();
    readonly List<GameObject> courseObjects = new List<GameObject>();
    readonly List<Vector3> checkpoints = new List<Vector3>();

    Mode mode = Mode.RealWorld;
    Vector2 moveInput;
    float yaw, pitch = 8f, verticalSpeed, nextShot, hudTimer, parkourTimer;
    int health = 100, ammo = 30, reserveAmmo = 150, medkits = 2;
    int killsThisWave, wave = 1, missionKills, checkpointIndex;
    int weaponIndex;
    bool sprint, crouched, paused, parkourFinished, arenaAlive = true;
    float lookSensitivity = .12f;
    string missionTitle = "Sécurise la zone";
    Vector3 spawnPoint = new Vector3(0, 1, 0);

    const int ClipSize = 30;
    public float CameraPitch => pitch;
    public int ServerWeaponIndex => weaponIndex == 1 ? 2 : 0;

    void Start()
    {
        Application.targetFrameRate = 60;
        Application.runInBackground = true;
        QualitySettings.vSyncCount = 0;
        Screen.orientation = ScreenOrientation.LandscapeLeft;
        WarworldProfile.Load();
        groundMat = MakeMat(new Color(.22f,.24f,.22f));
        roadMat = MakeMat(new Color(.09f,.105f,.11f));
        buildingMat = MakeMat(new Color(.37f,.40f,.42f));
        trimMat = MakeMat(new Color(.18f,.22f,.25f));
        enemyMat = MakeMat(new Color(.55f,.13f,.10f));
        bossMat = MakeMat(new Color(.32f,.06f,.08f));
        playerWeaponMat = MakeMat(new Color(.18f,.21f,.23f));
        checkpointMat = MakeMat(new Color(.10f,.85f,.95f));
        buildMat = MakeMat(new Color(.18f,.55f,.78f));
        BuildEnvironment();
        BuildPlayer();
        online = gameObject.AddComponent<WarworldOnline>();
        network = gameObject.AddComponent<WarworldNetwork>();
        network.Init(this,player);
        BuildUI();
        WarworldOsmLoader osmLoader = gameObject.AddComponent<WarworldOsmLoader>();
        osmLoader.Init(this);
        SetMode(Mode.RealWorld);
        RefreshHUD();
    }

    Material MakeMat(Color color)
    {
        Shader shader = Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Universal Render Pipeline/Lit");
        Material material = new Material(shader);
        material.color = color;
        return material;
    }

    GameObject Primitive(PrimitiveType type, string name, Vector3 position, Vector3 scale, Material material, Transform parent = null)
    {
        GameObject item = GameObject.CreatePrimitive(type);
        item.name = name;
        if (parent != null)
        {
            item.transform.SetParent(parent,false);
            item.transform.localPosition = position;
            item.transform.localScale = scale;
        }
        else
        {
            item.transform.position = position;
            item.transform.localScale = scale;
        }
        Renderer renderer = item.GetComponent<Renderer>();
        if (renderer != null && material != null) renderer.sharedMaterial = material;
        return item;
    }

    void BuildEnvironment()
    {
        worldRoot = new GameObject("WARWORLD fallback world");
        Primitive(PrimitiveType.Plane, "WARWORLD terrain", Vector3.zero, new Vector3(60,1,60), groundMat, worldRoot.transform);
        Primitive(PrimitiveType.Cube, "Main avenue", new Vector3(0,.025f,0), new Vector3(13,.05f,600), roadMat, worldRoot.transform);
        Primitive(PrimitiveType.Cube, "Cross street", new Vector3(0,.03f,0), new Vector3(600,.06f,13), roadMat, worldRoot.transform);

        System.Random random = new System.Random(1406);
        for (int x=-4; x<=4; x++)
        for (int z=-4; z<=4; z++)
        {
            if (Mathf.Abs(x) <= 1 && Mathf.Abs(z) <= 1) continue;
            if (Mathf.Abs(x) % 2 == 0 && Mathf.Abs(z) % 2 == 0) continue;
            float px = x * 18f + (float)(random.NextDouble() * 3 - 1.5);
            float pz = z * 18f + (float)(random.NextDouble() * 3 - 1.5);
            float h = 5f + (float)random.NextDouble() * 10f;
            float w = 5f + (float)random.NextDouble() * 3f;
            float d = 5f + (float)random.NextDouble() * 3f;
            Primitive(PrimitiveType.Cube, "City block", new Vector3(px,h*.5f,pz), new Vector3(w,h,d), buildingMat, worldRoot.transform);
            Primitive(PrimitiveType.Cube, "Flat roof", new Vector3(px,h+.10f,pz), new Vector3(w+.2f,.2f,d+.2f), trimMat, worldRoot.transform);
            for (int side=-1; side<=1; side+=2)
            {
                Primitive(PrimitiveType.Cube, "Facade window", new Vector3(px+side*(w*.5f+.012f),h*.63f,pz), new Vector3(.03f,1.1f,1.25f), checkpointMat, worldRoot.transform);
            }
        }

        for (int i=0; i<10; i++)
        {
            float z = -75 + i*16;
            Primitive(PrimitiveType.Cylinder, "Street lamp post", new Vector3(8,.0f,z), new Vector3(.12f,4.7f,.12f), trimMat, worldRoot.transform);
            Primitive(PrimitiveType.Sphere, "Street lamp", new Vector3(8,2.4f,z), new Vector3(.45f,.22f,.45f), checkpointMat, worldRoot.transform);
            Primitive(PrimitiveType.Cylinder, "Street lamp post", new Vector3(-8,.0f,z+8), new Vector3(.12f,4.7f,.12f), trimMat, worldRoot.transform);
        }

        Light sun = new GameObject("WARWORLD Sun").AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.intensity = 1.15f;
        sun.transform.rotation = Quaternion.Euler(48,-32,0);
        RenderSettings.ambientLight = new Color(.53f,.56f,.60f);
    }

    void BuildPlayer()
    {
        GameObject root = new GameObject("WARWORLD Player");
        root.transform.position = spawnPoint;
        controller = root.AddComponent<CharacterController>();
        controller.height = 1.8f;
        controller.radius = .36f;
        controller.center = new Vector3(0,.9f,0);
        player = root.transform;

        GameObject cameraObject = new GameObject("FPS Camera");
        cameraObject.transform.SetParent(player, false);
        cameraObject.transform.localPosition = new Vector3(0,1.55f,0);
        cam = cameraObject.AddComponent<Camera>();
        cam.fieldOfView = 78;
        cam.nearClipPlane = .05f;
        cam.tag = "MainCamera";

        viewWeapon = Primitive(PrimitiveType.Cube, "View weapon", new Vector3(.32f,-.27f,.62f), new Vector3(.16f,.16f,.72f), playerWeaponMat, cam.transform);
        GameObject barrel = Primitive(PrimitiveType.Cube, "Weapon barrel", new Vector3(.32f,-.22f,1.0f), new Vector3(.055f,.055f,.42f), trimMat, cam.transform);
        Collider weaponCollider = viewWeapon.GetComponent<Collider>();
        if (weaponCollider != null) weaponCollider.enabled = false;
        Collider barrelCollider = barrel.GetComponent<Collider>();
        if (barrelCollider != null) barrelCollider.enabled = false;
        ApplyWeaponSkin();
    }

    void BuildUI()
    {
        GameObject canvasObject = new GameObject("WARWORLD Mobile HUD", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
        canvas = canvasObject.GetComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        CanvasScaler scaler = canvasObject.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1920,1080);
        scaler.matchWidthOrHeight = .5f;

        if (FindObjectOfType<EventSystem>() == null)
            new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule));

        statusText = AddText(canvas.transform,"WARWORLD · REAL WORLD",30,new Vector2(.5f,.885f),new Vector2(900,60),TextAnchor.MiddleCenter);
        objectiveText = AddText(canvas.transform,"Mission : sécurise la zone",24,new Vector2(.5f,.825f),new Vector2(900,54),TextAnchor.MiddleCenter);
        healthText = AddText(canvas.transform,"PV 100",24,new Vector2(.10f,.08f),new Vector2(270,60),TextAnchor.MiddleLeft);
        ammoText = AddText(canvas.transform,"30 / 150",24,new Vector2(.90f,.08f),new Vector2(300,60),TextAnchor.MiddleRight);
        creditsText = AddText(canvas.transform,"500 crédits",20,new Vector2(.50f,.08f),new Vector2(300,54),TextAnchor.MiddleCenter);
        hintText = AddText(canvas.transform,"Joystick gauche · glisse à droite pour viser",18,new Vector2(.5f,.03f),new Vector2(780,42),TextAnchor.MiddleCenter);
        AddText(canvas.transform,"© OpenStreetMap contributors",15,new Vector2(.015f,.015f),new Vector2(360,34),TextAnchor.MiddleLeft);

        AddButton(canvas.transform,"REAL WORLD",new Vector2(.12f,.965f),new Vector2(190,66),()=>SetMode(Mode.RealWorld));
        AddButton(canvas.transform,"CRÉATIF",new Vector2(.25f,.965f),new Vector2(160,66),()=>SetMode(Mode.Creative));
        AddButton(canvas.transform,"PARCOURS",new Vector2(.37f,.965f),new Vector2(170,66),()=>SetMode(Mode.Parkour));
        AddButton(canvas.transform,"ATELIER",new Vector2(.47f,.965f),new Vector2(150,66),OpenShop);
        AddButton(canvas.transform,"PAUSE",new Vector2(.57f,.965f),new Vector2(130,66),OpenPause);
        AddButton(canvas.transform,"PROFIL",new Vector2(.68f,.965f),new Vector2(140,66),OpenProfile);
        AddButton(canvas.transform,"EN LIGNE",new Vector2(.79f,.965f),new Vector2(150,66),OpenOnlineAccount);

        AddStick(canvas.transform);
        AddLookArea(canvas.transform);
        AddButton(canvas.transform,"TIR",new Vector2(.89f,.30f),new Vector2(150,96),Fire);
        AddButton(canvas.transform,"SAUT",new Vector2(.76f,.19f),new Vector2(125,72),Jump);
        AddButton(canvas.transform,"SPRINT",new Vector2(.88f,.15f),new Vector2(135,64),ToggleSprint);
        AddButton(canvas.transform,"ACCROUPI",new Vector2(.66f,.11f),new Vector2(150,62),ToggleCrouch);
        AddButton(canvas.transform,"RECHARGER",new Vector2(.89f,.43f),new Vector2(165,64),Reload);
        AddButton(canvas.transform,"ARME",new Vector2(.77f,.43f),new Vector2(125,64),SwitchWeapon);
        AddButton(canvas.transform,"SOIN",new Vector2(.89f,.55f),new Vector2(125,60),UseMedkit);
        AddButton(canvas.transform,"POSER",new Vector2(.11f,.12f),new Vector2(125,58),PlaceBuild);
        AddButton(canvas.transform,"RETIRER",new Vector2(.23f,.12f),new Vector2(130,58),RemoveBuild);
        AddButton(canvas.transform,"COOP",new Vector2(.40f,.12f),new Vector2(145,58),ToggleCoop);
        AddButton(canvas.transform,"ARÈNE",new Vector2(.53f,.12f),new Vector2(145,58),StartArena);
        AddButton(canvas.transform,"VOITURE",new Vector2(.67f,.12f),new Vector2(145,58),ToggleVehicle);
    }

    Text AddText(Transform root, string value, int size, Vector2 anchor, Vector2 dimensions, TextAnchor alignment)
    {
        GameObject go = new GameObject("HUD Text",typeof(RectTransform),typeof(Text));
        go.transform.SetParent(root,false);
        RectTransform rect = go.GetComponent<RectTransform>();
        rect.anchorMin = anchor;
        rect.anchorMax = anchor;
        rect.sizeDelta = dimensions;
        rect.anchoredPosition = Vector2.zero;
        Text text = go.GetComponent<Text>();
        text.font = Resources.GetBuiltinResource<Font>("Arial.ttf");
        text.fontSize = size;
        text.alignment = alignment;
        text.color = Color.white;
        text.raycastTarget = false;
        text.horizontalOverflow = HorizontalWrapMode.Overflow;
        text.verticalOverflow = VerticalWrapMode.Overflow;
        return text;
    }

    void AddButton(Transform root, string label, Vector2 anchor, Vector2 size, UnityEngine.Events.UnityAction action)
    {
        GameObject go = new GameObject(label,typeof(RectTransform),typeof(Image),typeof(Button));
        go.transform.SetParent(root,false);
        RectTransform rect = go.GetComponent<RectTransform>();
        rect.anchorMin = anchor;
        rect.anchorMax = anchor;
        rect.sizeDelta = size;
        Image image = go.GetComponent<Image>();
        image.color = new Color(.045f,.075f,.10f,.86f);
        Button button = go.GetComponent<Button>();
        button.onClick.AddListener(action);
        Text labelText = AddText(go.transform,label,20,new Vector2(.5f,.5f),size,TextAnchor.MiddleCenter);
        labelText.color = new Color(1f,.88f,.66f);
    }

    void AddStick(Transform root)
    {
        GameObject stick = new GameObject("Movement joystick",typeof(RectTransform),typeof(Image),typeof(WarworldMobileJoystick));
        stick.transform.SetParent(root,false);
        RectTransform rect = stick.GetComponent<RectTransform>();
        rect.anchorMin = new Vector2(.13f,.28f);
        rect.anchorMax = rect.anchorMin;
        rect.sizeDelta = new Vector2(235,235);
        stick.GetComponent<Image>().color = new Color(.65f,.72f,.76f,.20f);
        stick.GetComponent<WarworldMobileJoystick>().Init(this);
    }

    void AddLookArea(Transform root)
    {
        GameObject area = new GameObject("Look touch area",typeof(RectTransform),typeof(Image),typeof(WarworldMobileLook));
        area.transform.SetParent(root,false);
        RectTransform rect = area.GetComponent<RectTransform>();
        rect.anchorMin = new Vector2(.51f,.28f);
        rect.anchorMax = new Vector2(.97f,.84f);
        rect.offsetMin = Vector2.zero;
        rect.offsetMax = Vector2.zero;
        Image image = area.GetComponent<Image>();
        image.color = new Color(1,1,1,.002f);
        image.raycastTarget = true;
        area.GetComponent<WarworldMobileLook>().Init(this);
    }

    public void SetMove(Vector2 value) { moveInput = Vector2.ClampMagnitude(value,1); }

    public void ReplaceWorldRoot(GameObject replacement)
    {
        if (replacement == null) return;
        GameObject old = worldRoot;
        worldRoot = replacement;
        if (old != null) Destroy(old);
    }

    public void SetWorldMessage(string message)
    {
        if (hintText != null) hintText.text = message;
    }
    public void Look(Vector2 delta)
    {
        if (paused) return;
        if (drivingVehicle && vehicle != null)
        {
            vehicle.transform.Rotate(0,delta.x*lookSensitivity,0,Space.World);
            yaw = vehicle.transform.eulerAngles.y;
            pitch = Mathf.Clamp(pitch-delta.y*lookSensitivity*.6f,5,38);
            return;
        }
        yaw += delta.x * lookSensitivity;
        pitch = Mathf.Clamp(pitch - delta.y * lookSensitivity * .8f,-65,70);
    }

    void Update()
    {
        if (paused || player == null) return;
        HandleKeyboard();
        MovePlayer();
        if (mode == Mode.Parkour) UpdateParkour();
        hudTimer += Time.unscaledDeltaTime;
        if (hudTimer >= .25f) { hudTimer = 0; RefreshHUD(); }
    }

    void HandleKeyboard()
    {
        if (Input.GetKeyDown(KeyCode.Space)) Jump();
        if (Input.GetKeyDown(KeyCode.R)) Reload();
        if (Input.GetKeyDown(KeyCode.LeftShift)) sprint = !sprint;
        if (Input.GetKeyDown(KeyCode.C)) ToggleCrouch();
        if (Input.GetMouseButtonDown(0)) Fire();
        if (Input.GetKeyDown(KeyCode.Alpha1)) SetMode(Mode.RealWorld);
        if (Input.GetKeyDown(KeyCode.Alpha2)) SetMode(Mode.Creative);
        if (Input.GetKeyDown(KeyCode.Alpha3)) SetMode(Mode.Parkour);
        if (Input.GetKeyDown(KeyCode.Alpha4)) StartArena();
    }

    void MovePlayer()
    {
        if (drivingVehicle)
        {
            if (vehicle != null) cam.transform.localRotation = Quaternion.Euler(pitch,0,0);
            return;
        }
        if (mode == Mode.Arena && !arenaAlive) return;
        player.rotation = Quaternion.Euler(0,yaw,0);
        cam.transform.localRotation = Quaternion.Euler(pitch,0,0);
        Vector2 input = moveInput;
        if (Input.GetKey(KeyCode.W)) input.y = 1;
        if (Input.GetKey(KeyCode.S)) input.y = -1;
        if (Input.GetKey(KeyCode.A)) input.x = -1;
        if (Input.GetKey(KeyCode.D)) input.x = 1;
        input = Vector2.ClampMagnitude(input,1);

        float speed = crouched ? 2.2f : (sprint ? 9f : 5.7f);
        Vector3 horizontal = (player.forward * input.y + player.right * input.x) * speed;
        if (controller.isGrounded)
        {
            if (verticalSpeed < 0) verticalSpeed = -2f;
        }
        else verticalSpeed -= 22f * Time.deltaTime;

        controller.Move((horizontal + Vector3.up * verticalSpeed) * Time.deltaTime);
    }

    void Jump()
    {
        if (paused || drivingVehicle) return;
        if (controller != null && controller.isGrounded) verticalSpeed = 8f;
    }

    void ToggleSprint() { sprint = !sprint; hintText.text = sprint ? "Sprint activé" : "Sprint désactivé"; }
    void ToggleCrouch()
    {
        if (drivingVehicle) return;
        crouched = !crouched;
        controller.height = crouched ? 1.15f : 1.8f;
        controller.center = new Vector3(0,controller.height*.5f,0);
        cam.transform.localPosition = new Vector3(0,crouched?1.0f:1.55f,0);
        hintText.text = crouched ? "Accroupi · touche C pour se relever" : "Position debout";
    }

    void ToggleCoop()
    {
        if (network == null) return;
        if (network.IsConnected) network.Disconnect();
        else network.Connect("salon");
    }


    void ToggleVehicle()
    {
        if (paused || mode == Mode.Arena) return;
        if (drivingVehicle) { ExitVehicle(); return; }
        if (vehicle == null) CreateVehicle();
        if (vehicle == null) return;
        controller.enabled = false;
        player.SetParent(vehicle.transform,false);
        player.localPosition = new Vector3(0,.72f,-.25f);
        player.localRotation = Quaternion.identity;
        cam.transform.SetParent(vehicle.transform,false);
        cam.transform.localPosition = new Vector3(0,3.0f,-6.5f);
        yaw = vehicle.transform.eulerAngles.y;
        pitch = 17f;
        cam.transform.localRotation = Quaternion.Euler(pitch,0,0);
        viewWeapon.SetActive(false);
        drivingVehicle = true;
        hintText.text = "Conduite · joystick pour avancer et tourner · VOITURE pour sortir";
    }

    void CreateVehicle()
    {
        Vector3 position = player.position + player.forward * 3f;
        position.y = .05f;
        vehicle = new GameObject("WARWORLD 4x4");
        vehicle.transform.position = position;
        vehicle.transform.rotation = Quaternion.Euler(0,yaw,0);

        vehicleBody = vehicle.AddComponent<Rigidbody>();
        vehicleBody.mass = 1250f;
        vehicleBody.drag = 1.4f;
        vehicleBody.angularDrag = 3.2f;
        vehicleBody.interpolation = RigidbodyInterpolation.Interpolate;
        vehicleBody.collisionDetectionMode = CollisionDetectionMode.Continuous;
        vehicleBody.centerOfMass = new Vector3(0,-.28f,0);

        BoxCollider chassisCollider = vehicle.AddComponent<BoxCollider>();
        chassisCollider.center = new Vector3(0,.65f,0);
        chassisCollider.size = new Vector3(2.1f,1.25f,4.0f);

        Material carPaint = MakeMat(new Color(.12f,.20f,.28f));
        Material glass = MakeMat(new Color(.12f,.30f,.39f));
        Material rubber = MakeMat(new Color(.035f,.04f,.045f));
        Material lights = MakeMat(new Color(.9f,.76f,.40f));

        GameObject chassis = Primitive(PrimitiveType.Cube,"4x4 body",new Vector3(0,.65f,0),new Vector3(2.1f,.72f,4.0f),carPaint,vehicle.transform);
        Collider cc=chassis.GetComponent<Collider>(); if(cc!=null) cc.enabled=false;
        GameObject cabin = Primitive(PrimitiveType.Cube,"4x4 cabin",new Vector3(0,1.28f,-.15f),new Vector3(1.65f,.82f,1.9f),glass,vehicle.transform);
        Collider cb=cabin.GetComponent<Collider>(); if(cb!=null) cb.enabled=false;
        Primitive(PrimitiveType.Cube,"Front bumper",new Vector3(0,.38f,2.06f),new Vector3(2.18f,.22f,.18f),trimMat,vehicle.transform);
        Primitive(PrimitiveType.Cube,"Rear bumper",new Vector3(0,.38f,-2.06f),new Vector3(2.18f,.22f,.18f),trimMat,vehicle.transform);
        for(int side=-1;side<=1;side+=2)
        for(int axle=-1;axle<=1;axle+=2)
        {
            GameObject wheel=Primitive(PrimitiveType.Cylinder,"4x4 tyre",new Vector3(side*1.04f,.36f,axle*1.28f),new Vector3(.72f,.35f,.72f),rubber,vehicle.transform);
            wheel.transform.localRotation=Quaternion.Euler(0,0,90);
            Collider wc=wheel.GetComponent<Collider>(); if(wc!=null) wc.enabled=false;
        }
        Primitive(PrimitiveType.Cube,"Left headlight",new Vector3(-.72f,.80f,2.02f),new Vector3(.36f,.20f,.06f),lights,vehicle.transform);
        Primitive(PrimitiveType.Cube,"Right headlight",new Vector3(.72f,.80f,2.02f),new Vector3(.36f,.20f,.06f),lights,vehicle.transform);
    }

    void ExitVehicle()
    {
        if (!drivingVehicle) return;
        Vector3 exitPosition = vehicle != null
            ? vehicle.transform.position + vehicle.transform.right*2.4f + Vector3.up*.25f
            : spawnPoint;
        Quaternion exitRotation = vehicle != null ? vehicle.transform.rotation : Quaternion.identity;
        player.SetParent(null,true);
        controller.enabled = false;
        player.position = new Vector3(exitPosition.x,Mathf.Max(1f,exitPosition.y),exitPosition.z);
        player.rotation = exitRotation;
        controller.enabled = true;
        cam.transform.SetParent(player,false);
        cam.transform.localPosition = new Vector3(0,1.55f,0);
        pitch = 8f;
        yaw = player.eulerAngles.y;
        cam.transform.localRotation = Quaternion.Euler(pitch,0,0);
        viewWeapon.SetActive(true);
        drivingVehicle = false;
        hintText.text = "Tu es sorti du véhicule.";
    }

    void FixedUpdate()
    {
        if (!drivingVehicle || vehicleBody == null || paused) return;
        Vector2 input = moveInput;
        if (Input.GetKey(KeyCode.W)) input.y = 1;
        if (Input.GetKey(KeyCode.S)) input.y = -1;
        if (Input.GetKey(KeyCode.A)) input.x = -1;
        if (Input.GetKey(KeyCode.D)) input.x = 1;
        input = Vector2.ClampMagnitude(input,1);
        float speed = input.y >= 0 ? 13f : 6f;
        Vector3 desiredVelocity = vehicle.transform.forward * (input.y*speed);
        Vector3 current = vehicleBody.velocity;
        vehicleBody.velocity = new Vector3(
            Mathf.Lerp(current.x,desiredVelocity.x,.12f),
            current.y,
            Mathf.Lerp(current.z,desiredVelocity.z,.12f)
        );
        float steering = input.x * Mathf.Clamp01(Mathf.Abs(input.y)+.25f) * 62f;
        vehicleBody.MoveRotation(vehicleBody.rotation*Quaternion.Euler(0,steering*Time.fixedDeltaTime,0));
    }

    void Fire()
    {
        if (paused || drivingVehicle || mode == Mode.Creative) return;
        float interval = mode == Mode.Arena && weaponIndex == 1 ? .95f : (weaponIndex == 1 ? .75f : .16f);
        if (Time.time < nextShot) return;
        if (ammo <= 0) { hintText.text = "Chargeur vide · recharge"; return; }
        nextShot = Time.time + interval;
        ammo--;
        if (mode == Mode.Arena)
        {
            Vector3 direction = cam.transform.forward;
            network.SendArenaShot(ServerWeaponIndex,direction.x,direction.y,direction.z);
        }
        else if (Physics.Raycast(cam.transform.position,cam.transform.forward,out RaycastHit hit,120f))
        {
            WarworldEnemy enemy = hit.collider.GetComponent<WarworldEnemy>();
            if (enemy != null) enemy.ApplyDamage(weaponIndex == 1 ? 130 : 34);
        }
        RefreshHUD();
    }

    void Reload()
    {
        if (ammo >= ClipSize || reserveAmmo <= 0) return;
        int amount = Mathf.Min(ClipSize - ammo,reserveAmmo);
        ammo += amount;
        reserveAmmo -= amount;
        RefreshHUD();
    }

    void SwitchWeapon()
    {
        weaponIndex = 1 - weaponIndex;
        ammo = weaponIndex == 0 ? 30 : 5;
        reserveAmmo = weaponIndex == 0 ? 150 : 25;
        hintText.text = weaponIndex == 0 ? "Fusil d'assaut équipé" : "Fusil de précision équipé";
        viewWeapon.transform.localScale = weaponIndex == 0 ? new Vector3(.16f,.16f,.72f) : new Vector3(.22f,.20f,1.0f);
        RefreshHUD();
    }

    void UseMedkit()
    {
        if (medkits <= 0 || health >= 100) { hintText.text = "Aucun soin disponible"; return; }
        medkits--;
        health = Mathf.Min(100,health+45);
        RefreshHUD();
    }

    public void PlayerTakeDamage(int amount)
    {
        if (paused || mode == Mode.Arena) return;
        health = Mathf.Max(0,health-Mathf.Max(1,amount));
        if (health == 0)
        {
            if (drivingVehicle) ExitVehicle();
            health = 100;
            player.position = spawnPoint;
            medkits = Mathf.Max(0,medkits-1);
            hintText.text = "Réapparition · soigne-toi et reprends le combat";
        }
        RefreshHUD();
    }

    public void EnemyEliminated(WarworldEnemy enemy, GameObject target)
    {
        enemies.Remove(enemy);
        WarworldProfile.AddKill();
        WarworldProfile.AddXP(25);
        WarworldProfile.AddCredits(15);
        if (online != null) online.RequestSync(WarworldProfile.Credits,WarworldProfile.XP,WarworldProfile.Kills,WarworldProfile.BestWave);
        killsThisWave++;
        missionKills++;
        if (missionKills >= 10)
        {
            missionKills = 0;
            WarworldProfile.AddXP(100);
            WarworldProfile.AddCredits(100);
            hintText.text = "Mission accomplie : +100 crédits · +100 XP";
        }
        if (mode == Mode.RealWorld && enemies.Count == 0)
        {
            int required = 5 + wave * 2;
            if (killsThisWave >= required)
            {
                wave++;
                killsThisWave = 0;
                WarworldProfile.SetBestWave(wave);
                WarworldProfile.AddCredits(100 + wave*10);
                WarworldProfile.AddXP(75);
                missionTitle = "Vague " + wave + " · défends la zone";
                hintText.text = "Vague terminée · bonus de crédits et XP";
            }
            SpawnWave();
        }
        RefreshHUD();
    }

    void SpawnWave()
    {
        int count = 5 + Mathf.Min(wave*2,15);
        for (int i=0; i<count; i++)
        {
            float angle = (i/(float)count)*Mathf.PI*2f;
            float radius = 18f + (i%3)*3f;
            Vector3 position = player.position + new Vector3(Mathf.Cos(angle)*radius,1,Mathf.Sin(angle)*radius);
            bool boss = wave % 5 == 0 && i == count-1;
            GameObject enemy = Primitive(PrimitiveType.Capsule,boss?"Boss":"Enemy",position,boss?new Vector3(1.7f,2.4f,1.7f):new Vector3(.9f,1.8f,.9f),boss?bossMat:enemyMat);
            WarworldEnemy ai = enemy.AddComponent<WarworldEnemy>();
            ai.Init(this,player,boss);
            enemies.Add(ai);
        }
        objectiveText.text = "VAGUE " + wave + " · élimine les ennemis (" + count + ")";
    }

    void ClearEnemies()
    {
        foreach (WarworldEnemy enemy in enemies)
            if (enemy != null) Destroy(enemy.gameObject);
        enemies.Clear();
    }

    void SetMode(Mode next)
    {
        if (player == null) return;
        if (drivingVehicle) ExitVehicle();
        CloseModal();
        Time.timeScale = 1;
        paused = false;
        if (network != null && network.IsConnected) network.Disconnect();
        mode = next;
        arenaAlive = true;
        if (next != Mode.Parkour)
        {
            foreach (GameObject item in courseObjects) if (item != null) Destroy(item);
            courseObjects.Clear();
            checkpoints.Clear();
        }
        ClearEnemies();
        player.position = spawnPoint;
        verticalSpeed = 0;
        health = 100;
        sprint = false;
        crouched = false;
        controller.height = 1.8f;
        controller.center = new Vector3(0,.9f,0);
        cam.transform.localPosition = new Vector3(0,1.55f,0);

        if (mode == Mode.RealWorld)
        {
            missionTitle = "Sécurise la zone";
            SpawnWave();
            hintText.text = "Élimine les ennemis · gagne des crédits et de l'XP";
        }
        else if (mode == Mode.Creative)
        {
            missionTitle = "Construis ta base";
            LoadCreativeBuild();
            objectiveText.text = "CRÉATIF · place et sauvegarde tes constructions";
            hintText.text = "Utilise POSER et RETIRER pour construire";
        }
        else if (mode == Mode.Parkour)
        {
            missionTitle = "Parcours chronométré";
            BuildParkourCourse();
            parkourTimer = 0;
            checkpointIndex = 0;
            parkourFinished = false;
            objectiveText.text = "PARCOURS · checkpoint 1/" + checkpoints.Count;
            hintText.text = "Atteins les balises dans l'ordre";
        }
        else
        {
            missionTitle = "Survis aux vagues de l'arène";
            objectiveText.text = "ARÈNE SERVEUR · connexion en cours";
            hintText.text = online != null && online.IsSignedIn
                ? "Arène sécurisée · statistiques sur ton compte"
                : "Mode invité : partie en ligne temporaire";
            network.ConnectArena("salon",online != null && online.IsSignedIn ? online.AccessToken : "");
        }
        statusText.text = "WARWORLD · " + ModeLabel(mode);
        RefreshHUD();
    }

    string ModeLabel(Mode value)
    {
        if (value == Mode.Creative) return "CRÉATIF";
        if (value == Mode.Parkour) return "PARCOURS";
        if (value == Mode.Arena) return "ARÈNE SERVEUR";
        return "REAL WORLD";
    }

    void BuildParkourCourse()
    {
        foreach (GameObject item in courseObjects) if (item != null) Destroy(item);
        courseObjects.Clear();
        checkpoints.Clear();
        Vector3[] points = {
            new Vector3(0,1,9), new Vector3(5,1,18), new Vector3(-5,1,28),
            new Vector3(5,1,38), new Vector3(-4,1,48), new Vector3(0,1,60)
        };
        for (int i=0;i<points.Length;i++)
        {
            Vector3 point = points[i];
            checkpoints.Add(point);
            GameObject gate = Primitive(PrimitiveType.Cylinder,"Parkour checkpoint",point,new Vector3(2.4f,.12f,2.4f),checkpointMat);
            courseObjects.Add(gate);
            GameObject left = Primitive(PrimitiveType.Cube,"Parkour gate",point+new Vector3(-2,1.4f,0),new Vector3(.25f,2.8f,.25f),checkpointMat);
            GameObject right = Primitive(PrimitiveType.Cube,"Parkour gate",point+new Vector3(2,1.4f,0),new Vector3(.25f,2.8f,.25f),checkpointMat);
            GameObject top = Primitive(PrimitiveType.Cube,"Parkour gate",point+new Vector3(0,2.8f,0),new Vector3(4.25f,.25f,.25f),checkpointMat);
            courseObjects.Add(left); courseObjects.Add(right); courseObjects.Add(top);
        }
    }

    void UpdateParkour()
    {
        if (parkourFinished || checkpoints.Count == 0) return;
        parkourTimer += Time.deltaTime;
        if (Vector3.Distance(player.position,checkpoints[checkpointIndex]) < 3.2f)
        {
            checkpointIndex++;
            if (checkpointIndex >= checkpoints.Count)
            {
                parkourFinished = true;
                int reward = Mathf.Max(50,300-(int)parkourTimer*2);
                WarworldProfile.AddCredits(reward);
                WarworldProfile.AddXP(150);
                if (online != null) online.RequestSync(WarworldProfile.Credits,WarworldProfile.XP,WarworldProfile.Kills,WarworldProfile.BestWave);
                objectiveText.text = "PARCOURS TERMINÉ · " + parkourTimer.ToString("0.0") + " s";
                hintText.text = "Bravo · +" + reward + " crédits · recommence pour battre ton temps";
            }
            else
            {
                objectiveText.text = "PARCOURS · checkpoint " + (checkpointIndex+1) + "/" + checkpoints.Count;
            }
        }
        else objectiveText.text = "PARCOURS · " + (checkpointIndex+1) + "/" + checkpoints.Count + " · " + parkourTimer.ToString("0.0") + " s";
    }

    [Serializable] class BuildSave { public Vector3[] positions; }

    void PlaceBuild()
    {
        if (mode != Mode.Creative || paused) { hintText.text = "Disponible en mode Créatif"; return; }
        if (buildObjects.Count >= 100) { hintText.text = "Limite de 100 objets atteinte"; return; }
        Vector3 point = player.position + player.forward * 5f;
        point.y = 1f;
        point.x = Mathf.Round(point.x/2f)*2f;
        point.z = Mathf.Round(point.z/2f)*2f;
        GameObject block = Primitive(PrimitiveType.Cube,"Construction joueur",point,new Vector3(2,2,2),buildMat);
        buildObjects.Add(block);
        SaveCreativeBuild();
    }

    void RemoveBuild()
    {
        if (mode != Mode.Creative || buildObjects.Count == 0) { hintText.text = "Aucun objet à retirer"; return; }
        GameObject last = buildObjects[buildObjects.Count-1];
        buildObjects.RemoveAt(buildObjects.Count-1);
        Destroy(last);
        SaveCreativeBuild();
    }

    void SaveCreativeBuild()
    {
        BuildSave save = new BuildSave();
        List<Vector3> positions = new List<Vector3>();
        foreach (GameObject item in buildObjects) if (item != null) positions.Add(item.transform.position);
        save.positions = positions.ToArray();
        PlayerPrefs.SetString("ww_native_creative",JsonUtility.ToJson(save));
        PlayerPrefs.Save();
    }

    void LoadCreativeBuild()
    {
        foreach (GameObject item in buildObjects) if (item != null) Destroy(item);
        buildObjects.Clear();
        string raw = PlayerPrefs.GetString("ww_native_creative","");
        if (string.IsNullOrEmpty(raw)) return;
        try
        {
            BuildSave save = JsonUtility.FromJson<BuildSave>(raw);
            if (save == null || save.positions == null) return;
            foreach (Vector3 point in save.positions)
            {
                if (buildObjects.Count >= 100) break;
                buildObjects.Add(Primitive(PrimitiveType.Cube,"Construction sauvegardée",point,new Vector3(2,2,2),buildMat));
            }
        }
        catch (Exception) { PlayerPrefs.DeleteKey("ww_native_creative"); }
    }

    void ApplyWeaponSkin()
    {
        int skin = WarworldProfile.EquippedSkin;
        Color[] colors = {
            new Color(.18f,.21f,.23f), new Color(.72f,.52f,.28f),
            new Color(.25f,.36f,.48f), new Color(.18f,.48f,.33f),
            new Color(.70f,.76f,.80f), new Color(.46f,.20f,.22f)
        };
        playerWeaponMat.color = colors[Mathf.Clamp(skin,0,colors.Length-1)];
    }

    void RefreshHUD()
    {
        if (statusText == null) return;
        healthText.text = "PV " + health + " · soins " + medkits;
        ammoText.text = ammo + " / " + reserveAmmo + (weaponIndex==1?" · PRÉCISION":" · ASSAUT");
        creditsText.text = WarworldProfile.Credits.ToString("N0") + " crédits";
        if (mode == Mode.RealWorld)
            objectiveText.text = "VAGUE " + wave + " · " + enemies.Count + " ennemis · " + missionTitle;
        else if (mode == Mode.Creative)
            objectiveText.text = "CRÉATIF · " + buildObjects.Count + "/100 objets · sauvegarde locale";
        else if (mode == Mode.Parkour && !parkourFinished)
            objectiveText.text = "PARCOURS · " + Mathf.Min(checkpointIndex+1,checkpoints.Count) + "/" + checkpoints.Count + " · " + parkourTimer.ToString("0.0") + " s";
        else if (mode == Mode.Arena && network != null)
            objectiveText.text = network.Status;
    }

    void CreateModal(string title, string body)
    {
        CloseModal();
        paused = true;
        Time.timeScale = 0;
        modal = new GameObject("WARWORLD Modal",typeof(RectTransform),typeof(Image));
        modal.transform.SetParent(canvas.transform,false);
        RectTransform rect = modal.GetComponent<RectTransform>();
        rect.anchorMin = Vector2.zero; rect.anchorMax = Vector2.one; rect.offsetMin = Vector2.zero; rect.offsetMax = Vector2.zero;
        modal.GetComponent<Image>().color = new Color(.015f,.025f,.035f,.94f);
        AddText(modal.transform,title,38,new Vector2(.5f,.76f),new Vector2(1050,100),TextAnchor.MiddleCenter);
        AddText(modal.transform,body,23,new Vector2(.5f,.60f),new Vector2(1050,140),TextAnchor.MiddleCenter);
    }

    void AddModalButton(string title, Vector2 anchor, UnityEngine.Events.UnityAction action)
    {
        AddButton(modal.transform,title,anchor,new Vector2(520,62),action);
    }

    void CloseModal()
    {
        if (modal != null) Destroy(modal);
        modal = null;
        paused = false;
        Time.timeScale = 1;
    }

    void OpenPause()
    {
        if (paused) return;
        CreateModal("PAUSE · WARWORLD","Partie mise en pause. Ta progression locale est conservée.");
        AddModalButton("REPRENDRE",new Vector2(.5f,.45f),CloseModal);
        AddModalButton("PARAMÈTRES",new Vector2(.5f,.32f),OpenSettings);
        AddModalButton("RECOMMENCER",new Vector2(.5f,.19f),()=>SetMode(mode));
    }

    void OpenSettings()
    {
        CreateModal("PARAMÈTRES","Réglages appliqués immédiatement sur cet appareil.");
        AddModalButton("QUALITÉ : " + QualitySettings.names[QualitySettings.GetQualityLevel()],new Vector2(.5f,.45f),CycleQuality);
        AddModalButton("SENSIBILITÉ : " + lookSensitivity.ToString("0.00"),new Vector2(.5f,.32f),CycleSensitivity);
        AddModalButton("RETOUR",new Vector2(.5f,.19f),OpenPause);
    }

    void CycleQuality()
    {
        int next = (QualitySettings.GetQualityLevel()+1)%QualitySettings.names.Length;
        QualitySettings.SetQualityLevel(next,true);
        OpenSettings();
    }

    void CycleSensitivity()
    {
        lookSensitivity += .04f;
        if (lookSensitivity > .24f) lookSensitivity = .08f;
        OpenSettings();
    }

    void OpenProfile()
    {
        CreateModal("PROFIL JOUEUR","Niveau " + WarworldProfile.Level + " · " + WarworldProfile.XP + " XP\nÉliminations : " + WarworldProfile.Kills + "\nMeilleure vague : " + WarworldProfile.BestWave + "\nCrédits : " + WarworldProfile.Credits);
        AddModalButton("COMPTE EN LIGNE",new Vector2(.5f,.43f),OpenOnlineAccount);
        AddModalButton("COOP MULTIJOUEUR",new Vector2(.5f,.34f),ToggleCoop);
        AddModalButton("FERMER",new Vector2(.5f,.20f),CloseModal);
    }

    InputField AddInputField(Transform root,string placeholder,Vector2 anchor,bool password)
    {
        GameObject go = new GameObject("Account input",typeof(RectTransform),typeof(Image),typeof(InputField));
        go.transform.SetParent(root,false);
        RectTransform rect = go.GetComponent<RectTransform>();
        rect.anchorMin = anchor; rect.anchorMax = anchor; rect.sizeDelta = new Vector2(680,70);
        Image image = go.GetComponent<Image>(); image.color = new Color(.10f,.13f,.16f,1f);
        InputField input = go.GetComponent<InputField>();
        input.targetGraphic = image;
        input.lineType = InputField.LineType.SingleLine;
        input.contentType = password ? InputField.ContentType.Password : InputField.ContentType.EmailAddress;
        Text value = AddText(go.transform,"",22,new Vector2(.5f,.5f),new Vector2(640,62),TextAnchor.MiddleLeft);
        value.alignment = TextAnchor.MiddleLeft;
        Text hint = AddText(go.transform,placeholder,21,new Vector2(.5f,.5f),new Vector2(640,62),TextAnchor.MiddleLeft);
        hint.color = new Color(.62f,.68f,.72f);
        hint.alignment = TextAnchor.MiddleLeft;
        input.textComponent = value;
        input.placeholder = hint;
        return input;
    }

    void OpenOnlineAccount()
    {
        if (online == null) return;
        if (online.IsSignedIn)
        {
            CreateModal("COMPTE WARWORLD","Connecté. " + online.LastStatus + "\\nLa sauvegarde locale peut être synchronisée sur ton compte.");
            AddModalButton("SYNCHRONISER",new Vector2(.5f,.43f),()=>{online.RequestSync(WarworldProfile.Credits,WarworldProfile.XP,WarworldProfile.Kills,WarworldProfile.BestWave);hintText.text="Synchronisation demandée.";OpenOnlineAccount();});
            AddModalButton("TESTER LE SERVEUR",new Vector2(.5f,.30f),()=>online.CheckServer(message=>{if(accountStatusText!=null)accountStatusText.text=message;hintText.text=message;}));
            AddModalButton("DÉCONNEXION",new Vector2(.5f,.17f),()=>{online.SignOut();OpenOnlineAccount();});
            AddModalButton("FERMER",new Vector2(.5f,.06f),CloseModal);
            accountStatusText = AddText(modal.transform,"",19,new Vector2(.5f,.52f),new Vector2(900,42),TextAnchor.MiddleCenter);
            return;
        }

        CreateModal("COMPTE WARWORLD","Connecte-toi pour tenter de synchroniser ta progression avec le serveur du jeu.");
        emailField = AddInputField(modal.transform,"Adresse e-mail",new Vector2(.5f,.53f),false);
        passwordField = AddInputField(modal.transform,"Mot de passe",new Vector2(.5f,.42f),true);
        accountStatusText = AddText(modal.transform,"Le mode invité reste disponible sans compte.",18,new Vector2(.5f,.34f),new Vector2(1000,48),TextAnchor.MiddleCenter);
        AddModalButton("CONNEXION",new Vector2(.5f,.25f),AccountSignIn);
        AddModalButton("CRÉER UN COMPTE",new Vector2(.5f,.16f),AccountSignUp);
        AddModalButton("FERMER",new Vector2(.5f,.07f),CloseModal);
    }

    void AccountSignIn()
    {
        if (emailField == null || passwordField == null || accountStatusText == null) return;
        accountStatusText.text = "Connexion…";
        online.SignIn(emailField.text,passwordField.text,message=>
        {
            if (message.StartsWith("Connecté",StringComparison.Ordinal))
            {
                passwordField.text = "";
                hintText.text = message;
                CloseModal();
                RefreshHUD();
            }
            else accountStatusText.text = message;
        });
    }

    void AccountSignUp()
    {
        if (emailField == null || passwordField == null || accountStatusText == null) return;
        accountStatusText.text = "Création du compte…";
        online.SignUp(emailField.text,passwordField.text,message=>
        {
            passwordField.text = "";
            accountStatusText.text = message;
        });
    }

    void OpenShop()
    {
        CreateModal("ATELIER · APPARENCES","Dépense tes crédits gagnés en jouant. Les achats sont enregistrés sur cet appareil.");
        string[] names = {"Standard","Désert","Arctique","Forêt","Chrome","Rouge"};
        int[] prices = {0,150,250,350,500,700};
        for (int i=0;i<names.Length;i++)
        {
            int id = i;
            string label = names[i] + (WarworldProfile.OwnsSkin(id) ? " · ÉQUIPER" : " · " + prices[i] + " crédits");
            Vector2 anchor = new Vector2(.5f,.48f-(i*.065f));
            AddModalButton(label,anchor,()=>BuyOrEquipSkin(id,prices[id]));
        }
        AddModalButton("FERMER",new Vector2(.5f,.07f),CloseModal);
    }

    void StartArena()
    {
        SetMode(Mode.Arena);
    }

    public void SetArenaWave(int serverWave)
    {
        wave = Mathf.Max(1,serverWave);
        if (mode == Mode.Arena && objectiveText != null)
            objectiveText.text = "ARÈNE SERVEUR · VAGUE " + wave + " · " + (network != null ? network.Status : "");
    }

    public void ApplyArenaState(float x,float z,float yawRadians,float serverHealth,bool alive)
    {
        if (mode != Mode.Arena || player == null) return;
        Vector3 serverPosition = new Vector3(x,player.position.y,z);
        float correction = Vector2.Distance(new Vector2(player.position.x,player.position.z),new Vector2(x,z));
        if (correction > 2.0f)
            player.position = serverPosition;
        else if (alive)
            player.position = Vector3.Lerp(player.position,serverPosition,0.22f);
        yaw = yawRadians * Mathf.Rad2Deg;
        health = Mathf.Clamp(Mathf.RoundToInt(serverHealth),0,100);
        arenaAlive = alive;
        if (!alive) hintText.text = "ÉLIMINÉ · réapparition automatique par le serveur";
        RefreshHUD();
    }

    public void OnArenaKill(bool boss)
    {
        WarworldProfile.AddKill();
        WarworldProfile.AddXP(boss ? 125 : 25);
        WarworldProfile.AddCredits(boss ? 100 : 15);
        if (online != null && online.IsSignedIn)
            online.RequestSync(WarworldProfile.Credits,WarworldProfile.XP,WarworldProfile.Kills,WarworldProfile.BestWave);
        hintText.text = boss ? "BOSS ÉLIMINÉ · bonus de progression" : "CIBLE ÉLIMINÉE · +15 crédits";
        RefreshHUD();
    }

    public void OnArenaDeath()
    {
        health = 0;
        arenaAlive = false;
        hintText.text = "ÉLIMINÉ · attends la réapparition du serveur";
        RefreshHUD();
    }

    public void OnArenaRespawn(float x,float z)
    {
        if (player == null) return;
        player.position = new Vector3(x,1f,z);
        health = 100;
        arenaAlive = true;
        hintText.text = "RÉAPPARITION · retourne au combat";
        RefreshHUD();
    }

    void BuyOrEquipSkin(int id,int price)
    {
        if (!WarworldProfile.OwnsSkin(id) && !WarworldProfile.BuySkin(id,price))
        {
            hintText.text = "Crédits insuffisants";
            return;
        }
        WarworldProfile.EquipSkin(id);
        ApplyWeaponSkin();
        OpenShop();
    }
}
