using System.Collections.Generic;
using UnityEngine;
using Olympus.Gods;
using Olympus.Oracle;
using Olympus.Decrees;

namespace Olympus.Bridge
{
    /// <summary>
    /// EventDispatcher — subscribes to SpatialBridge.OnSpatialEvent and routes
    /// each event to the correct domain handler or system manager.
    ///
    /// Attach to the same persistent GameObject as SpatialBridge.
    /// Drag domain references into the Inspector.
    /// </summary>
    public class EventDispatcher : MonoBehaviour
    {
        [Header("God Domains")]
        public ZeusDomain        zeusDomain;
        public HeraDomain        heraDomain;
        public HephaestusDomain  hephaestusDomain;

        [Header("Systems")]
        public OracleNexus       oracleNexus;
        public DecreeMaterializer decreeMaterializer;

        // ─── Lifecycle ────────────────────────────────────────────────────────────

        private void OnEnable()
        {
            if (SpatialBridge.Instance != null)
                SpatialBridge.Instance.OnSpatialEvent += Dispatch;
        }

        private void OnDisable()
        {
            if (SpatialBridge.Instance != null)
                SpatialBridge.Instance.OnSpatialEvent -= Dispatch;
        }

        // ─── Dispatch ─────────────────────────────────────────────────────────────

        private void Dispatch(SpatialEvent evt)
        {
            switch (evt.event_type)
            {
                // ── Decree lifecycle ──────────────────────────────────────────────
                case SpatialEventTypes.DecreeManifested:
                    RouteToGodDomain(evt);
                    decreeMaterializer?.Materialize(evt);
                    break;

                case SpatialEventTypes.DecreeDeferred:
                    RouteToGodDomain(evt);
                    break;

                case SpatialEventTypes.DecreeRevoked:
                    RouteToGodDomain(evt);
                    break;

                // ── God state ─────────────────────────────────────────────────────
                case SpatialEventTypes.GodDeliberating:
                    RouteToGodDomain(evt);
                    break;

                case SpatialEventTypes.DissentSpatialized:
                    zeusDomain?.OnDissent(evt);
                    break;

                case SpatialEventTypes.ResourceReallocation:
                    zeusDomain?.OnResourceReallocation(evt);
                    break;

                // ── PRE / Oracle ──────────────────────────────────────────────────
                case SpatialEventTypes.PreCycleStarted:
                    oracleNexus?.OnPreCycleStarted(evt);
                    break;

                case SpatialEventTypes.PreCycleOutput:
                    oracleNexus?.OnPreCycleOutput(evt);
                    break;

                case SpatialEventTypes.OracleReflectionShift:
                    oracleNexus?.OnReflectionShift(evt);
                    break;

                // ── Dream cycle ───────────────────────────────────────────────────
                case SpatialEventTypes.DreamRealmOpened:
                    // HypnosMorpheusDomain handled if added in Phase 1
                    Debug.Log("[EventDispatcher] Dream realm opened");
                    break;

                case SpatialEventTypes.DreamRealmClosed:
                    Debug.Log("[EventDispatcher] Dream realm closed");
                    break;

                // ── Consent ───────────────────────────────────────────────────────
                case SpatialEventTypes.ConsentBoundaryUpdated:
                    heraDomain?.OnConsentBoundaryUpdated(evt);
                    break;

                // ── Hephaestus specific ───────────────────────────────────────────
                case SpatialEventTypes.ToolGenesis:
                    hephaestusDomain?.OnToolGenesis(evt);
                    break;

                // ── Ares ──────────────────────────────────────────────────────────
                case SpatialEventTypes.RedTeamSimulating:
                    Debug.Log("[EventDispatcher] Red team simulation started (Ares — Phase 1)");
                    break;

                // ── Hades ─────────────────────────────────────────────────────────
                case SpatialEventTypes.MemoryTombstoned:
                    Debug.Log($"[EventDispatcher] Memory tombstoned: {evt.decree_id} (Hades — Phase 2)");
                    break;

                default:
                    Debug.LogWarning($"[EventDispatcher] Unknown event type: {evt.event_type}");
                    break;
            }
        }

        // ─── Routing ──────────────────────────────────────────────────────────────

        private void RouteToGodDomain(SpatialEvent evt)
        {
            var domain = evt.location?.domain ?? evt.god?.ToLower();

            if (domain == null) return;

            if (domain.Contains("zeus"))
                zeusDomain?.ReceiveEvent(evt);
            else if (domain.Contains("hera"))
                heraDomain?.ReceiveEvent(evt);
            else if (domain.Contains("hephaestus") || domain.Contains("forge"))
                hephaestusDomain?.ReceiveEvent(evt);
        }
    }
}
