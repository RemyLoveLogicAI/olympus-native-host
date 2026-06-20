using System.Collections;
using UnityEngine;
using Olympus.Bridge;
using Olympus.Decrees;

#if METAXR_PRESENT
using OVR;
#endif

namespace Olympus.Interactions
{
    /// <summary>
    /// RevocationGesture — detects the "grip + downward pull" gesture on a
    /// Decree structure and initiates revocation.
    ///
    /// Phase 0: Simulated via UI button. Attach to each Decree structure prefab.
    /// Phase 1: Wire to Meta Hand Tracking SDK for physical gesture detection.
    ///
    /// Gesture definition: Both hands grip the structure, then pull downward >0.3m
    /// within 1 second. Triggers a confirmation UI, then sends RevocationGesture
    /// event via SpatialBridge.
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public class RevocationGesture : MonoBehaviour
    {
        [Header("Decree Context")]
        public string decreeId;
        [Tooltip("RED | YELLOW | GREEN")]
        public string revocationColor = "RED";

        [Header("Gesture Detection (Phase 1 — Hand Tracking)")]
        public float downwardPullThreshold = 0.3f;
        public float gestureTimeWindow     = 1.0f;

        [Header("Confirmation")]
        public GameObject confirmationUIPrefab;

        private bool           _gestureActive;
        private DecreeRevocationFX _fx;

        // ─── Lifecycle ────────────────────────────────────────────────────────────

        private void Awake()
        {
            _fx = GetComponent<DecreeRevocationFX>();
        }

        // ─── Phase 0: Called by UI button ─────────────────────────────────────────

        public void SimulateRevocationGesture()
        {
            if (_gestureActive) return;
            StartCoroutine(ConfirmAndRevoke());
        }

        // ─── Phase 1: Hand tracking (Meta XR SDK stub) ────────────────────────────

        // Hook Meta Hand Tracking events here in Phase 1:
        //   OVRHand.IsTracked + joint position delta monitoring
        //   Two-hand grip recognition via OVRSkeleton bone positions
        //   Downward pull > downwardPullThreshold in gestureTimeWindow → ConfirmAndRevoke()

        // ─── Revocation pipeline ──────────────────────────────────────────────────

        private IEnumerator ConfirmAndRevoke()
        {
            _gestureActive = true;

            // Show confirmation UI
            if (confirmationUIPrefab != null)
            {
                var ui = Instantiate(confirmationUIPrefab,
                                     transform.position + Vector3.up * 0.5f,
                                     Quaternion.identity);

                yield return new WaitForSeconds(2f);  // wait for confirmation
                Destroy(ui);
            }
            else
            {
                yield return new WaitForSeconds(0.5f);
            }

            Debug.Log($"[RevocationGesture] Revoking decree={decreeId} color={revocationColor}");

            // Send to backend
            if (SpatialBridge.Instance != null)
                SpatialBridge.Instance.SendRevocation(decreeId, revocationColor);

            // Play VFX
            if (_fx != null)
                _fx.PlayRevocation(revocationColor);
            else
                Destroy(gameObject, 2f);

            _gestureActive = false;
        }
    }
}
