using UnityEngine;

/// <summary>Keyboard/mouse and split-zone two-thumb mobile movement.</summary>
[RequireComponent(typeof(CharacterController))]
public sealed class NativeWalkController : MonoBehaviour
{
    [SerializeField] private float moveSpeed = 4.5f;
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
        Vector3 motion = transform.TransformDirection(input) * moveSpeed;
        if (character.isGrounded && verticalVelocity < 0f) verticalVelocity = -2f;
        verticalVelocity += gravity * Time.deltaTime;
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
}
