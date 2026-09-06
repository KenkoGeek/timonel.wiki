# Contributing

The repository's `AGENTS.md` is the normative engineering guide for both human and AI
contributions. Read it before changing Timonel.

## Development setup

```bash
git clone https://github.com/KenkoGeek/timonel.git
cd timonel
pnpm install --frozen-lockfile
pnpm ci:check
pnpm test:unit
```

Supported CI runtimes are:

```text
Node 22.22.2
Node 24.15.0
Node 26
```

## Architecture expectations

For Kubernetes resources, prefer:

1. cdk8s-plus constructs;
2. cdk8s `ApiObject` with a typed spec;
3. a focused reusable Timonel abstraction;
4. raw YAML only as a legacy escape hatch.

Do not add a new convenience API by weakening TypeScript safety.

## Public API changes

A public API claim must be true in both runtime behavior and generated declarations.

For a typed public API:

- add compile-time consumer tests;
- verify valid examples compile;
- verify invalid examples fail intentionally;
- inspect generated `.d.ts` when relevant;
- test the same behavior at runtime.

## Helm changes

Generated Helm is product output. Test the final chart, not just intermediate JavaScript objects.

For resource/template changes, use focused synthesis assertions and, where appropriate:

```bash
helm lint <chart-dir>
helm template test <chart-dir>
```

## Required checks

Run the relevant subset of:

```bash
pnpm install --frozen-lockfile
pnpm ci:check
pnpm test:unit
pnpm test:integration
pnpm test:coverage
pnpm md:lint
pnpm doc:coverage:validate
pnpm security:audit
pnpm pack
```

Performance tests are intentionally separate from coverage instrumentation.

## Git workflow

`main` is the permanent trunk. Normal work goes through a short-lived branch and pull request.

```bash
git switch -c fix/my-change
# work, test, commit
git push -u origin fix/my-change
```

Do not push ordinary development directly to protected `main`.

## Commit format

Timonel uses Conventional Commits and requires a scope.

Allowed types are:

```text
feat fix docs style refactor perf test chore ci build revert
```

Allowed scopes are:

```text
core cli helm network umbrella examples docs ci deps release
aws azure gcp onprem security
```

Examples:

```text
fix(helm): preserve nested values proxy paths
feat(aws): add typed resource helper
docs(docs): refresh migration guidance
ci(ci): tighten release permissions
```

Commit hooks validate formatting, type safety, security checks, documentation coverage, and commit
message format as applicable.

## Pull request scope

Keep PRs focused. Avoid mixing:

- dependency upgrades;
- architecture changes;
- unrelated bug fixes;
- release-system changes;
- broad cleanup.

A focused PR is easier to validate, review, and revert.

## Security

Treat caller-controlled names, paths, manifest data, Helm fragments, and destinations as untrusted.

Do not:

- build shell commands from untrusted input;
- log credentials or complete Secret values;
- silence audit findings to make CI green;
- claim a validator guarantees more than it actually checks.

## Dependency changes

When upgrading dependencies:

- verify Node engine compatibility;
- run the complete supported test matrix when compatibility is affected;
- inspect package output;
- keep runtime dependencies in `dependencies` only when consumers need them;
- remove unused dependencies rather than carrying them indefinitely.

GitHub Actions must remain pinned to immutable full commit SHAs.

## SemVer

Use the code change, not a fabricated commit, to drive the release level:

- `fix` normally produces a patch;
- `feat` normally produces a minor;
- breaking changes require a major release signal.

Public removals should normally be deprecated before they disappear.

## Release flow

Merging does not directly create a stable release. A successful `main` CI run may publish a canary.
Stable publication is an explicit approved workflow.

See [Release and Versioning](Release-and-Versioning).

## Documentation changes

Update README/wiki/API examples when a public workflow changes. Examples are executable
specifications: do not document APIs that the published declarations cannot compile.
