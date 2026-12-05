using UnityEngine;

/// <summary>Basic local movement proof for the native test scene.</summary>
[RequireComponent(typeof(CharacterController))]
public sealed class NativeWalkController : MonoBehaviour
{
    [SerializeField] private float moveSpeed = 4.5f;
    [SerializeField] private float gravity = -18f;
    [SerializeField] private float lookSensitivity = 2f;
    private CharacterController character;
    private Transform view;
    private float verticalVelocity;
    private float pitch;

    private void Awake()
    {
        character = GetComponent<CharacterController>();
        var cameraComponent = GetComponentInChildren<Camera>();
        if (cameraComponent != null) view = cameraComponent.transform;
    }

    private void Update()
    {
        if (view == null) return;
        transform.Rotate(0f, Input.GetAxis("Mouse X") * lookSensitivity, 0f);
        pitch = Mathf.Clamp(pitch - Input.GetAxis("Mouse Y") * lookSensitivity, -80f, 80f);
        view.localRotation = Quaternion.Euler(pitch, 0f, 0f);
        Vector3 input = Vector3.ClampMagnitude(new Vector3(Input.GetAxisRaw("Horizontal"), 0f, Input.GetAxisRaw("Vertical")), 1f);
        Vector3 motion = transform.TransformDirection(input) * moveSpeed;
        if (character.isGrounded && verticalVelocity < 0f) verticalVelocity = -2f;
        verticalVelocity += gravity * Time.deltaTime;
        motion.y = verticalVelocity;
        character.Move(motion * Time.deltaTime);
    }
}
