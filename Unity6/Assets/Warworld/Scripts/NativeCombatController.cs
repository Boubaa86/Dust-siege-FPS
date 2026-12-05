using UnityEngine;

/// <summary>Local hitscan training weapon; does not contact the online game backend.</summary>
[RequireComponent(typeof(CharacterController))]
public sealed class NativeCombatController : MonoBehaviour
{
    [SerializeField] private int magazineSize = 30;
    [SerializeField] private int damagePerShot = 34;
    [SerializeField] private float range = 120f;
    [SerializeField] private float shotsPerSecond = 6f;
    private Camera aimCamera;
    private int ammunition;
    private float nextShotTime;
    private float hitMarkerUntil;
    private string status = "TRAINING RANGE";

    private void Awake()
    {
        ammunition = magazineSize;
        aimCamera = GetComponentInChildren<Camera>();
        NativeTargetDummy.ResetSession();
    }

    private void Update()
    {
        if (Input.GetKeyDown(KeyCode.R))
            ammunition = magazineSize;

        bool fire = Input.GetMouseButtonDown(0) || Input.GetKeyDown(KeyCode.Space);
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            if (touch.phase == TouchPhase.Began &&
                touch.position.x >= Screen.width * .72f &&
                touch.position.y <= Screen.height * .30f)
                fire = true;
        }

        if (fire) Shoot();
    }

    private void Shoot()
    {
        if (Time.time < nextShotTime) return;
        if (ammunition <= 0)
        {
            status = "EMPTY · PRESS R TO RELOAD";
            return;
        }

        nextShotTime = Time.time + 1f / Mathf.Max(1f, shotsPerSecond);
        ammunition--;
        if (aimCamera == null) return;

        Ray ray = aimCamera.ViewportPointToRay(new Vector3(.5f, .5f, 0f));
        if (Physics.Raycast(ray, out RaycastHit hit, range, Physics.DefaultRaycastLayers, QueryTriggerInteraction.Ignore))
        {
            NativeTargetDummy target = hit.collider.GetComponentInParent<NativeTargetDummy>();
            if (target != null)
            {
                target.TakeDamage(damagePerShot);
                hitMarkerUntil = Time.time + .16f;
                status = "TARGET HIT";
                return;
            }
        }
        status = "TRAINING RANGE";
    }

    private void OnGUI()
    {
        GUI.color = Color.white;
        GUI.Label(new Rect(18, 18, 460, 32), "WARWORLD · NATIVE TRAINING RANGE");
        GUI.Label(new Rect(18, 48, 460, 28), "Targets neutralised: " + NativeTargetDummy.TotalDestroyed);
        GUI.Label(new Rect(18, 78, 460, 28), status);
        GUI.Label(new Rect(Screen.width - 190, Screen.height - 70, 170, 34),
            ammunition + " / " + magazineSize + "     [R]");
        GUI.Box(new Rect(Screen.width - 132, Screen.height - 150, 112, 62), "FIRE");
        if (Time.time < hitMarkerUntil)
            GUI.Label(new Rect(Screen.width * .5f - 10, Screen.height * .5f - 24, 40, 40), "✕");
    }
}
