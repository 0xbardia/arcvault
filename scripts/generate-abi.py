#!/usr/bin/env python3
"""Deterministically generate the ArcVault ABI export for packages/contracts.

Reads the compiled artifact emitted by `forge build` and writes the ABI as JSON into
packages/contracts/src/abi/ArcVault.json. Run via `pnpm contracts:artifacts` after a
successful `pnpm contracts:build`. The output is deterministic (sorted keys) so changes
are reviewable in version control.

No deployment metadata is generated here; deployments are empty until a verified
onchain deployment exists in a later phase.
"""

import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ARTIFACT = REPO_ROOT / "contracts" / "out" / "ArcVault.sol" / "ArcVault.json"
OUTPUT = REPO_ROOT / "packages" / "contracts" / "src" / "abi" / "ArcVault.json"


def main() -> int:
    if not ARTIFACT.exists():
        print(
            f"ERROR: artifact not found at {ARTIFACT}. Run `pnpm contracts:build` first.",
            file=sys.stderr,
        )
        return 1

    data = json.loads(ARTIFACT.read_text())
    abi = data["abi"]

    # Deterministic output: 2-space indent, sorted keys, trailing newline.
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(abi, indent=2, sort_keys=True) + "\n")

    print(f"Generated {OUTPUT.relative_to(REPO_ROOT)} ({OUTPUT.stat().st_size} bytes)")
    print(f"  ABI items: {len(abi)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
