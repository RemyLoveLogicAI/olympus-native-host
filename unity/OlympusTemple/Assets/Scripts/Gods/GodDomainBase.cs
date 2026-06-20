using UnityEngine;
using Olympus.Bridge;

namespace Olympus.Gods
{
    /// <summary>
    /// GodDomainBase — shared logic for all six Phase 1 god domain scripts.
    /// Subclass this and override the virtual handlers.
    /// </summary>
    public abstract class GodDomainBase : MonoBehaviour
    {
        [Header("Domain Identity")]
        public string godName;
        public string domainName;

        [Header("Visual")]
        public Color domainColor = Color.white;
        public Light domainLight;
        public Renderer[] domainRenderers;

        [Header("State")]
        [SerializeField] protected bool isDeliberating;

        // ─── Public API (called by EventDispatcher) ───────────────────────────────

        public virtual void ReceiveEvent(SpatialEvent evt)
        {
            switch (evt.event_type)
            {
                case SpatialEventTypes.DecreeManifested:  OnDecreeManifested(evt);  break;
                case SpatialEventTypes.DecreeDeferred:    OnDecreeDeferred(evt);    break;
                case SpatialEventTypes.DecreeRevoked:     OnDecreeRevoked(evt);     break;
                case SpatialEventTypes.GodDeliberating:   OnDeliberating(evt);      break;
            }
        }

        // ─── Overridable handlers ─────────────────────────────────────────────────

        protected virtual void OnDecreeManifested(SpatialEvent evt)
        {
            Debug.Log($"[{godName}] Decree manifested: {evt.decree_id}");
        }

        protected virtual void OnDecreeDeferred(SpatialEvent evt)
        {
            Debug.Log($"[{godName}] Decree deferred: {evt.decree_id}");
            FlashColor(new Color(1f, 0.6f, 0f), 1.5f);  // amber
        }

        protected virtual void OnDecreeRevoked(SpatialEvent evt)
        {
            Debug.Log($"[{godName}] Decree revoked: {evt.decree_id}");
            FlashColor(Color.red, 2f);
        }

        protected virtual void OnDeliberating(SpatialEvent evt)
        {
            isDeliberating = true;
            Debug.Log($"[{godName}] Deliberating…");
        }

        // ─── Shared utilities ─────────────────────────────────────────────────────

        protected void FlashColor(Color color, float duration)
        {
            StartCoroutine(FlashCoroutine(color, duration));
        }

        private System.Collections.IEnumerator FlashCoroutine(Color target, float duration)
        {
            Color original = domainColor;

            foreach (var r in domainRenderers)
                if (r != null) r.material.color = target;

            if (domainLight != null)
            {
                domainLight.color = target;
                domainLight.intensity *= 2f;
            }

            yield return new WaitForSeconds(duration);

            foreach (var r in domainRenderers)
                if (r != null) r.material.color = original;

            if (domainLight != null)
            {
                domainLight.color = domainColor;
                domainLight.intensity /= 2f;
            }
        }
    }
}
