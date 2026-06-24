// PAI Executive Cockpit — cmux Sidebar Integration
// Place this file at: .config/cmux/sidebars/pai-cockpit.swift
import SwiftUI

/// PAIWidget: The Executive Cockpit sidebar rendered inside the cmux terminal panel.
/// Displays live agent roster, swarm metrics, pulse indicator, and swarm controls.
struct PAIWidget: View {
    @State private var isSwarmRunning = true
    @State private var pulseOpacity: Double = 1.0
    @State private var activeAgentCount = 3
    @State private var pulseRate = "0.95 Hz"
    @State private var ledgerBlocks = 812

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {

            // ── Header
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("PAI EXECUTIVE COCKPIT")
                        .font(.system(.headline, design: .monospaced))
                        .foregroundColor(.primary)
                    Text("Consolidated · Memory Active")
                        .font(.system(.caption, design: .monospaced))
                        .foregroundColor(.secondary)
                }
                Spacer()
                Circle()
                    .fill(isSwarmRunning ? Color.green : Color.orange)
                    .frame(width: 8, height: 8)
                    .opacity(pulseOpacity)
                    .onAppear {
                        withAnimation(.easeInOut(duration: 0.9).repeatForever(autoreverses: true)) {
                            pulseOpacity = 0.2
                        }
                    }
            }
            .padding()
            .background(Color.white.opacity(0.04))
            .cornerRadius(8)

            Divider().opacity(0.2)

            // ── Swarm Metrics
            VStack(alignment: .leading, spacing: 6) {
                Text("SWARM METRICS")
                    .font(.system(.caption2, design: .monospaced))
                    .fontWeight(.bold)
                    .foregroundColor(.secondary)
                HStack(spacing: 8) {
                    MetricBox(title: "Agents", value: "\(activeAgentCount)")
                    MetricBox(title: "Pulse", value: pulseRate)
                    MetricBox(title: "Blocks", value: "\(ledgerBlocks)")
                }
            }
            .padding(.horizontal)

            Divider().opacity(0.2)

            // ── Agent Roster
            VStack(alignment: .leading, spacing: 6) {
                Text("ACTIVE ROSTER")
                    .font(.system(.caption2, design: .monospaced))
                    .fontWeight(.bold)
                    .foregroundColor(.secondary)
                    .padding(.horizontal)

                VStack(spacing: 6) {
                    AgentRow(name: "Hermes", role: "UI Orchestrator",      status: "Active",   icon: "paperplane.fill")
                    AgentRow(name: "Hera",   role: "Consent Ledger Guard", status: "Auditing", icon: "shield.fill")
                    AgentRow(name: "Hades",  role: "Offline Vault Sync",   status: "Sleeping", icon: "lock.fill")
                }
            }

            Spacer()

            // ── Controls
            VStack(spacing: 8) {
                Button {
                    isSwarmRunning.toggle()
                } label: {
                    Label(
                        isSwarmRunning ? "Pause Swarm" : "Resume Swarm",
                        systemImage: isSwarmRunning ? "pause.fill" : "play.fill"
                    )
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 7)
                    .background(isSwarmRunning ? Color.red.opacity(0.15) : Color.green.opacity(0.15))
                    .foregroundColor(isSwarmRunning ? .red : .green)
                    .cornerRadius(6)
                }
                .buttonStyle(.plain)

                Button {
                    print("[PAICockpit] Exporting verification receipts…")
                } label: {
                    Label("Export Receipts", systemImage: "doc.badge.ellipsis")
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 7)
                        .background(Color.blue.opacity(0.12))
                        .foregroundColor(.blue)
                        .cornerRadius(6)
                }
                .buttonStyle(.plain)
            }
            .padding()
        }
        .frame(minWidth: 240, maxWidth: 320, minHeight: 580)
        .background(Color.black.opacity(0.12))
        .cornerRadius(12)
    }
}

// ── Supporting Views

struct MetricBox: View {
    let title: String
    let value: String

    var body: some View {
        VStack(spacing: 2) {
            Text(value)
                .font(.system(.title3, design: .monospaced))
                .fontWeight(.semibold)
                .foregroundColor(.primary)
            Text(title)
                .font(.system(size: 9, design: .monospaced))
                .foregroundColor(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 6)
        .background(Color.white.opacity(0.03))
        .cornerRadius(6)
    }
}

struct AgentRow: View {
    let name: String
    let role: String
    let status: String
    let icon: String

    private var statusColor: Color {
        switch status {
        case "Active":   return .green
        case "Auditing": return .orange
        default:         return .gray
        }
    }

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .foregroundColor(.blue)
                .frame(width: 22, height: 22)
                .background(Color.blue.opacity(0.1))
                .cornerRadius(4)

            VStack(alignment: .leading, spacing: 1) {
                Text(name).font(.system(.body, design: .monospaced)).fontWeight(.medium)
                Text(role).font(.system(.caption2, design: .monospaced)).foregroundColor(.secondary)
            }

            Spacer()

            Text(status)
                .font(.system(.caption2, design: .monospaced))
                .padding(.horizontal, 6)
                .padding(.vertical, 2)
                .background(statusColor.opacity(0.15))
                .foregroundColor(statusColor)
                .cornerRadius(4)
        }
        .padding(.vertical, 5)
        .padding(.horizontal, 12)
        .background(Color.white.opacity(0.02))
        .cornerRadius(6)
        .padding(.horizontal)
    }
}
