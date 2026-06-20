import { pgTable, text, integer, real, boolean, timestamp, jsonb, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const godsTable = pgTable("gods", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  surface: text("surface").notNull(),
  status: text("status").notNull().default("idle"),
  emphasis: integer("emphasis").notNull().default(5),
  temperature: real("temperature").notNull().default(0.5),
  activeDecrees: integer("active_decrees").notNull().default(0),
  pendingProposals: integer("pending_proposals").notNull().default(0),
  lastDecision: text("last_decision"),
  lastDecisionTime: text("last_decision_time"),
  hasDissent: boolean("has_dissent").notNull().default(false),
  color: text("color").notNull(),
});

export const decreesTable = pgTable("decrees", {
  id: text("id").primaryKey(),
  god: text("god").notNull(),
  domain: text("domain").notNull(),
  content: text("content").notNull(),
  state: text("state").notNull().default("PROPOSED"),
  heraStamp: text("hera_stamp"),
  dissent: text("dissent"),
  consentScope: text("consent_scope").notNull().default("session"),
  proposedAt: text("proposed_at").notNull(),
  signedAt: text("signed_at"),
  revocationColor: text("revocation_color"),
});

export const eventsTable = pgTable("events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  surface: text("surface").notNull(),
  content: text("content").notNull(),
  god: text("god"),
  color: text("color").notNull().default("#88C0D0"),
  timestamp: text("timestamp").notNull(),
  isAnomaly: boolean("is_anomaly").notNull().default(false),
});

export const dreamEntriesTable = pgTable("dream_entries", {
  id: text("id").primaryKey(),
  cycleId: text("cycle_id").notNull(),
  scenario: text("scenario").notNull(),
  narrative: text("narrative").notNull(),
  speculative: boolean("speculative").notNull().default(true),
  confidence: real("confidence").notNull().default(0.5),
  candidateType: text("candidate_type").notNull().default("strategic"),
  dreamedAt: text("dreamed_at").notNull(),
});

export const insertDecreeSchema = createInsertSchema(decreesTable).omit({ id: true });
export type InsertDecree = z.infer<typeof insertDecreeSchema>;
export type Decree = typeof decreesTable.$inferSelect;

export const insertEventSchema = createInsertSchema(eventsTable).omit({ id: true });
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type OlympusEvent = typeof eventsTable.$inferSelect;

export type God = typeof godsTable.$inferSelect;
export type DreamEntry = typeof dreamEntriesTable.$inferSelect;
