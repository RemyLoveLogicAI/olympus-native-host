#!/usr/bin/env bash

# Spatial UI Fidelity Phased Polling Script
# Incremental polling to avoid recursive traversal crash

SURFACE_ID=$1
PID=$2

# Define branch paths for incremental polling to avoid full snapshot crashes
BRANCHES=("root" "CouncilAmphitheater" "ForgeLane")

echo "Starting phased polling for surface: $SURFACE_ID"
for branch in "${BRANCHES[@]}"; do
  echo "Polling branch: $branch"
  # Use mcp tool to fetch partial state if possible, or simulate polling logic
  # Using filter to probe specific nodes without full traversal
  mcp --tool mcp__cua_driver_get_window_state \
      --pid "$PID" \
      --window_id 1 \
      --capture_mode "ax" \
      --query "$branch"
  sleep 1
done
