using System;
using System.Collections.Generic;

namespace Olympus.Bridge
{
    // ─── Core Event Types ────────────────────────────────────────────────────────

    [Serializable]
    public class SpatialEvent
    {
        public string event_type;
        public string decree_id;
        public string god;
        public string spatial_action;
        public SpatialLocation location;
        public SpatialGeometry geometry;
        public string[] visual_fx;
        public string timestamp;
        public string source;
        public string prayer_text;
        public string message;
        public float emphasis_value;
    }

    [Serializable]
    public class SpatialLocation
    {
        public string domain;
        public float[] coordinates;
    }

    [Serializable]
    public class SpatialGeometry
    {
        public string type;
        public string style;
        public float scale;
        public string material;
    }

    // ─── Prayer Event (Spatial → Core) ───────────────────────────────────────────

    [Serializable]
    public class PrayerEvent
    {
        public string event_type;      // "prayer_issued"
        public string prayer_text;
        public string target_god;      // null = route to Zeus hub
        public string source;          // "voice" | "gesture" | "text"
        public string timestamp;
    }

    // ─── Full Event Type Registry ─────────────────────────────────────────────────

    public static class SpatialEventTypes
    {
        public const string PrayerIssued            = "prayer_issued";
        public const string DecreeManifested        = "decree_manifested";
        public const string DecreeDeferred          = "decree_deferred";
        public const string DecreeRevoked           = "decree_revoked";
        public const string DissentSpatialized      = "dissent_spatialized";
        public const string DreamRealmOpened        = "dream_realm_opened";
        public const string DreamRealmClosed        = "dream_realm_closed";
        public const string ConsentBoundaryUpdated  = "consent_boundary_updated";
        public const string PreCycleStarted         = "pre_cycle_started";
        public const string PreCycleOutput          = "pre_cycle_output";
        public const string OracleReflectionShift   = "oracle_reflection_shift";
        public const string GodDeliberating         = "god_deliberating";
        public const string ResourceReallocation    = "resource_reallocation";
        public const string ToolGenesis             = "tool_genesis";
        public const string RedTeamSimulating       = "red_team_simulating";
        public const string MemoryTombstoned        = "memory_tombstoned";
    }

    // ─── God Domain Names ─────────────────────────────────────────────────────────

    public static class GodDomains
    {
        public const string ZeusStormCitadel        = "zeus_storm_citadel";
        public const string HeraGrandHall           = "hera_grand_hall";
        public const string HephaestusForge         = "hephaestus_forge";
        public const string AthenaBlueprintLib      = "athena_blueprint_library";
        public const string HypnosMorpheusDream     = "hypnos_morpheus_dream";
        public const string AresColiseum            = "ares_coliseum";
    }
}
