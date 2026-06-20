using System.Collections;
using UnityEngine;
using Olympus.Bridge;
using Olympus.Decrees;

namespace Olympus.Gods
{
    /// <summary>
    /// HephaestusDomain — Volcanic Forge.
    /// Forge stations, Tool Gallery, Lava Chute, Deprecation Pit.
    /// Houses the Phase 0 Decree manifestation animation.
    /// </summary>
    public class HephaestusDomain : GodDomainBase
    {
        [Header("Forge Elements")]
        public ParticleSystem[] forgeFireParticles;
        public ParticleSystem   forgeSparkParticles;
        public Animator         hammerAnimator;
        public Light            forgeGlowLight;

        [Header("Tool Gallery")]
        public Transform toolGalleryWall;
        public GameObject toolPrefab;

        [Header("Lava Chute")]
        public Transform lavaChute;
        public ParticleSystem lavaParticles;

        [Header("Deprecation Pit")]
        public Transform deprecationPit;
        public ParticleSystem pitParticles;

        [Header("Forge Sequence")]
        [Tooltip("Duration of the full forge animation sequence in seconds")]
        public float forgeSequenceDuration = 4f;

        private bool _forging;
        private int  _toolCount;

        private static readonly int AnimForgeTrigger = Animator.StringToHash("Forge");

        private void Awake()
        {
            godName    = "Hephaestus";
            domainName = GodDomains.HephaestusForge;
            domainColor = new Color(1f, 0.4f, 0.1f);  // molten orange
        }

        private void Start()
        {
            StopForge();
        }

        // ─── Decree Manifestation (Phase 0 hero animation) ────────────────────────

        protected override void OnDecreeManifested(SpatialEvent evt)
        {
            base.OnDecreeManifested(evt);
            if (!_forging) StartCoroutine(ForgeSequence(evt));
        }

        // ─── Tool Genesis ─────────────────────────────────────────────────────────

        public void OnToolGenesis(SpatialEvent evt)
        {
            Debug.Log($"[Hephaestus] Tool genesis: {evt.message}");
            if (!_forging) StartCoroutine(ForgeSequence(evt));
        }

        // ─── Phase 0 Forge Sequence ───────────────────────────────────────────────
        /// <summary>
        /// Hero forge animation:
        /// 1. Lava pours down the chute (2s)
        /// 2. Hammer strikes, sparks fly (1.5s)
        /// 3. New structure/tool rises and hangs on gallery wall (0.5s)
        /// </summary>
        private IEnumerator ForgeSequence(SpatialEvent evt)
        {
            _forging = true;
            Debug.Log($"[Hephaestus] ▶ Forge sequence — decree={evt.decree_id}");

            // Phase 1: Lava pours
            if (lavaParticles != null) lavaParticles.Play();
            if (forgeGlowLight != null)
            {
                forgeGlowLight.enabled = true;
                forgeGlowLight.intensity = 0f;
            }

            float t = 0f;
            float lavaDuration = forgeSequenceDuration * 0.4f;
            while (t < lavaDuration)
            {
                t += Time.deltaTime;
                if (forgeGlowLight != null)
                    forgeGlowLight.intensity = Mathf.Lerp(0f, 8f, t / lavaDuration);
                yield return null;
            }

            // Phase 2: Hammering
            foreach (var fire in forgeFireParticles)
                if (fire != null) fire.Play();

            if (forgeSparkParticles != null) forgeSparkParticles.Play();
            if (hammerAnimator != null)      hammerAnimator.SetTrigger(AnimForgeTrigger);

            yield return new WaitForSeconds(forgeSequenceDuration * 0.4f);

            // Phase 3: Tool/structure materialises
            SpawnForgedObject(evt);
            if (lavaParticles != null) lavaParticles.Stop();

            yield return new WaitForSeconds(forgeSequenceDuration * 0.2f);

            // Wind down
            foreach (var fire in forgeFireParticles)
                if (fire != null) fire.Stop();

            if (forgeSparkParticles != null) forgeSparkParticles.Stop();

            t = 0f;
            float cooldown = 1.5f;
            float peakIntensity = forgeGlowLight != null ? forgeGlowLight.intensity : 0f;
            while (t < cooldown)
            {
                t += Time.deltaTime;
                if (forgeGlowLight != null)
                    forgeGlowLight.intensity = Mathf.Lerp(peakIntensity, 0f, t / cooldown);
                yield return null;
            }

            if (forgeGlowLight != null) forgeGlowLight.enabled = false;

            _forging = false;
            Debug.Log("[Hephaestus] ◼ Forge sequence complete");
        }

        // ─── Spawn forged object ──────────────────────────────────────────────────

        private void SpawnForgedObject(SpatialEvent evt)
        {
            if (toolPrefab == null || toolGalleryWall == null) return;

            var obj = Instantiate(toolPrefab, toolGalleryWall);
            float x = (_toolCount % 4) * 0.4f - 0.6f;
            float y = (_toolCount / 4) * 0.5f;
            obj.transform.localPosition = new Vector3(x, y, 0f);

            var r = obj.GetComponent<Renderer>();
            if (r != null) r.material.color = domainColor;

            _toolCount++;
            Debug.Log($"[Hephaestus] Forged object hung on gallery wall (total={_toolCount})");
        }

        // ─── Utilities ────────────────────────────────────────────────────────────

        private void StopForge()
        {
            foreach (var fire in forgeFireParticles)
                if (fire != null) fire.Stop();

            if (forgeSparkParticles != null) forgeSparkParticles.Stop();
            if (lavaParticles       != null) lavaParticles.Stop();
            if (forgeGlowLight      != null) forgeGlowLight.enabled = false;
        }
    }
}
