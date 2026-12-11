using UnityEngine;
using UnityEngine.EventSystems;

public class WarworldMobileLook : MonoBehaviour, IBeginDragHandler, IDragHandler
{
    WarworldBootstrap owner;
    public void Init(WarworldBootstrap bootstrap) { owner = bootstrap; }
    public void OnBeginDrag(PointerEventData eventData) { }
    public void OnDrag(PointerEventData eventData)
    {
        if (owner != null) owner.Look(eventData.delta);
    }
}
