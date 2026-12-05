using UnityEngine;

/// <summary>Simple local-range target used to validate native hit detection.</summary>
public sealed class NativeTargetDummy : MonoBehaviour
{
    [SerializeField] private int health = 100;
    public static int TotalDestroyed { get; private set; }

    public void TakeDamage(int amount)
    {
        if (health <= 0) return;
        health = Mathf.Max(0, health - Mathf.Max(0, amount));
        if (health == 0)
        {
            TotalDestroyed++;
            Destroy(gameObject);
        }
    }

    public static void ResetSession() => TotalDestroyed = 0;
}
