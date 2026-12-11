using UnityEngine;

public class WarworldEnemy : MonoBehaviour
{
    WarworldBootstrap game;
    Transform target;
    float moveSpeed;
    float attackDelay;
    int health;
    bool dead;

    public void Init(WarworldBootstrap owner, Transform player, bool boss)
    {
        game = owner;
        target = player;
        health = boss ? 260 : 100;
        moveSpeed = boss ? 1.9f : Random.Range(2.1f, 3.3f);
        attackDelay = boss ? 0.8f : 1.25f;
        transform.localScale = boss ? new Vector3(1.7f, 2.4f, 1.7f) : new Vector3(.9f, 1.8f, .9f);
    }

    void Update()
    {
        if (dead || target == null || game == null) return;
        Vector3 flat = target.position - transform.position;
        flat.y = 0;
        float distance = flat.magnitude;
        if (distance > 2.2f && distance < 65f)
        {
            Vector3 direction = flat.normalized;
            if (!Physics.SphereCast(transform.position + Vector3.up * .7f, .35f, direction, out RaycastHit hit, .8f))
                transform.position += direction * moveSpeed * Time.deltaTime;
            if (direction.sqrMagnitude > .01f)
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(direction), 7f * Time.deltaTime);
        }
        if (distance <= 2.7f && Time.time >= nextAttack)
        {
            nextAttack = Time.time + attackDelay;
            game.PlayerTakeDamage(8);
        }
    }

    float nextAttack;

    public void ApplyDamage(int amount)
    {
        if (dead) return;
        health -= Mathf.Max(1, amount);
        if (health <= 0)
        {
            dead = true;
            game.EnemyEliminated(this, gameObject);
            Destroy(gameObject);
        }
    }
}
