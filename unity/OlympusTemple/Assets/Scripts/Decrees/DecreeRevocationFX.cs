using System.Collections;
using UnityEngine;

namespace Olympus.Decrees
{
    /// <summary>
    /// DecreeRevocationFX — plays the revocation visual effect on a Decree structure.
    ///
    /// Three-color receipt system (matches Hera's Revocation Altar):
    ///   GREEN  = graceful sunset, structure fades
    ///   YELLOW = conditional override, structure glows amber then shatters
    ///   RED    = emergency revocation, structure shatters immediately
    ///
    /// Attach to a Decree structure prefab instance.
    /// RevocationGesture.cs calls PlayRevocation() after gesture confirmation.
    /// </summary>
    public class DecreeRevocationFX : MonoBehaviour
    {
        [Header("Shatter VFX")]
        public ParticleSystem shatterParticles;
        public ParticleSystem tombstoneSmokeParticles;

        [Header("Tombstone")]
        public GameObject tombstonePrefab;

        // ─── Public API ───────────────────────────────────────────────────────────

        public void PlayRevocation(string colorCode)
        {
            switch (colorCode?.ToUpper())
            {
                case "RED":    StartCoroutine(RedRevocation());    break;
                case "YELLOW": StartCoroutine(YellowRevocation()); break;
                case "GREEN":  StartCoroutine(GreenRevocation());  break;
                default:       StartCoroutine(RedRevocation());    break;
            }
        }

        // ─── RED — emergency shatter ──────────────────────────────────────────────

        private IEnumerator RedRevocation()
        {
            var r = GetComponentInChildren<Renderer>();
            if (r != null) r.material.color = new Color(1f, 0.1f, 0.1f);

            yield return new WaitForSeconds(0.1f);

            if (shatterParticles != null) shatterParticles.Play();
            SpawnTombstone();

            // Shatter mesh immediately
            yield return ScaleTo(Vector3.zero, 0.3f);
            Destroy(gameObject, 1f);
        }

        // ─── YELLOW — amber glow then shatter ────────────────────────────────────

        private IEnumerator YellowRevocation()
        {
            var r = GetComponentInChildren<Renderer>();

            // Amber pulse for 2 seconds
            for (int i = 0; i < 6; i++)
            {
                if (r != null) r.material.color = new Color(1f, 0.6f, 0f);
                yield return new WaitForSeconds(0.15f);
                if (r != null) r.material.color = new Color(0.8f, 0.4f, 0f);
                yield return new WaitForSeconds(0.15f);
            }

            if (shatterParticles != null) shatterParticles.Play();
            SpawnTombstone();

            yield return ScaleTo(Vector3.zero, 0.5f);
            Destroy(gameObject, 1f);
        }

        // ─── GREEN — graceful fade ────────────────────────────────────────────────

        private IEnumerator GreenRevocation()
        {
            var r = GetComponentInChildren<Renderer>();
            float elapsed = 0f;
            float duration = 3f;

            Color startColor = r != null ? r.material.color : Color.white;
            Color endColor   = new Color(startColor.r, startColor.g, startColor.b, 0f);

            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                float t = elapsed / duration;

                if (r != null) r.material.color = Color.Lerp(startColor, endColor, t);
                transform.localScale = Vector3.Lerp(Vector3.one, Vector3.one * 0.8f, t);

                yield return null;
            }

            if (tombstoneSmokeParticles != null) tombstoneSmokeParticles.Play();
            SpawnTombstone();
            Destroy(gameObject, 2f);
        }

        // ─── Tombstone ────────────────────────────────────────────────────────────

        private void SpawnTombstone()
        {
            if (tombstonePrefab == null) return;

            var tomb = Instantiate(tombstonePrefab, transform.position, transform.rotation);
            tomb.transform.localScale = transform.localScale * 0.6f;

            var r = tomb.GetComponentInChildren<Renderer>();
            if (r != null) r.material.color = new Color(0.3f, 0.3f, 0.3f);  // faded gray
        }

        // ─── Utilities ────────────────────────────────────────────────────────────

        private IEnumerator ScaleTo(Vector3 target, float duration)
        {
            Vector3 start = transform.localScale;
            float t = 0f;
            while (t < duration)
            {
                t += Time.deltaTime;
                transform.localScale = Vector3.Lerp(start, target, t / duration);
                yield return null;
            }
            transform.localScale = target;
        }
    }
}
