using UnityEngine;

/// <summary>Keyboard/mouse and split-zone two-thumb mobile movement with sprint.</summary>
[RequireComponent(typeof(CharacterController))]
public sealed class NativeWalkController : MonoBehaviour
{
    [SerializeField] private float moveSpeed = 4.5f;
    [SerializeField] private float sprintSpeed = 6.8f;
    [SerializeField] private float acceleration = .09f;
    [SerializeField] private float gravity = -18f;
    [SerializeField] private float lookSensitivity = 2f;
    [SerializeField] private float touchLookSensitivity = 0.12f;

    private CharacterController character;
    private Transform view;
    private float verticalVelocity;
    private float pitch;
    private int moveFinger = -1;
    private int lookFinger = -1;
    private Vector2 moveOrigin;
    private Vector2 moveInput;
    private Vector2 lookDelta;
    private Vector3 horizontalVelocity;
    private Vector3 horizontalVelocityRef;
    private bool mobileSprint;

    private void Awake()
    {
        character = GetComponent<CharacterController>();
        var cameraComponent = GetComponentInChildren<Camera>();
        if (cameraComponent != null) view = cameraComponent.transform;
    }

    private void Update()
    {
        if (view == null) return;

        Vector2 movement = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
        Vector2 look = new Vector2(Input.GetAxis("Mouse X") * lookSensitivity, Input.GetAxis("Mouse Y") * lookSensitivity);

        if (Input.touchCount > 0)
        {
            ReadTouchInput();
            if (moveFinger != -1) movement = moveInput;
            if (lookFinger != -1) look = lookDelta * touchLookSensitivity;
        }

        transform.Rotate(0f, look.x, 0f);
        pitch = Mathf.Clamp(pitch - look.y, -80f, 80f);
        view.localRotation = Quaternion.Euler(pitch, 0f, 0f);

        Vector3 input = Vector3.ClampMagnitude(new Vector3(movement.x, 0f, movement.y), 1f);
        bool sprinting = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift) || mobileSprint;
        float speed = sprinting ? sprintSpeed : moveSpeed;
        Vector3 desiredVelocity = transform.TransformDirection(input) * speed;
        horizontalVelocity = Vector3.SmoothDamp(horizontalVelocity, desiredVelocity,
            ref horizontalVelocityRef, acceleration);

        if (character.isGrounded && verticalVelocity < 0f) verticalVelocity = -2f;
        verticalVelocity += gravity * Time.deltaTime;
        Vector3 motion = horizontalVelocity;
        motion.y = verticalVelocity;
        character.Move(motion * Time.deltaTime);
    }

    private void ReadTouchInput()
    {
        lookDelta = Vector2.zero;
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            if (touch.phase == TouchPhase.Began)
            {
                if (touch.position.x < Screen.width * .48f && moveFinger == -1)
                {
                    moveFinger = touch.fingerId;
                    moveOrigin = touch.position;
                }
                else if (touch.position.x >= Screen.width * .48f &&
                         touch.position.y >= Screen.height * .30f && lookFinger == -1)
                {
                    lookFinger = touch.fingerId;
                }
            }

            if (touch.fingerId == moveFinger)
            {
                if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                {
                    moveFinger = -1;
                    moveInput = Vector2.zero;
                }
                else
                {
                    Vector2 delta = (touch.position - moveOrigin) / Mathf.Max(1f, Screen.height * .12f);
                    moveInput = Vector2.ClampMagnitude(delta, 1f);
                }
            }
            else if (touch.fingerId == lookFinger)
            {
                if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                    lookFinger = -1;
                else
                    lookDelta += touch.deltaPosition;
            }
        }
    }

    private void OnGUI()
    {
        if (!Application.isMobilePlatform) return;
        float scale = Mathf.Clamp(Screen.width / 900f, .8f, 1.25f);
        float width = 112f * scale;
        float height = 58f * scale;
        Rect sprintRect = new Rect(18f * scale, Screen.height - height - 22f * scale, width, height);
        bool pressed = GUI.Button(sprintRect, mobileSprint ? "COURSE ✓" : "COURIR");
        if (pressed) mobileSprint = !mobileSprint;
    }
}
