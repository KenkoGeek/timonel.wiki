# Policy Examples

These examples focus on small deterministic plugins that are easy to test and understand.

## Require a label

```typescript
const requireTeam: PolicyPlugin = {
  name: 'require-team',
  version: '1.0.0',

  async validate(manifests) {
    const violations: PolicyViolation[] = [];

    for (const [index, manifest] of manifests.entries()) {
      if (!manifest || typeof manifest !== 'object') continue;

      const resource = manifest as {
        metadata?: { labels?: Record<string, string> };
      };

      if (!resource.metadata?.labels?.['example.com/team']) {
        violations.push({
          plugin: 'require-team',
          severity: 'error',
          message: 'Missing example.com/team label',
          resourcePath: `manifests[${index}]`,
          field: 'metadata.labels',
        });
      }
    }

    return violations;
  },
};
```

## Warn on a mutable image tag

```typescript
const immutableImages: PolicyPlugin = {
  name: 'immutable-images',
  version: '1.0.0',

  async validate(manifests) {
    const violations: PolicyViolation[] = [];

    for (const [index, manifest] of manifests.entries()) {
      const resource = manifest as {
        spec?: {
          template?: {
            spec?: {
              containers?: Array<{ image?: string }>;
            };
          };
        };
      };

      for (const container of resource.spec?.template?.spec?.containers ?? []) {
        if (container.image?.endsWith(':latest')) {
          violations.push({
            plugin: 'immutable-images',
            severity: 'warning',
            message: `Mutable image tag: ${container.image}`,
            resourcePath: `manifests[${index}]`,
            field: 'spec.template.spec.containers[].image',
            suggestion: 'Use an immutable version or digest',
          });
        }
      }
    }

    return violations;
  },
};
```

Warnings do not make the policy result invalid by themselves.

## Configurable required annotations

```typescript
const requireAnnotations: PolicyPlugin = {
  name: 'require-annotations',
  version: '1.0.0',
  metadata: {
    defaultConfig: {
      annotations: ['example.com/owner'],
    },
  },
  configSchema: {
    type: 'object',
    properties: {
      annotations: { type: 'array' },
    },
    required: ['annotations'],
    additionalProperties: false,
  },

  async validate(manifests, context) {
    const required = (context.config?.annotations as string[] | undefined) ?? [];
    const violations: PolicyViolation[] = [];

    for (const [index, manifest] of manifests.entries()) {
      const resource = manifest as {
        metadata?: { annotations?: Record<string, string> };
      };

      for (const key of required) {
        if (!resource.metadata?.annotations?.[key]) {
          violations.push({
            plugin: 'require-annotations',
            severity: 'error',
            message: `Missing annotation ${key}`,
            resourcePath: `manifests[${index}]`,
            field: 'metadata.annotations',
          });
        }
      }
    }

    return violations;
  },
};
```

Configure it inline:

```typescript
const engine = new PolicyEngine({
  pluginConfig: {
    'require-annotations': {
      annotations: [
        'example.com/owner',
        'example.com/cost-center',
      ],
    },
  },
});
```

## Environment-aware rule

```typescript
const productionReplicas: PolicyPlugin = {
  name: 'production-replicas',
  version: '1.0.0',

  async validate(manifests, context) {
    if (context.environment !== 'production') {
      return [];
    }

    return manifests.flatMap((manifest, index) => {
      const deployment = manifest as {
        kind?: string;
        spec?: { replicas?: number };
      };

      if (deployment.kind !== 'Deployment') return [];
      if ((deployment.spec?.replicas ?? 0) >= 2) return [];

      return [{
        plugin: 'production-replicas',
        severity: 'error' as const,
        message: 'Production Deployment must have at least two replicas',
        resourcePath: `manifests[${index}]`,
        field: 'spec.replicas',
      }];
    });
  },
};
```

Select the environment on the engine:

```typescript
const engine = new PolicyEngine({
  environment: 'production',
});
```

## Multiple plugins

```typescript
const engine = new PolicyEngine({
  parallel: true,
  parallelOptions: {
    maxConcurrency: 4,
  },
});

await engine.use(requireTeam);
await engine.use(immutableImages);
await engine.use(productionReplicas);
```

Plugins should be independent; do not require one plugin to mutate data for another.

## GitHub Actions output

```typescript
import { GitHubActionsResultFormatter } from 'timonel';

const engine = new PolicyEngine({
  formatter: new GitHubActionsResultFormatter(),
});
```

The formatter is useful for CI-oriented output, while the policy decisions still come from plugin
violations.

## Testing pattern

For every plugin, cover both positive and negative cases:

```typescript
const valid = await engine.validate(validManifests, metadata);
expect(valid.valid).toBe(true);

const invalid = await engine.validate(invalidManifests, metadata);
expect(invalid.valid).toBe(false);
expect(invalid.violations).not.toHaveLength(0);
```

See [Plugin Development](Plugin-Development) for design and security guidance.
