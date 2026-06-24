# Deployment & Publication Guide

This document describes the steps required to compile, stage, and publish the Olympus Native Host dual-delivery package to the NPM registry and GitHub.

---

## 1. Production Compilation

Before releasing, ensure both the native Swift host and TypeScript bundle are compiled with release optimizations.

### Swift Native Host
Compile the macOS AppKit sidecar:
```bash
cd src/native/theater
swiftc -O main.swift OlympusHost.swift RendererBridge.swift -o OlympusNativeHost
```
This produces a compact, release-optimized executable `OlympusNativeHost` in the local directory.

### TypeScript Package
Compile TypeScript files:
```bash
npm run build
```
This compiles source modules under `src/` to JavaScript and declaration files under `dist/`.

---

## 2. Staging Package Files

The `package.json` configuration dictates which files are included in the published NPM package:
```json
"files": [
  "dist",
  "src/native",
  "LICENSE",
  "README.md"
]
```
Ensure all required files exist and there are no stray test files or configuration cache items in the output directories.

---

## 3. NPM Publication

The package is published under the scoped name `@olympus/native-host`. 

### Verification
Run a dry-run check to verify the archive contents:
```bash
npm publish --dry-run
```

### Publishing
Publish the package to the public NPM registry:
```bash
npm publish --access public
```

---

## 4. GitHub Release

The project uses GitHub for source tracking and release archiving.

1. **Tag the Release**:
   Create a conventional semver tag pointing to the release commit:
   ```bash
   git tag -a v0.1.0 -m "Release v0.1.0"
   git push origin v0.1.0
   ```

2. **Generate GitHub Release**:
   * Navigate to the GitHub repository releases page.
   * Draft a new release associated with the `v0.1.0` tag.
   * Attach the compiled macOS native sidecar executable `src/native/theater/OlympusNativeHost` as a release asset.
   * Describe changes, including UDS telemetry stream support and the 8-surface spatial cockpit UI.
