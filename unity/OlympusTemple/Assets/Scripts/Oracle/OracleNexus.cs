using System.Collections;
using UnityEngine;
using Olympus.Bridge;

namespace Olympus.Oracle
{
    /// <summary>
    /// OracleNexus — Prometheus Recursion Engine spatial form.
    /// Located at the geometric center of the Agora.
    /// Geometry mutates based on PRE cycle state.
    /// </summary>
    public class OracleNexus : MonoBehaviour
    {
        [Header("Geometry")]
        public MeshFilter   nexusMeshFilter;
        public Renderer     nexusRenderer;
        public float        baseRotationSpeed = 15f;
        public float        thinkingRotationSpeed = 3f;
        public float        outputRotationSpeed = 60f;

        [Header("PRE State Lighting")]
        public Light nexusLight;
        public Color idleColor    = new Color(0.5f, 0.2f, 0.8f);
        public Color ingesting    = new Color(0.2f, 0.6f, 1f);
        public Color shifting     = new Color(1f, 0.8f, 0.1f);
        public Color outputColor  = new Color(1f, 1f, 1f);

        [Header("Sacred Text Column")]
        public GameObject sacredTextColumnPrefab;
        public Transform  agoraCenter;

        [Header("Scale Breathing")]
        public float breatheSpeed  = 0.8f;
        public float breatheAmount = 0.05f;

        // ─── State ────────────────────────────────────────────────────────────────

        private enum NexusState { Idle, Ingesting, Shifting, Output, Collapsed }
        private NexusState _state = NexusState.Idle;

        private Vector3    _baseScale;
        private float      _currentRotSpeed;

        // ─── Lifecycle ────────────────────────────────────────────────────────────

        private void Start()
        {
            _baseScale        = transform.localScale;
            _currentRotSpeed  = baseRotationSpeed;

            if (nexusLight != null) nexusLight.color = idleColor;
        }

        private void Update()
        {
            transform.Rotate(Vector3.up, _currentRotSpeed * Time.deltaTime, Space.World);
            transform.Rotate(Vector3.right, _currentRotSpeed * 0.4f * Time.deltaTime, Space.Self);

            // Breathing
            float breath = 1f + Mathf.Sin(Time.time * breatheSpeed) * breatheAmount;
            transform.localScale = _baseScale * breath;
        }

        // ─── PRE Cycle handlers ───────────────────────────────────────────────────

        public void OnPreCycleStarted(SpatialEvent evt)
        {
            Debug.Log("[OracleNexus] PRE cycle started — context ingestion phase");
            TransitionTo(NexusState.Ingesting);
        }

        public void OnReflectionShift(SpatialEvent evt)
        {
            Debug.Log("[OracleNexus] Phase-shift analysis — geometry reconfiguring");
            TransitionTo(NexusState.Shifting);
        }

        public void OnPreCycleOutput(SpatialEvent evt)
        {
            Debug.Log("[OracleNexus] Sacred Text output — light column rising");
            TransitionTo(NexusState.Output);
            StartCoroutine(EmitSacredTextColumn());
        }

        // ─── State transitions ────────────────────────────────────────────────────

        private void TransitionTo(NexusState state)
        {
            _state = state;

            switch (state)
            {
                case NexusState.Idle:
                    _currentRotSpeed = baseRotationSpeed;
                    SetLight(idleColor, 2f);
                    StartCoroutine(ScaleTo(_baseScale, 0.5f));
                    break;

                case NexusState.Ingesting:
                    _currentRotSpeed = thinkingRotationSpeed;
                    SetLight(ingesting, 4f);
                    StartCoroutine(ScaleTo(_baseScale * 1.4f, 2f));  // expand during ingestion
                    break;

                case NexusState.Shifting:
                    _currentRotSpeed = baseRotationSpeed * 1.5f;
                    SetLight(shifting, 5f);
                    StartCoroutine(CollapseThenExpand());
                    break;

                case NexusState.Output:
                    _currentRotSpeed = outputRotationSpeed;
                    SetLight(outputColor, 8f);
                    break;
            }
        }

        // ─── Visual effects ───────────────────────────────────────────────────────

        private IEnumerator EmitSacredTextColumn()
        {
            if (sacredTextColumnPrefab == null || agoraCenter == null) yield break;

            var col = Instantiate(sacredTextColumnPrefab, agoraCenter.position, Quaternion.identity);

            yield return new WaitForSeconds(5f);

            // Return to idle after sacred text cycle
            Destroy(col);
            TransitionTo(NexusState.Idle);
        }

        private IEnumerator CollapseThenExpand()
        {
            // Collapse inward
            yield return ScaleTo(_baseScale * 0.5f, 0.8f);
            yield return new WaitForSeconds(0.3f);
            // Re-expand in new form (geometry has "changed")
            yield return ScaleTo(_baseScale * 1.2f, 1.2f);
        }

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
            _baseScale = target;
        }

        private void SetLight(Color color, float intensity)
        {
            if (nexusLight == null) return;
            nexusLight.color = color;
            nexusLight.intensity = intensity;
        }
    }
}
