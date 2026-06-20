import { db, godsTable, decreesTable, eventsTable, dreamEntriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("🌱 Seeding database...");

  const godCount = await db.select().from(godsTable);
  if (godCount.length > 0) {
    console.log("Database already seeded. Skipping.");
    return;
  }

  const GODS = [
    { id: "zeus", name: "Zeus", domain: "GOVERNANCE", surface: "COUNCIL", status: "active" as const, emphasis: 80, temperature: 0.3, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#EBCB8B" },
    { id: "hera", name: "Hera", domain: "CONSENT KERNEL", surface: "GATE", status: "active" as const, emphasis: 90, temperature: 0.2, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#D08770" },
    { id: "athena", name: "Athena", domain: "MEMORY & STRATEGY", surface: "COUNCIL", status: "active" as const, emphasis: 70, temperature: 0.6, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#A3BE8C" },
    { id: "hephaestus", name: "Hephaestus", domain: "FORGE & EXECUTION", surface: "FORGE", status: "active" as const, emphasis: 55, temperature: 0.8, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#D08770" },
    { id: "hermes", name: "Hermes", domain: "MESSAGE BUS", surface: "BUS", status: "active" as const, emphasis: 60, temperature: 0.4, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#88C0D0" },
    { id: "apollo", name: "Apollo", domain: "ORACLE & EVAL", surface: "ORACLE", status: "active" as const, emphasis: 65, temperature: 0.3, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#EBCB8B" },
    { id: "morpheus", name: "Morpheus", domain: "DREAM ENGINE", surface: "COUNCIL", status: "active" as const, emphasis: 65, temperature: 1.2, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#B48EAD" },
    { id: "hades", name: "Hades", domain: "AUDIT CHAIN", surface: "COUNCIL", status: "active" as const, emphasis: 75, temperature: 0.2, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#4C566A" },
    { id: "ares", name: "Ares", domain: "RED TEAM", surface: "COUNCIL", status: "active" as const, emphasis: 50, temperature: 1.0, activeDecrees: 0, pendingProposals: 0, hasDissent: false, color: "#BF616A" },
  ];

  await db.insert(godsTable).values(GODS);
  console.log(`Inserted ${GODS.length} gods.`);

  const DECREES = [
    { id: "dcr-1", god: "hermes", domain: "MESSAGE BUS", content: "Consolidate MCP profiles for efficiency.", state: "SIGNED" as const, proposedAt: new Date(Date.now() - 3600000 * 5).toISOString(), signedAt: new Date(Date.now() - 3600000 * 4).toISOString(), consentScope: "persistent" as const },
    { id: "dcr-2", god: "athena", domain: "MEMORY", content: "Implement procedural memory minimalism.", state: "SIGNED" as const, proposedAt: new Date(Date.now() - 3600000 * 10).toISOString(), signedAt: new Date(Date.now() - 3600000 * 8).toISOString(), consentScope: "persistent" as const },
    { id: "dcr-3", god: "apollo", domain: "ORACLE", content: "Update evaluation rubric to v2.1.", state: "SIGNED" as const, proposedAt: new Date(Date.now() - 3600000 * 2).toISOString(), signedAt: new Date(Date.now() - 3600000 * 1).toISOString(), consentScope: "cycle" as const },
    { id: "dcr-4", god: "ares", domain: "SECURITY", content: "Mandatory input validation for all MCP gateways.", state: "PROPOSED" as const, proposedAt: new Date().toISOString(), consentScope: "persistent" as const },
    { id: "dcr-5", god: "hera", domain: "CONSENT", content: "Restrict cross-project data boundaries.", state: "HERA_GATE" as const, proposedAt: new Date(Date.now() - 3600000 * 3).toISOString(), consentScope: "eternal" as const },
    { id: "dcr-6", god: "hephaestus", domain: "FORGE", content: "Auto-rotate auth tokens every 30 cycles.", state: "SIGNED" as const, proposedAt: new Date(Date.now() - 3600000 * 24).toISOString(), signedAt: new Date(Date.now() - 3600000 * 20).toISOString(), consentScope: "persistent" as const },
    { id: "dcr-7", god: "zeus", domain: "GOVERNANCE", content: "Arbitrate Ares vs Athena gateway dispute.", state: "SIGNED" as const, proposedAt: new Date(Date.now() - 3600000 * 6).toISOString(), signedAt: new Date(Date.now() - 3600000 * 5).toISOString(), consentScope: "persistent" as const },
    { id: "dcr-8", god: "morpheus", domain: "DREAM", content: "Increase dream cycle frequency to 2x nightly.", state: "SIGNED" as const, proposedAt: new Date(Date.now() - 3600000 * 12).toISOString(), signedAt: new Date(Date.now() - 3600000 * 11).toISOString(), consentScope: "cycle" as const },
    { id: "dcr-9", god: "hades", domain: "AUDIT", content: "Verify SHA-256 chain for cycle 42.", state: "AUDITED" as const, proposedAt: new Date(Date.now() - 3600000 * 2).toISOString(), signedAt: new Date(Date.now() - 3600000 * 1).toISOString(), consentScope: "persistent" as const },
    { id: "dcr-10", god: "ares", domain: "SECURITY", content: "Adversarial simulation #14 results published.", state: "NOTIFIED" as const, proposedAt: new Date(Date.now() - 3600000 * 1).toISOString(), consentScope: "session" as const },
  ];

  await db.insert(decreesTable).values(DECREES);
  console.log(`Inserted ${DECREES.length} decrees.`);

  const EVENTS = [];
  for (let i = 0; i < 50; i++) {
    const god = GODS[i % GODS.length];
    EVENTS.push({
      id: `evt-${i}`,
      type: i % 5 === 0 ? "ANOMALY" : "SYSTEM",
      surface: god.surface,
      content: `System event ${i} for ${god.name} domain.`,
      god: god.id,
      color: god.color,
      timestamp: new Date(Date.now() - i * 600000).toISOString(),
      isAnomaly: i % 5 === 0,
    });
  }
  await db.insert(eventsTable).values(EVENTS);
  console.log(`Inserted ${EVENTS.length} events.`);

  const DREAMS = [
    { id: "drm-1", cycleId: "cycle-1", scenario: "What if the message bus fails?", narrative: "Hermes found alternate routing via Apollo's oracle chain.", speculative: true, confidence: 0.85, candidateType: "architecture", dreamedAt: new Date(Date.now() - 86400000).toISOString() },
    { id: "drm-2", cycleId: "cycle-1", scenario: "Ares gains root access.", narrative: "Security protocols held, but identified a leak in Hephaestus' forge.", speculative: true, confidence: 0.92, candidateType: "security", dreamedAt: new Date(Date.now() - 86400000).toISOString() },
    { id: "drm-3", cycleId: "cycle-2", scenario: "Memory fragmentation in Athena.", narrative: "Suggested a defrag cycle every 10 cycles.", speculative: true, confidence: 0.78, candidateType: "optimization", dreamedAt: new Date().toISOString() },
    { id: "drm-4", cycleId: "cycle-2", scenario: "New god entrant: Poseidon.", narrative: "Data flow suggests a need for a liquidity/flow god.", speculative: true, confidence: 0.45, candidateType: "expansion", dreamedAt: new Date().toISOString() },
    { id: "drm-5", cycleId: "cycle-2", scenario: "Zeus steps down.", narrative: "Council structure remains stable under Athena's guidance.", speculative: true, confidence: 0.61, candidateType: "governance", dreamedAt: new Date().toISOString() },
  ];
  await db.insert(dreamEntriesTable).values(DREAMS);
  console.log(`Inserted ${DREAMS.length} dream entries.`);

  // Update god counts
  for (const god of GODS) {
    const active = DECREES.filter(d => d.god === god.id && (d.state === "SIGNED" || d.state === "AUDITED")).length;
    const pending = DECREES.filter(d => d.god === god.id && !["SIGNED", "AUDITED", "DEFERRED", "TOMBSTONED"].includes(d.state)).length;
    await db.update(godsTable).set({ activeDecrees: active, pendingProposals: pending }).where(eq(godsTable.id, god.id));
  }

  console.log("✅ Seed complete.");
}

seed().catch(err => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
