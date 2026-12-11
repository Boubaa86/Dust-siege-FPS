using UnityEngine;
using UnityEngine.EventSystems;

public class WarworldMobileJoystick : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
{
    WarworldBootstrap owner;
    RectTransform rect;

    public void Init(WarworldBootstrap bootstrap)
    {
        owner = bootstrap;
        rect = GetComponent<RectTransform>();
    }

    public void OnPointerDown(PointerEventData eventData) => OnDrag(eventData);

    public void OnDrag(PointerEventData eventData)
    {
        if (owner == null || rect == null) return;
        if (RectTransformUtility.ScreenPointToLocalPointInRectangle(rect, eventData.position, eventData.pressEventCamera, out var point))
            owner.SetMove(new Vector2(point.x / 115f, point.y / 115f));
    }

    public void OnPointerUp(PointerEventData eventData)
    {
        if (owner != null) owner.SetMove(Vector2.zero);
    }
}
