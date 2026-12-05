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
            Reload();

        if (Input.GetMouseButtonDown(0) || Input.GetKeyDown(KeyCode.Space))
            Shoot();
    }

    private void Reload()
    {
        ammunition = magazineSize;
        status = "MAGAZINE RELOADED";
    }

    private void Shoot()
    {
        if (Time.time < nextShotTime) return;
        if (ammunition <= 0)
        {
            status = "EMPTY · RELOAD";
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

        float scale = Mathf.Clamp(Screen.width / 900f, .8f, 1.35f);
        float buttonWidth = 116f * scale;
        float buttonHeight = 62f * scale;
        float margin = 20f * scale;
        float right = Screen.width - margin - buttonWidth;
        float bottom = Screen.height - margin;

        GUI.Label(new Rect(right - 12f, bottom - buttonHeight * 2.45f,
            buttonWidth + 24f, 30f), ammunition + " / " + magazineSize);

        if (GUI.Button(new Rect(right, bottom - buttonHeight * 2.05f,
            buttonWidth, buttonHeight), "RECHARGER"))
            Reload();

        if (GUI.Button(new Rect(right, bottom - buttonHeight - 8f,
            buttonWidth, buttonHeight), "TIR"))
            Shoot();

        // Simple centre reticle; the hit marker briefly replaces it after a confirmed hit.
        if (Time.time < hitMarkerUntil)
            GUI.Label(new Rect(Screen.width * .5f - 18f, Screen.height * .5f - 24f, 40f, 40f), "✕");
        else
        {
            GUI.Label(new Rect(Screen.width * .5f - 3f, Screen.height * .5f - 13f, 12f, 26f), "·");
            GUI.Label(new Rect(Screen.width * .5f - 13f, Screen.height * .5f - 3f, 26f, 12f), "·");
        }
    }
}
