using UnityEngine;
using Olympus.Bridge;

namespace Olympus.Gods
{
    /// <summary>
    /// ZeusDomain — Storm Citadel.
    /// Elevated throne platform. Lightning bridges. Priority queue visualization.
    /// </summary>
    public class ZeusDomain : GodDomainBase
    {
        [Header("Zeus Specific")]
        public Transform throneTransform;
        public LineRenderer[] lightningBridges;
        public ParticleSystem lightningParticles;
        public GameObject[] priorityQueueOrbs;

        [Header("Fate Tapestry")]
        public Renderer fateTapestryRenderer;

        private int _activeOrbs;

        private void Awake()
        {
            godName    = "Zeus";
            domainName = GodDomains.ZeusStormCitadel;
            domainColor = new Color(0.4f, 0.6f, 1f);  // electric blue
        }

        private void Start()
        {
            if (lightningParticles != null) lightningParticles.Stop();
        }

        // ─── Dissent ──────────────────────────────────────────────────────────────

        public void OnDissent(SpatialEvent evt)
        {
            Debug.Log($"[Zeus] Dissent spatialized from {evt.god}: {evt.message}");
            if (lightningParticles != null) lightningParticles.Play();
            ActivateLightningBridges(true);
        }

        // ─── Resource reallocation ────────────────────────────────────────────────

        public void OnResourceReallocation(SpatialEvent evt)
        {
            Debug.Log($"[Zeus] Resource reallocation — emphasis={evt.emphasis_value}");
            float t = Mathf.Clamp01(evt.emphasis_value / 100f);

            if (fateTapestryRenderer != null)
            {
                Color tapColor = Color.Lerp(
                    new Color(0.2f, 0.2f, 0.4f),
                    new Color(0.6f, 0.8f, 1f),
                    t
                );
                fateTapestryRenderer.material.color = tapColor;
            }

            if (domainLight != null)
                domainLight.intensity = Mathf.Lerp(0.5f, 3f, t);
        }

        // ─── Priority Queue ───────────────────────────────────────────────────────

        protected override void OnDecreeManifested(SpatialEvent evt)
        {
            base.OnDecreeManifested(evt);
            // New proposal orb descends from queue
            if (_activeOrbs < priorityQueueOrbs.Length)
            {
                priorityQueueOrbs[_activeOrbs].SetActive(true);
                _activeOrbs++;
            }
        }

        // ─── Private ──────────────────────────────────────────────────────────────

        private void ActivateLightningBridges(bool active)
        {
            foreach (var bridge in lightningBridges)
                if (bridge != null) bridge.enabled = active;
        }
    }
}
