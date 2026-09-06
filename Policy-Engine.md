# Policy Engine

Timonel includes an optional plugin-based policy engine for validating synthesized Kubernetes
manifests before a Helm chart is written.

The policy engine is not required for normal chart generation.

## Basic usage

```typescript
import { PolicyEngine, Rutter } from 'timonel';

const policyEngine = new PolicyEngine({
  timeout: 5000,
  parallel: true,
  failFast: false,
});

await policyEngine.use(myPlugin);

const chart = new Rutter({
  meta: {
    name: 'orders',
    version: '1.0.0',
  },
  policyEngine,
});

await chart.write('./dist/orders');
```

`Rutter` validates the cdk8s-synthesized manifests before Timonel's normal label enrichment and chart
writing. A blocking policy result stops generation.

## Plugin contract

```typescript
interface PolicyPlugin {
  readonly name: string;
  readonly version: string;
  readonly description?: string;
  readonly configSchema?: JSONSchema;
  readonly metadata?: PluginMetadata;

  validate(
    manifests: unknown[],
    context: ValidationContext,
  ): Promise<PolicyViolation[]>;
}
```

A violation has this shape:

```typescript
interface PolicyViolation {
  readonly plugin: string;
  readonly severity: 'error' | 'warning' | 'info';
  readonly message: string;
  readonly resourcePath?: string;
  readonly field?: string;
  readonly suggestion?: string;
  readonly context?: Record<string, unknown>;
}
```

Only `error` severity contributes to the engine's blocking `violations` collection. Warning/info
results are collected separately as warnings.

## Default behavior

Unless overridden:

```text
timeout:              5000 ms
parallel:             false
failFast:             false
gracefulDegradation:  true
```

Default retry behavior is:

```text
maxAttempts:          3
baseDelay:            1000 ms
backoffMultiplier:    2
maxDelay:             10000 ms
retryOnTimeout:       true
retryOnPluginError:   false
```

## Graceful degradation

`gracefulDegradation: true` does not silently ignore a failed plugin. A plugin execution failure is
converted into an `error` violation with diagnostic context.

That means the final policy result remains invalid even though the engine can continue processing
other plugins.

Set `gracefulDegradation: false` when plugin execution failures should throw immediately instead.

## Fail fast

```typescript
const engine = new PolicyEngine({
  failFast: true,
});
```

Sequential validation stops after the first plugin produces an error violation. Parallel execution
has different timing characteristics because work may already be in flight.

## Parallel execution

```typescript
const engine = new PolicyEngine({
  parallel: true,
  parallelOptions: {
    maxConcurrency: 4,
  },
});
```

Use parallel execution for independent plugins. Do not make plugins depend on execution order.

## Direct validation

You can validate manifests without `Rutter`:

```typescript
const result = await engine.validate(manifests, {
  name: 'orders',
  version: '1.0.0',
});

if (!result.valid) {
  throw new Error(engine.formatResult(result));
}
```

The current input checks limit a validation call to at most 1000 manifests and reject individual
serialized manifests larger than 100 KB.

## Result shape

```typescript
interface PolicyResult {
  readonly valid: boolean;
  readonly violations: PolicyViolation[];
  readonly warnings: PolicyWarning[];
  readonly metadata: ValidationMetadata;
  readonly summary?: ResultSummary;
}
```

Metadata includes execution time, plugin count, manifest count, and the validation start time.

## Formatters

The package exports built-in formatters including:

```text
DefaultResultFormatter
JsonResultFormatter
CompactResultFormatter
GitHubActionsResultFormatter
SarifResultFormatter
```

You can configure a formatter on the engine or call the exported formatter utilities directly.

## Cache

The engine computes manifest and plugin/config hashes and can cache validation results through
`ValidationCache`.

Monitoring helpers include:

```typescript
engine.getCacheStats();
engine.invalidateCache({ all: true });
engine.clearCacheStats();
```

Do not assume cached validation covers a changed external dependency inside a plugin unless that
dependency is represented in the plugin/config hash or you invalidate the cache appropriately.

## Error context

For diagnostics:

```typescript
engine.generateErrorContext(violation);
engine.generateErrorReport(violation);
```

Keep plugin-provided context free of credentials and sensitive manifest payloads.

## Configuration

Plugin configuration can come from plugin defaults, environment variables, and inline options. The
current file-loading hooks in `ConfigurationLoader` are placeholders and do not yet load JSON/YAML
configuration files.

See [Policy Configuration](Policy-Configuration) for the actual supported precedence.

## Related pages

- [Policy Configuration](Policy-Configuration)
- [Plugin Development](Plugin-Development)
- [Policy Examples](Policy-Examples)
