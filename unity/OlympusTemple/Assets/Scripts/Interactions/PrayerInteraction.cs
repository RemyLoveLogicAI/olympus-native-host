using System.Collections;
using UnityEngine;
using Olympus.Bridge;

#if METAXR_PRESENT
using Oculus.Voice;
#endif

namespace Olympus.Interactions
{
    /// <summary>
    /// PrayerInteraction — handles voice Prayer input via Meta Voice SDK.
    ///
    /// Pipeline:
    ///   Meta Voice SDK transcription → ParsePrayerTarget() → SpatialBridge.SendPrayer()
    ///
    /// In Phase 0 (no live Voice SDK), the "Pray" UI button or simulated voice
    /// triggers MockPrayer() which demonstrates the full pipeline via echo.
    ///
    /// Attach to the Prayer Lectern GameObject in the Central Agora.
    /// </summary>
    public class PrayerInteraction : MonoBehaviour
    {
        [Header("Visual Feedback")]
        public ParticleSystem prayerRiseParticles;
        public Light          prayerLecternLight;
        public Renderer       lecternRenderer;

        [Header("Settings")]
        public float           prayerCooldownSeconds = 3f;

        private bool           _onCooldown;

        // ─── God routing keywords ─────────────────────────────────────────────────

        private static readonly (string keyword, string god)[] RoutingMap = {
            ("forge",       "Hephaestus"),
            ("tool",        "Hephaestus"),
            ("hephaestus",  "Hephaestus"),
            ("remember",    "Hera"),
            ("consent",     "Hera"),
            ("hera",        "Hera"),
            ("dream",       "Morpheus"),
            ("morpheus",    "Morpheus"),
            ("strategy",    "Athena"),
            ("athena",      "Athena"),
            ("threat",      "Ares"),
            ("ares",        "Ares"),
            ("report",      "Apollo"),
            ("evaluate",    "Apollo"),
            ("apollo",      "Apollo"),
            ("route",       "Hermes"),
            ("hermes",      "Hermes"),
        };

        // ─── Lifecycle ────────────────────────────────────────────────────────────

        private void Start()
        {
            SetLecternIdle();
        }

        // ─── Public: voice transcription callback ─────────────────────────────────

        /// <summary>
        /// Called by Meta Voice SDK when transcription is ready.
        /// Also called directly in Phase 0 for mock/simulated prayers.
        /// </summary>
        public void OnVoiceTranscription(string transcribedText)
        {
            if (_onCooldown || string.IsNullOrWhiteSpace(transcribedText)) return;
            SubmitPrayer(transcribedText, source: "voice");
        }

        /// <summary>
        /// Phase 0 mock: trigger a prayer programmatically (UI button / keyboard).
        /// </summary>
        public void MockPrayer(string text)
        {
            if (_onCooldown) return;
            SubmitPrayer(text, source: "text");
        }

        // ─── Core prayer pipeline ─────────────────────────────────────────────────

        private void SubmitPrayer(string text, string source)
        {
            string targetGod = ParsePrayerTarget(text);

            Debug.Log($"[Prayer] \"{text}\" → routing to {targetGod ?? "Zeus hub"} (source={source})");

            // Visual
            StartCoroutine(PrayerRiseEffect());

            // Bridge
            if (SpatialBridge.Instance != null && SpatialBridge.Instance.Connected)
                SpatialBridge.Instance.SendPrayer(text, targetGod, source);
            else
                Debug.LogWarning("[Prayer] SpatialBridge not connected — prayer logged locally only");

            // Cooldown
            StartCoroutine(Cooldown());
        }

        // ─── Routing ──────────────────────────────────────────────────────────────

        private string ParsePrayerTarget(string text)
        {
            string lower = text.ToLower();
            foreach (var (keyword, god) in RoutingMap)
                if (lower.Contains(keyword)) return god;
            return null;  // routes to Zeus hub
        }

        // ─── VFX ──────────────────────────────────────────────────────────────────

        private IEnumerator PrayerRiseEffect()
        {
            if (prayerLecternLight != null)
            {
                prayerLecternLight.color     = new Color(1f, 0.9f, 0.5f);
                prayerLecternLight.intensity = 6f;
            }

            if (prayerRiseParticles != null) prayerRiseParticles.Play();
            if (lecternRenderer != null)     lecternRenderer.material.color = new Color(1f, 0.9f, 0.3f);

            yield return new WaitForSeconds(2f);

            if (prayerRiseParticles != null) prayerRiseParticles.Stop();
            SetLecternIdle();
        }

        private IEnumerator Cooldown()
        {
            _onCooldown = true;
            yield return new WaitForSeconds(prayerCooldownSeconds);
            _onCooldown = false;
        }

        private void SetLecternIdle()
        {
            if (prayerLecternLight != null)
            {
                prayerLecternLight.color     = new Color(0.6f, 0.5f, 1f);
                prayerLecternLight.intensity = 1f;
            }

            if (lecternRenderer != null)
                lecternRenderer.material.color = new Color(0.3f, 0.2f, 0.5f);
        }
    }
}
