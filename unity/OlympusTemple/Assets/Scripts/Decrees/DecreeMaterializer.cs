using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using Olympus.Bridge;

namespace Olympus.Decrees
{
    /// <summary>
    /// DecreeMaterializer — spawns Decree geometry in the correct god domain
    /// whenever a decree_manifested event arrives from SpatialBridge.
    ///
    /// Attach to a manager GameObject. Set decreeStructurePrefab in Inspector.
    /// </summary>
    public class DecreeMaterializer : MonoBehaviour
    {
        [Header("Decree Prefab")]
        public GameObject decreeStructurePrefab;

        [Header("Domain Anchors — set in Inspector")]
        public Transform zeusAnchor;
        public Transform heraAnchor;
        public Transform hephaestusAnchor;

        [Header("VFX")]
        public ParticleSystem runeParticles;

        // ─── Active decree tracking ───────────────────────────────────────────────

        private readonly Dictionary<string, GameObject> _activeDecrees = new();

        // ─── Public API ───────────────────────────────────────────────────────────

        public void Materialize(SpatialEvent evt)
        {
            if (decreeStructurePrefab == null) return;

            var anchor = GetAnchor(evt);
            if (anchor == null)
            {
                Debug.LogWarning($"[DecreeMaterializer] No anchor for domain: {evt.location?.domain}");
                return;
            }

            StartCoroutine(SpawnDecree(evt, anchor));
        }

        // ─── Spawn coroutine ──────────────────────────────────────────────────────

        private IEnumerator SpawnDecree(SpatialEvent evt, Transform anchor)
        {
            // Rune particles before materialisation
            if (runeParticles != null)
            {
                runeParticles.transform.position = anchor.position;
                runeParticles.Play();
            }

            yield return new WaitForSeconds(0.3f);

            Vector3 spawnPos = anchor.position;
            if (evt.location?.coordinates != null && evt.location.coordinates.Length >= 3)
            {
                spawnPos = new Vector3(
                    evt.location.coordinates[0],
                    evt.location.coordinates[1],
                    evt.location.coordinates[2]
                );
            }

            // Determine scale from geometry field
            float scale = evt.geometry?.scale > 0 ? evt.geometry.scale : 1f;

            var decreeObj = Instantiate(decreeStructurePrefab, spawnPos, Quaternion.identity, anchor);
            decreeObj.transform.localScale = Vector3.zero;
            decreeObj.name = $"Decree_{evt.decree_id}";

            // Register
            if (!string.IsNullOrEmpty(evt.decree_id))
                _activeDecrees[evt.decree_id] = decreeObj;

            // Scale up animation
            yield return ScaleUp(decreeObj.transform, Vector3.one * scale, 0.8f);

            // Apply material colour based on god
            ApplyGodColor(decreeObj, evt.god);

            Debug.Log($"[DecreeMaterializer] ✓ Spawned {evt.decree_id} in {evt.location?.domain ?? "unknown domain"}");
        }

        // ─── Color mapping ────────────────────────────────────────────────────────

        private void ApplyGodColor(GameObject obj, string god)
        {
            var r = obj.GetComponentInChildren<Renderer>();
            if (r == null) return;

            Color color = god?.ToLower() switch
            {
                "zeus"        => new Color(0.4f, 0.6f, 1f),
                "hera"        => new Color(1f, 0.84f, 0f),
                "hephaestus"  => new Color(1f, 0.4f, 0.1f),
                "athena"      => new Color(0.6f, 0.8f, 1f),
                "apollo"      => new Color(1f, 0.9f, 0.3f),
                "ares"        => new Color(0.9f, 0.1f, 0.1f),
                _             => Color.white
            };

            r.material.color = color;
        }

        // ─── Anchor resolution ────────────────────────────────────────────────────

        private Transform GetAnchor(SpatialEvent evt)
        {
            var domain = evt.location?.domain ?? evt.god?.ToLower();
            if (domain == null) return zeusAnchor;

            if (domain.Contains("zeus"))        return zeusAnchor;
            if (domain.Contains("hera"))        return heraAnchor;
            if (domain.Contains("hephaestus") ||
                domain.Contains("forge"))       return hephaestusAnchor;

            return zeusAnchor;
        }

        // ─── Utilities ────────────────────────────────────────────────────────────

        private IEnumerator ScaleUp(Transform t, Vector3 target, float duration)
        {
            float elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                float p = elapsed / duration;
                float ease = 1f - Mathf.Pow(1f - p, 3f);  // ease-out cubic
                t.localScale = Vector3.Lerp(Vector3.zero, target, ease);
                yield return null;
            }
            t.localScale = target;
        }
    }
}
