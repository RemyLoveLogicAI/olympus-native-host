using System.Collections;
using UnityEngine;
using Olympus.Bridge;

namespace Olympus.Gods
{
    /// <summary>
    /// HeraDomain — Contractual Grand Hall.
    /// Consent membranes. The Signing Wall. Veto Chamber. Revocation Altar.
    /// </summary>
    public class HeraDomain : GodDomainBase
    {
        [Header("Hera Specific")]
        public Renderer[] consentMembranes;
        public Transform  signingWall;
        public Transform  vetoChamber;
        public Transform  revocationAltar;

        [Header("Decree Entries")]
        public GameObject signedDecreeEntryPrefab;
        public GameObject vetoedDecreeEntryPrefab;
        public Transform  signingWallAnchor;

        [Header("Membrane Colors")]
        public Color sessionMembraneColor    = new Color(0.2f, 0.4f, 1f, 0.4f);   // blue
        public Color persistentMembraneColor = new Color(1f, 0.8f, 0.1f, 0.4f);   // gold
        public Color eternalMembraneColor    = new Color(0.6f, 0.1f, 0.2f, 0.5f); // deep crimson

        private void Awake()
        {
            godName    = "Hera";
            domainName = GodDomains.HeraGrandHall;
            domainColor = new Color(1f, 0.84f, 0f);  // gold
        }

        private void Start()
        {
            SetMembraneColors();
        }

        // ─── Consent boundary update ──────────────────────────────────────────────

        public void OnConsentBoundaryUpdated(SpatialEvent evt)
        {
            Debug.Log("[Hera] Consent boundary updated");
            StartCoroutine(PulseMembranes());
        }

        // ─── Decree signed → Signing Wall ─────────────────────────────────────────

        protected override void OnDecreeManifested(SpatialEvent evt)
        {
            base.OnDecreeManifested(evt);

            if (signedDecreeEntryPrefab != null && signingWallAnchor != null)
            {
                var entry = Instantiate(signedDecreeEntryPrefab, signingWallAnchor);
                float yOffset = signingWallAnchor.childCount * 0.15f;
                entry.transform.localPosition = new Vector3(0f, yOffset, 0f);
            }

            FlashColor(new Color(1f, 0.84f, 0f), 1f);  // gold flash on signing
        }

        // ─── Decree vetoed → Veto Chamber ────────────────────────────────────────

        protected override void OnDecreeRevoked(SpatialEvent evt)
        {
            base.OnDecreeRevoked(evt);

            if (vetoedDecreeEntryPrefab != null && vetoChamber != null)
                Instantiate(vetoedDecreeEntryPrefab, vetoChamber);

            Debug.Log($"[Hera] Decree vetoed/revoked — {evt.decree_id} added to Veto Chamber");
        }

        // ─── Private ──────────────────────────────────────────────────────────────

        private void SetMembraneColors()
        {
            if (consentMembranes == null || consentMembranes.Length == 0) return;

            Color[] palette = { sessionMembraneColor, persistentMembraneColor, eternalMembraneColor };

            for (int i = 0; i < consentMembranes.Length; i++)
            {
                if (consentMembranes[i] == null) continue;
                consentMembranes[i].material.color = palette[i % palette.Length];
            }
        }

        private IEnumerator PulseMembranes()
        {
            for (int pulse = 0; pulse < 3; pulse++)
            {
                foreach (var m in consentMembranes)
                    if (m != null) m.material.color = Color.white;

                yield return new WaitForSeconds(0.15f);
                SetMembraneColors();
                yield return new WaitForSeconds(0.15f);
            }
        }
    }
}
