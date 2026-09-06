# API Reference

This page summarizes the public API exported from the package root. The generated `.d.ts` files in
the current package are the final authority for exact signatures.

## Rutter

`Rutter` is the primary chart abstraction.

```typescript
import { Rutter } from 'timonel';

const chart = new Rutter({
  meta: { name: 'api', version: '1.0.0' },
});
```

### RutterProps

```typescript
interface RutterProps {
  meta: ChartMetadata;
  scope?: Construct;
  chartProps?: cdk8s.ChartProps;
  namespace?: string;
  defaultValues?: Record<string, unknown>;
  envValues?: Record<string, Record<string, unknown>>;
  helpersTpl?: string | HelperDefinition[];
  cloudProvider?: 'aws';
  policyEngine?: PolicyEngine;
  singleManifestFile?: boolean;
  manifestPrefix?: string;
  logger?: TimonelLogger;
}
```

### ChartMetadata

```typescript
interface ChartMetadata {
  name: string;
  version: string;
  description?: string;
  home?: string;
  keywords?: string[];
  maintainers?: Array<{
    name: string;
    email?: string;
    url?: string;
  }>;
  sources?: string[];
}
```

`Rutter` metadata is intentionally smaller than `HelmChartWriter`'s `HelmChartMeta`. If you need
writer-only fields such as `appVersion`, `kubeVersion`, `icon`, or `dependencies`, use
`HelmChartWriter` directly or an umbrella API that accepts `HelmChartMeta`.

### Core methods

#### `getChart(): Chart`

Returns the real cdk8s chart so native cdk8s and cdk8s-plus constructs can be attached directly.

```typescript
new kplus.ConfigMap(chart.getChart(), 'Config', {
  metadata: { name: 'app-config' },
  data: { mode: 'production' },
});
```

#### `addManifest(object, id): ApiObject`

Adds an object-form Kubernetes manifest. Use this primarily for CRDs or custom resources without a
suitable upstream construct.

```typescript
chart.addManifest(
  {
    apiVersion: 'example.io/v1',
    kind: 'Widget',
    metadata: { name: 'sample' },
    spec: { enabled: true },
  },
  'Widget',
);
```

The string overload `addManifest(yaml, id)` is deprecated.

#### `addTemplateManifest(yaml, id): ApiObject`

Deprecated raw-template compatibility API. Its compatibility placeholder is excluded from
synthesized output. It is planned for removal in the next major release.

#### `addConditionalManifest(object, condition, id): ApiObject`

Adds an object manifest wrapped by a Helm condition. `condition` may be a values path such as
`feature.enabled` or a full Helm expression.

For new field-level templating, prefer typed `valuesRef<T>()` helpers where practical.

#### `toSynthArray(): Promise<SynthAsset[]>`

Synthesizes the chart into Timonel assets. This method always returns a Promise.

#### `toSynthArraySync(): SynthAsset[]`

Deprecated synchronous compatibility API. It throws when a policy engine is configured.

#### `write(outDir): Promise<void>`

Synthesizes and writes the complete Helm chart.

#### Metadata and values accessors

```typescript
chart.getMeta();
chart.getDefaultValues();
chart.getEnvValues();
chart.getAssets();
```

Returned metadata and values are copies of the stored top-level objects.

## ValuesRef

Create a typed `.Values` tree:

```typescript
import { valuesRef } from 'timonel';

interface Values {
  replicas: number;
  image: {
    repository: string;
    tag: string;
  };
  enabled: boolean;
}

const v = valuesRef<Values>();

v.replicas;
v.image.tag.quote();
v.enabled.not();
```

### Value operations

Comparison:

```text
eq ne gt ge lt le
```

Logical:

```text
not and or
```

String and transformation helpers:

```text
default quote upper lower title trim trimPrefix trimSuffix
replace contains hasPrefix hasSuffix trunc
```

Type/YAML helpers:

```text
kindIs hasKey toYaml toJson nindent indent toExpression
```

Control helpers:

```text
if ifElse range with
```

### Reserved keys

ValuesRef methods and root helper names are reserved. Access a colliding values key with `at()`:

```typescript
interface Values {
  release: { name: string };
  settings: { default: string };
}

const v = valuesRef<Values>();

v.at('release').name;
v.settings.at('default');
```

`at()` is constrained to keys present in the current TypeScript type.

### Helm built-ins

The root proxy also exposes:

```typescript
v.release.name;
v.release.namespace;
v.chart.name;
v.chart.version;
v.capabilities.kubeVersion.version;
v.capabilities.apiVersions.has('batch/v1');
v.include('chart.fullname');
v.printf('%s-%s', v.chart.name, v.release.name);
v.rawCondition('and .Values.a .Values.b');
```

`rawCondition()` is an escape hatch for conditions not expressible through typed helpers.

## HelmChartWriter

`HelmChartWriter.write()` writes chart files from synthesized assets.

```typescript
import { HelmChartWriter } from 'timonel';

HelmChartWriter.write({
  outDir: './dist/example',
  meta: {
    name: 'example',
    version: '1.0.0',
    appVersion: '2026.09.0',
    kubeVersion: '>=1.30.0',
  },
  defaultValues: { enabled: true },
  envValues: {
    production: { enabled: true },
  },
  assets: [],
});
```

### HelmChartMeta

Supported metadata includes:

- `name`, `version`, `description`;
- `appVersion`, `type`, `kubeVersion`;
- `keywords`, `home`, `sources`, `maintainers`, `icon`;
- Helm `dependencies`.

### HelmChartWriteOptions

The writer can emit:

- `Chart.yaml`;
- `values.yaml` and `values-<environment>.yaml`;
- `templates/` and `crds/` assets;
- `_helpers.tpl`;
- optional `NOTES.txt`;
- optional `values.schema.json`;
- `.helmignore`.

## UmbrellaRutter

`UmbrellaRutter` builds a parent Helm chart from multiple `Rutter` instances.

```typescript
import { UmbrellaRutter } from 'timonel';

const umbrella = new UmbrellaRutter({
  meta: { name: 'platform', version: '1.0.0' },
  subcharts: [
    {
      name: 'frontend',
      version: '1.0.0',
      rutter: frontend,
    },
    {
      name: 'backend',
      version: '1.0.0',
      rutter: backend,
      condition: 'backend.enabled',
    },
  ],
});

await umbrella.write('./dist/platform');
```

Subchart entries support `version`, `condition`, `tags`, and `repository` overrides.

## AWS resource helpers

`Rutter` exposes focused AWS/Karpenter helpers:

```text
addAWSEBSStorageClass
addAWSEFSStorageClass
addAWSIRSAServiceAccount
addAWSECRServiceAccount
addAWSALBIngress
addKarpenterNodePool
addKarpenterNodeClaim
addKarpenterEC2NodeClass
addKarpenterNodePoolWithDisruption
addKarpenterNodePoolWithScheduling
```

See [AWS Resources](AWS-Resources).

## Policy engine

Core exports include:

```typescript
PolicyEngine
PluginRegistry
ConfigurationLoader
PluginLoader
ValidationCache
ParallelExecutor
```

Result utilities and formatters are also exported.

A plugin implements:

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

See [Policy Engine](Policy-Engine) and [Plugin Development](Plugin-Development).

## Environment variable helpers

The package exports:

```typescript
loadEnvVarsConfig(options?)
generateEnvVars(config, options?)
loadAndGenerateEnvVars(options?)
```

See [Environment Variables](Environment-Variables-Configuration).

## Helm control structures

The package exports lower-level composition helpers such as:

```text
helmInclude helmDefine helmVar helmBlock helmComment helmFragment
helmIf helmIfSimple helmRange helmWith createHelmExpression
```

Prefer `valuesRef<T>()` for values-driven conditions, ranges, and `with` scopes when it can express
the operation. Lower-level helpers remain useful for named templates and compatibility scenarios.

## Logging

Exports include:

```typescript
createLogger
logger
LogLevel
TimonelLogger
```

Library internals use the Timonel logger rather than relying on `console.*` for normal library
logging.

## Security and input validation

`SecurityUtils` provides path, name, log, environment, image-tag, and secret-name validation
utilities. Policy input validation is exposed through `InputValidator` and convenience validators.

These utilities enforce the guarantees documented by their individual method contracts; they are
not a substitute for Kubernetes admission controls or runtime security.
