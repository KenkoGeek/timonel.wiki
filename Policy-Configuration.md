# Policy Configuration

`PolicyEngine` accepts runtime options and plugin-specific configuration. This page documents what
the current implementation actually loads.

## Engine options

```typescript
const engine = new PolicyEngine({
  timeout: 5000,
  parallel: false,
  failFast: false,
  gracefulDegradation: true,
  environment: 'production',
  pluginConfig: {
    'require-labels': {
      required: ['app.kubernetes.io/name'],
    },
  },
});
```

Available categories include:

```text
timeout
parallel
failFast
formatter
pluginConfig
retryConfig
gracefulDegradation
configurationLoader
environment
cacheOptions
parallelOptions
validationOptions
```

## Plugin configuration precedence

For a plugin, configuration is merged from lowest to highest priority:

1. plugin `metadata.defaultConfig`;
2. file configuration placeholder;
3. environment variables;
4. inline `pluginConfig`.

Important: file-based loading is not implemented in the current `ConfigurationLoader`, so item 2
currently contributes nothing. Do not document or depend on policy JSON/YAML files until that code
path is implemented and tested.

## Plugin defaults

```typescript
const plugin = {
  name: 'require-labels',
  version: '1.0.0',
  metadata: {
    defaultConfig: {
      required: ['app.kubernetes.io/name'],
    },
  },
  async validate() {
    return [];
  },
};
```

Defaults have the lowest precedence.

## Environment variables

The default prefix is `TIMONEL_POLICY`.

For a plugin named `require-labels`, variables use:

```text
TIMONEL_POLICY_REQUIRE_LABELS_<KEY>
```

For example:

```bash
export TIMONEL_POLICY_REQUIRE_LABELS_STRICT=true
export TIMONEL_POLICY_REQUIRE_LABELS_MAX_VIOLATIONS=20
```

Keys after the plugin prefix are lowercased before being placed into the plugin config:

```typescript
{
  strict: true,
  max_violations: 20,
}
```

Values are parsed as JSON when possible. Therefore `true`, `20`, arrays, and JSON objects can become
non-string values. Otherwise the original string is retained.

You can customize the prefix:

```typescript
const engine = new PolicyEngine({
  configurationLoader: {
    environmentPrefix: 'ACME_POLICY',
  },
});
```

## Inline configuration

Inline config has the highest current precedence:

```typescript
const engine = new PolicyEngine({
  pluginConfig: {
    'require-labels': {
      strict: true,
      required: [
        'app.kubernetes.io/name',
        'app.kubernetes.io/instance',
      ],
    },
  },
});
```

The key must match `plugin.name`.

## Environment selection

```typescript
const engine = new PolicyEngine({
  environment: 'production',
});
```

The environment is supplied to each plugin in `ValidationContext.environment`.

`ConfigurationLoaderOptions.defaultEnvironment` defaults to `development`. Environment-specific
file loading is currently not implemented, so selecting an environment does not by itself load a
`production.json` or similar file.

## Schema validation

Plugins can expose a JSON-schema-like structure:

```typescript
const plugin = {
  name: 'require-owner',
  version: '1.0.0',
  configSchema: {
    type: 'object',
    required: ['label'],
    properties: {
      label: { type: 'string' },
    },
    additionalProperties: false,
  },
  async validate() {
    return [];
  },
};
```

The current validator checks basic types, required object properties, nested object properties, and
unknown-property behavior. It is not a complete general-purpose JSON Schema implementation.

Configuration-loader defaults:

```text
defaultEnvironment:       development
validateSchemas:          true
allowUnknownProperties:   false
configurationFiles:       []
environmentPrefix:        TIMONEL_POLICY
```

`configurationFiles` is part of the public options, but current file-loading methods are stubs. Treat
that option as not operational until implementation lands.

## Retry configuration

```typescript
const engine = new PolicyEngine({
  retryConfig: {
    maxAttempts: 3,
    baseDelay: 500,
    backoffMultiplier: 2,
    maxDelay: 5000,
    retryOnTimeout: true,
    retryOnPluginError: false,
  },
});
```

Timeout errors are retried by default; general plugin errors are not.

## Input validation options

```typescript
const engine = new PolicyEngine({
  validationOptions: {
    maxStringLength: 10000,
    maxArrayLength: 1000,
    maxObjectDepth: 10,
    sanitizeStrings: true,
  },
});
```

These options configure the policy input validator. They do not provide Kubernetes schema
validation.

## Recommended configuration strategy

Until file loading is implemented:

- keep safe plugin defaults in plugin metadata;
- use environment variables for deployment-level overrides;
- use inline `pluginConfig` for application-owned configuration;
- validate configuration through `configSchema`;
- avoid secret values in policy configuration unless the plugin genuinely needs them.
