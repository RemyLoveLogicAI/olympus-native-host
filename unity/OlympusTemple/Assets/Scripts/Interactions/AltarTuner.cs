using UnityEngine;
using Olympus.Bridge;

namespace Olympus.Interactions
{
    /// <summary>
    /// AltarTuner — the Pantheon Tuning Ring in the Central Agora.
    /// Nine altar segments (one per god) that users push/pull to adjust
    /// divine emphasis weights. Each segment position maps to 0–100 emphasis.
    ///
    /// Phase 0: Mouse/joystick drag. Phase 1: Physics rigidbody + hand grab.
    ///
    /// Arrange nine AltarSegment child objects in a circle. This script
    /// reads their localPosition.z as the push/pull value.
    /// </summary>
    public class AltarTuner : MonoBehaviour
    {
        [Header("Segment Configuration")]
        public AltarSegment[] segments;   // Inspector — drag 9 segment objects

        private void Start()
        {
            if (segments == null || segments.Length == 0)
                Debug.LogWarning("[AltarTuner] No segments assigned — configure in Inspector");
        }

        // ─── Called by each AltarSegment when moved ───────────────────────────────

        public void OnSegmentMoved(string god, float normalizedValue)
        {
            float emphasisValue = Mathf.Clamp01(normalizedValue) * 100f;
            Debug.Log($"[AltarTuner] {god} emphasis → {emphasisValue:F1}");

            if (SpatialBridge.Instance != null && SpatialBridge.Instance.Connected)
                SpatialBridge.Instance.SendEmphasisUpdate(god, emphasisValue);
        }
    }

    [System.Serializable]
    public class AltarSegment
    {
        public string god;
        [Range(0f, 1f)]
        public float currentValue = 0.5f;
        public Renderer segmentRenderer;
        public Color activeColor   = Color.yellow;
        public Color inactiveColor = new Color(0.3f, 0.3f, 0.4f);
    }
}
