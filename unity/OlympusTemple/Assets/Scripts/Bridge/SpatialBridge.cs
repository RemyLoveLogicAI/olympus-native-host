using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using NativeWebSocket;
using Newtonsoft.Json;

namespace Olympus.Bridge
{
    /// <summary>
    /// SpatialBridge — WebSocket client connecting the Unity spatial layer
    /// to the LangGraph Python backend via the Olympus Spatial Event Schema.
    ///
    /// Attach to a persistent GameObject in OlympusTemple_Root.
    /// Configure serverUrl to point at the Olympus API WebSocket endpoint.
    ///
    /// Bidirectional event flow:
    ///   Core → Spatial : SpatialEvent messages (decree signed, dream started, etc.)
    ///   Spatial → Core : PrayerEvent, EmphasisUpdate, RevocationGesture
    /// </summary>
    public class SpatialBridge : MonoBehaviour
    {
        public static SpatialBridge Instance { get; private set; }

        [Header("Connection")]
        [Tooltip("ws://host:port/api/olympus/spatial-ws")]
        public string serverUrl = "ws://localhost:3001/api/olympus/spatial-ws";

        [Tooltip("Seconds between reconnect attempts")]
        public float reconnectDelay = 3f;

        [Header("Status")]
        [SerializeField] private bool _connected;
        public bool Connected => _connected;

        // ─── Events ───────────────────────────────────────────────────────────────

        public event Action<SpatialEvent> OnSpatialEvent;
        public event Action OnConnected;
        public event Action OnDisconnected;

        // ─── Private ──────────────────────────────────────────────────────────────

        private WebSocket _ws;
        private bool _reconnecting;

        // ─── Unity Lifecycle ──────────────────────────────────────────────────────

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        private void Start()
        {
            StartCoroutine(Connect());
        }

        private void Update()
        {
#if !UNITY_WEBGL || UNITY_EDITOR
            _ws?.DispatchMessageQueue();
#endif
        }

        private void OnDestroy()
        {
            _ws?.Close();
        }

        // ─── Connection ───────────────────────────────────────────────────────────

        private IEnumerator Connect()
        {
            _reconnecting = false;
            Debug.Log($"[SpatialBridge] Connecting to {serverUrl}");

            _ws = new WebSocket(serverUrl);

            _ws.OnOpen += () =>
            {
                _connected = true;
                Debug.Log("[SpatialBridge] Connected");
                OnConnected?.Invoke();
            };

            _ws.OnClose += (code) =>
            {
                _connected = false;
                Debug.Log($"[SpatialBridge] Disconnected (code={code})");
                OnDisconnected?.Invoke();
                if (!_reconnecting) StartCoroutine(Reconnect());
            };

            _ws.OnError += (err) =>
            {
                Debug.LogWarning($"[SpatialBridge] Error: {err}");
            };

            _ws.OnMessage += (bytes) =>
            {
                var json = System.Text.Encoding.UTF8.GetString(bytes);
                HandleMessage(json);
            };

            yield return _ws.Connect();
        }

        private IEnumerator Reconnect()
        {
            _reconnecting = true;
            Debug.Log($"[SpatialBridge] Reconnecting in {reconnectDelay}s…");
            yield return new WaitForSeconds(reconnectDelay);
            StartCoroutine(Connect());
        }

        // ─── Inbound ──────────────────────────────────────────────────────────────

        private void HandleMessage(string json)
        {
            try
            {
                var evt = JsonConvert.DeserializeObject<SpatialEvent>(json);
                if (evt == null) return;

                // Dispatch on main thread (we're already on main thread via DispatchMessageQueue)
                OnSpatialEvent?.Invoke(evt);

                Debug.Log($"[SpatialBridge] ← {evt.event_type} | god={evt.god} | decree={evt.decree_id}");
            }
            catch (Exception ex)
            {
                Debug.LogError($"[SpatialBridge] Parse error: {ex.Message}\n{json}");
            }
        }

        // ─── Outbound: Prayer ─────────────────────────────────────────────────────

        /// <summary>
        /// Send a Prayer from the spatial layer to the LangGraph backend.
        /// Called by PrayerInteraction.cs after voice recognition or gesture.
        /// </summary>
        public void SendPrayer(string text, string targetGod = null, string source = "voice")
        {
            if (!_connected)
            {
                Debug.LogWarning("[SpatialBridge] Cannot send prayer — not connected");
                return;
            }

            var prayer = new PrayerEvent
            {
                event_type  = SpatialEventTypes.PrayerIssued,
                prayer_text = text,
                target_god  = targetGod,
                source      = source,
                timestamp   = DateTime.UtcNow.ToString("O")
            };

            var json = JsonConvert.SerializeObject(prayer);
            _ws.SendText(json);
            Debug.Log($"[SpatialBridge] → prayer: \"{text}\" → {targetGod ?? "Zeus hub"}");
        }

        // ─── Outbound: Revocation ─────────────────────────────────────────────────

        public void SendRevocation(string decreeId, string revocationColor = "RED")
        {
            if (!_connected) return;

            var evt = new
            {
                event_type       = "revocation_gesture",
                decree_id        = decreeId,
                revocation_color = revocationColor,
                timestamp        = DateTime.UtcNow.ToString("O")
            };

            _ws.SendText(JsonConvert.SerializeObject(evt));
            Debug.Log($"[SpatialBridge] → revocation: {decreeId} ({revocationColor})");
        }

        // ─── Outbound: Emphasis Altar ─────────────────────────────────────────────

        public void SendEmphasisUpdate(string god, float value)
        {
            if (!_connected) return;

            var evt = new
            {
                event_type     = "emphasis_update",
                god            = god,
                emphasis_value = value,
                timestamp      = DateTime.UtcNow.ToString("O")
            };

            _ws.SendText(JsonConvert.SerializeObject(evt));
        }
    }
}
