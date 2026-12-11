using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;
using System.Collections.Generic;

public class WarworldBootstrap : MonoBehaviour
{
    Material groundMat, wallMat, accentMat;
    Transform player;
    CharacterController controller;
    Camera cam;
    Text status;
    Vector2 moveInput, lookInput;
    float yaw, pitch = 12f, fireCooldown;
    bool firing, jumpQueued;
    string modeName = "REAL WORLD";
    readonly List<GameObject> targets = new List<GameObject>();

    void Start()
    {
        Application.targetFrameRate = 60;
        Screen.orientation = ScreenOrientation.LandscapeLeft;
        groundMat = MakeMat(new Color(.19f,.22f,.19f));
        wallMat = MakeMat(new Color(.38f,.4f,.42f));
        accentMat = MakeMat(new Color(.9f,.48f,.12f));
        BuildWorld();
        BuildPlayer();
        BuildUI();
    }

    Material MakeMat(Color c) { var m = new Material(Shader.Find("Standard")); m.color=c; return m; }

    void BuildWorld()
    {
        var floor = GameObject.CreatePrimitive(PrimitiveType.Plane);
        floor.name="WARWORLD Ground"; floor.transform.localScale=new Vector3(12,1,12); floor.GetComponent<Renderer>().material=groundMat;
        for(int x=-5;x<=5;x++) for(int z=-5;z<=5;z++)
        {
            if(Mathf.Abs(x)<2 && Mathf.Abs(z)<2) continue;
            if((x+z)%2==0) continue;
            var b=GameObject.CreatePrimitive(PrimitiveType.Cube);
            b.name="City building"; b.transform.position=new Vector3(x*7,Random.Range(2f,5f),z*7);
            b.transform.localScale=new Vector3(Random.Range(3f,5f),Random.Range(4f,10f),Random.Range(3f,5f));
            b.GetComponent<Renderer>().material=wallMat;
        }
        for(int i=0;i<8;i++)
        {
            var enemy=GameObject.CreatePrimitive(PrimitiveType.Capsule);
            enemy.name="Training target"; enemy.transform.position=new Vector3(Random.Range(-18,18),1,Random.Range(12,28));
            enemy.GetComponent<Renderer>().material=accentMat; targets.Add(enemy);
        }
        var light= new GameObject("Sun").AddComponent<Light>(); light.type=LightType.Directional; light.intensity=1.15f; light.transform.rotation=Quaternion.Euler(50,-30,0);
    }

    void BuildPlayer()
    {
        var p=new GameObject("WARWORLD Player"); p.transform.position=new Vector3(0,1,0);
        controller=p.AddComponent<CharacterController>(); controller.height=1.8f; controller.radius=.35f; controller.center=new Vector3(0,.9f,0);
        player=p.transform;
        var c=new GameObject("FPS Camera"); c.transform.SetParent(player); c.transform.localPosition=new Vector3(0,1.55f,0);
        cam=c.AddComponent<Camera>(); cam.fieldOfView=78; cam.tag="MainCamera";
        yaw=player.eulerAngles.y;
    }

    void BuildUI()
    {
        var canvasObj=new GameObject("WARWORLD Mobile HUD",typeof(Canvas),typeof(CanvasScaler),typeof(GraphicRaycaster));
        var canvas=canvasObj.GetComponent<Canvas>(); canvas.renderMode=RenderMode.ScreenSpaceOverlay;
        var scaler=canvasObj.GetComponent<CanvasScaler>(); scaler.uiScaleMode=CanvasScaler.ScaleMode.ScaleWithScreenSize; scaler.referenceResolution=new Vector2(1920,1080);
        if(FindObjectOfType<EventSystem>()==null) new GameObject("EventSystem",typeof(EventSystem),typeof(StandaloneInputModule));
        status=AddText(canvas.transform,"WARWORLD  |  "+modeName+"  |  ÉLIMINATIONS : 0",30,new Vector2(.5f,.95f),new Vector2(.8f,.08f));
        AddButton(canvas.transform,"REAL WORLD",new Vector2(.17f,.91f),()=>SetMode("REAL WORLD"));
        AddButton(canvas.transform,"CRÉATIF",new Vector2(.29f,.91f),()=>SetMode("CRÉATIF"));
        AddButton(canvas.transform,"PARCOURS",new Vector2(.41f,.91f),()=>SetMode("PARCOURS"));
        AddStick(canvas.transform);
        AddButton(canvas.transform,"TIR",new Vector2(.88f,.30f),()=>Fire());
        AddButton(canvas.transform,"SAUT",new Vector2(.77f,.18f),()=>jumpQueued=true);
        AddButton(canvas.transform,"SPRINT",new Vector2(.88f,.13f),()=>moveInput=Vector2.ClampMagnitude(moveInput*1.6f,1));
        AddLookArea(canvas.transform);
    }

    Text AddText(Transform root,string value,int size,Vector2 anchor,Vector2 dimensions)
    {
        var go=new GameObject("HUD Text",typeof(RectTransform),typeof(Text)); go.transform.SetParent(root,false);
        var rt=go.GetComponent<RectTransform>(); rt.anchorMin=anchor; rt.anchorMax=anchor; rt.sizeDelta=new Vector2(900,90); rt.anchoredPosition=Vector2.zero;
        var t=go.GetComponent<Text>(); t.text=value; t.font=Resources.GetBuiltinResource<Font>("Arial.ttf"); t.fontSize=size; t.alignment=TextAnchor.MiddleCenter; t.color=Color.white; return t;
    }

    void AddButton(Transform root,string label,Vector2 anchor,UnityEngine.Events.UnityAction action)
    {
        var go=new GameObject(label,typeof(RectTransform),typeof(Image),typeof(Button)); go.transform.SetParent(root,false);
        var rt=go.GetComponent<RectTransform>(); rt.anchorMin=anchor; rt.anchorMax=anchor; rt.sizeDelta=new Vector2(180,82);
        var img=go.GetComponent<Image>(); img.color=new Color(.08f,.1f,.13f,.82f);
        var b=go.GetComponent<Button>(); b.onClick.AddListener(action);
        var txt=AddText(go.transform,label,22,new Vector2(.5f,.5f),Vector2.one); txt.rectTransform.sizeDelta=rt.sizeDelta;
    }

    void AddStick(Transform root)
    {
        var go=new GameObject("Joystick",typeof(RectTransform),typeof(Image),typeof(JoyStick)); go.transform.SetParent(root,false);
        var rt=go.GetComponent<RectTransform>(); rt.anchorMin=new Vector2(.13f,.25f); rt.anchorMax=rt.anchorMin; rt.sizeDelta=new Vector2(230,230);
        go.GetComponent<Image>().color=new Color(.7f,.7f,.7f,.2f); go.GetComponent<JoyStick>().Init(this);
    }

    void AddLookArea(Transform root)
    {
        var go=new GameObject("Look Area",typeof(RectTransform),typeof(Image),typeof(EventTrigger)); go.transform.SetParent(root,false);
        var rt=go.GetComponent<RectTransform>(); rt.anchorMin=new Vector2(.53f,.28f); rt.anchorMax=new Vector2(.96f,.83f); rt.offsetMin=Vector2.zero; rt.offsetMax=Vector2.zero;
        go.GetComponent<Image>().color=new Color(1,1,1,.001f);
        var trigger=go.GetComponent<EventTrigger>(); trigger.triggers=new List<EventTrigger.Entry>();
        var entry=new EventTrigger.Entry{eventID=EventTriggerType.Drag}; entry.callback.AddListener(d=>{var e=(PointerEventData)d; yaw+=e.delta.x*.12f; pitch=Mathf.Clamp(pitch-e.delta.y*.1f,-55,65);}); trigger.triggers.Add(entry);
    }

    public void SetMove(Vector2 v){moveInput=Vector2.ClampMagnitude(v,1);}
    void SetMode(string value){modeName=value; if(status) status.text="WARWORLD  |  "+modeName+"  |  ZONE D'ENTRAÎNEMENT";}

    void Update()
    {
        if(player==null)return;
        player.rotation=Quaternion.Euler(0,yaw,0); cam.transform.localRotation=Quaternion.Euler(pitch,0,0);
        Vector3 move=(player.forward*moveInput.y+player.right*moveInput.x)*6f;
        if(controller.isGrounded && jumpQueued) move.y=6f; else move.y=-12f;
        controller.Move(move*Time.deltaTime); jumpQueued=false;
        if(firing && Time.time>fireCooldown){fireCooldown=Time.time+.22f; Fire();}
    }

    void Fire()
    {
        if(cam==null)return;
        if(Physics.Raycast(cam.transform.position,cam.transform.forward,out RaycastHit hit,90f))
        {
            var target=hit.collider.gameObject;
            if(targets.Contains(target)){targets.Remove(target); Destroy(target); if(status) status.text="WARWORLD  |  "+modeName+"  |  CIBLE TOUCHÉE";}
        }
    }

    public class JoyStick : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        WarworldBootstrap owner; RectTransform rect;
        public void Init(WarworldBootstrap o){owner=o;rect=GetComponent<RectTransform>();}
        public void OnPointerDown(PointerEventData e){OnDrag(e);}
        public void OnDrag(PointerEventData e){if(RectTransformUtility.ScreenPointToLocalPointInRectangle(rect,e.position,e.pressEventCamera,out var p)) owner.SetMove(new Vector2(p.x/115f,p.y/115f));}
        public void OnPointerUp(PointerEventData e){owner.SetMove(Vector2.zero);}
    }
}
