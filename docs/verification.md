# Verification & Safety

## Automated Test Harness

We verify all TypeScript interfaces, declaration generators, runtime validations, and ledger entry checks using a script-based test harness:

```bash
bash scripts/run_tests.sh
```

## Spatial Fidelity & Accessibility Audit

To guarantee the spatial canvas is accessible to assistive technologies, we implement the Accessibility Audit Protocol:

1. **Accessibility Hierarchy Audits**: Ensure every spatial surface has distinct label elements.
2. **Pre-render Checks**: Prevent orphaned elements from taking focus in the spatial layout tree.
