# Plugin Development

A Timonel policy plugin is a small asynchronous validator that receives synthesized Kubernetes
manifests plus a validation context and returns structured violations.

## Minimal plugin

```typescript
import type {
  PolicyPlugin,
  PolicyViolation,
  ValidationContext,
} from 'timonel';

export const requireOwnerLabel: PolicyPlugin = {
  name: 'require-owner-label',
  version: '1.0.0',
  description: 'Require an ownership label on Kubernetes resources',

  async validate(
    manifests: unknown[],
    _context: ValidationContext,
  ): Promise<PolicyViolation[]> {
    const violations: PolicyViolation[] = [];

    for (const [index, manifest] of manifests.entries()) {
      if (!manifest || typeof manifest !== 'object') continue;

      const resource = manifest as {
        metadata?: {
          labels?: Record<string, string>;
        };
      };

      if (!resource.metadata?.labels?.['example.com/owner']) {
        violations.push({
          plugin: 'require-owner-label',
          severity: 'error',
          message: 'Resource is missing example.com/owner',
          resourcePath: `manifests[${index}]`,
          field: 'metadata.labels',
          suggestion: 'Set example.com/owner to the owning team',
        });
      }
    }

    return violations;
  },
};
```

## Required members

Every plugin must provide:

```text
name
version
validate(manifests, context)
```

Optional members:

```text
description
configSchema
metadata
```

## ValidationContext

Plugins receive:

```typescript
interface ValidationContext {
  readonly chart: ChartMetadata;
  readonly kubernetesVersion?: string;
  readonly environment?: string;
  readonly config?: Record<string, unknown>;
  readonly logger: TimonelLogger;
}
```

Use `context.logger` instead of `console.*` for normal plugin diagnostics.

## Configuration

Define safe defaults in metadata:

```typescript
metadata: {
  defaultConfig: {
    label: 'example.com/owner',
    severity: 'error',
  },
}
```

Read merged configuration from:

```typescript
context.config
```

If the plugin has structured configuration, declare `configSchema`:

```typescript
configSchema: {
  type: 'object',
  properties: {
    label: { type: 'string' },
  },
  required: ['label'],
  additionalProperties: false,
}
```

See [Policy Configuration](Policy-Configuration) for the current supported sources and
precedence.

## Severity

Use:

```text
error    blocks a valid policy result
warning  advisory
info     advisory
```

Do not use `error` for purely informational style preferences if consumers are expected to run the
policy in CI.

## Error handling

Prefer returning a violation for a policy failure and throwing only when the plugin itself cannot
execute correctly.

For example:

```typescript
if (missingRequiredLabel) {
  return [{
    plugin: this.name,
    severity: 'error',
    message: 'Required label is missing',
  }];
}
```

A thrown error is handled according to `gracefulDegradation` and retry configuration.

## Timeouts and retries

The engine imposes a timeout around each plugin attempt. Avoid unbounded network calls or subprocess
work inside a plugin.

If a plugin calls an external service:

- give that client its own bounded timeout;
- make retry behavior explicit;
- avoid retrying permanent validation failures;
- consider how external state interacts with Timonel's validation cache.

## Determinism

A good policy plugin is deterministic for the same manifest/config input. Determinism improves:

- cache correctness;
- CI reproducibility;
- local/remote parity;
- incident debugging.

If a plugin depends on external state, document that clearly and invalidate or disable caching when
needed.

## Security

Do not:

- log credentials or complete Secret payloads;
- execute shell commands assembled from manifest fields;
- trust filenames, URLs, or identifiers from manifests without validation;
- mutate the input manifest as a side effect of validation;
- return sensitive data in `PolicyViolation.context`.

## Unit testing

Test the plugin directly:

```typescript
import { describe, expect, it } from 'vitest';

it('reports missing owner labels', async () => {
  const violations = await requireOwnerLabel.validate(
    [
      {
        apiVersion: 'v1',
        kind: 'ConfigMap',
        metadata: { name: 'example' },
      },
    ],
    testContext,
  );

  expect(violations).toHaveLength(1);
  expect(violations[0]?.severity).toBe('error');
});
```

Also test:

- valid resources;
- malformed/partial resources;
- plugin configuration;
- multiple manifests;
- warning/info behavior;
- thrown-error behavior where applicable.

## Integration testing with PolicyEngine

```typescript
const engine = new PolicyEngine({
  timeout: 1000,
});

await engine.use(requireOwnerLabel);

const result = await engine.validate(manifests, {
  name: 'plugin-test',
  version: '1.0.0',
});

expect(result.valid).toBe(false);
```

## Packaging an external plugin

An external npm package should:

- declare Timonel compatibility clearly;
- export a typed `PolicyPlugin` or factory;
- avoid bundling a second incompatible Timonel runtime unless necessary;
- document configuration and failure behavior;
- publish tests and source/repository metadata;
- follow SemVer for its own configuration and violation contracts.

There is no special Timonel plugin registry service required for runtime loading: a consumer can
import a plugin and pass it to `engine.use()`.
