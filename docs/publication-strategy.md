# Publication strategy

The current tree is sanitized and contains no detected secrets. Earlier private commits contained non-secret operational details, so a fresh public repository is recommended rather than publishing the private development history.

## Recommended approach

1. Preserve the private repository and its history privately.
2. Export the final sanitized tree without `.git`, ignored files, browser profiles or local environments.
3. Verify the export with secret, operational-reference, dependency and build scans.
4. Create the first public commit in a new repository after owner approval.
5. Add the approved GitHub remote only at publication time and verify its URL before pushing.

The trade-off is loss of public historical context; internal history remains available to maintainers privately. Do not copy private remotes, `.env` files, deployment artifacts or Git objects into the public repository.
