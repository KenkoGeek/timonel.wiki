# API Reference

Comprehensive API documentation for Timonel covering all major classes, interfaces, and methods.

## Table of Contents

- [Core Classes](#core-classes)
  - [Rutter](#rutter-class)
  - [UmbrellaRutter](#umbrellarutter-class)
- [Type-Safe Helpers](#type-safe-helpers)
  - [valuesRef()](#valuesref)
  - [v.if()](#vif)
  - [v.with()](#vwith)
  - [v.range()](#vrange)
- [Environment Variables](#environment-variables)
  - [loadAndGenerateEnvVars()](#loadandgeneateenvvars)
- [AWS Resources](#aws-resources)
- [Types & Interfaces](#types--interfaces)

## Core Classes

### Rutter Class

The main entry point for creating Kubernetes manifests and Helm charts.

#### Constructor

```typescript
constructor(props: RutterProps)
```

**Example:**
```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
    description: 'My application chart'
  },
  defaultValues: {
    replicas: 3,
    image: { repository: 'nginx', tag: 'latest' }
  }
});
```

#### Methods

##### `addManifest(manifest: Record<string, unknown>, id: string): ApiObject`

Adds a Kubernetes manifest to the chart.

**Example:**
```typescript
rutter.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: { name: 'my-app' },
  spec: {
    replicas: valuesRef('replicas'),
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: valuesRef('image.repository', 'image.tag', (repo, tag) => `${repo}:${tag}`)
        }]
      }
    }
  }
}, 'deployment');
```

##### `write(outDir: string): void`

Writes the complete Helm chart to the output directory.

**Example:**
```typescript
rutter.write('./dist/my-chart');
```

## Type-Safe Helpers

### valuesRef()

Creates type-safe references to Helm values.

**Signature:**
```typescript
valuesRef(...keys: string[], composer?: (...values: any[]) => any): HelmExpression
```

**Examples:**

Single value:
```typescript
replicas: valuesRef('replicas')
```

Multiple values with composition:
```typescript
image: valuesRef('image.repository', 'image.tag', (repo, tag) => `${repo}:${tag}`)
```

Nested values:
```typescript
port: valuesRef('service.port')
```

### v.if()

Creates type-safe conditional expressions.

**Signature:**
```typescript
v.if(condition: string, trueValue: any, falseValue: any): HelmExpression
```

**Examples:**

```typescript
// Conditional replicas
replicas: v.if('production', 5, 1)

// Conditional resources
resources: v.if('production',
  { memory: '2Gi', cpu: '1000m' },
  { memory: '512Mi', cpu: '200m' }
)

// Conditional object
spec: v.if('ingress.enabled',
  { rules: [...] },
  {}
)
```

### v.with()

Creates field-level scope switching for Helm templates.

**Signature:**
```typescript
v.with(scope: string, value: any): HelmExpression
```

**Examples:**

```typescript
// Field-level scoping
containers: [
  v.with('container', {
    name: 'app',
    image: 'myapp:latest',
    env: [{ name: 'ENV', value: 'prod' }]
  })
]

// Multiple containers with scoping
containers: [
  v.with('container', { name: 'app', image: 'app:latest' }),
  v.with('container', { name: 'sidecar', image: 'sidecar:latest' })
]
```

### v.range()

Creates type-safe iteration expressions.

**Signature:**
```typescript
v.range(collection: string, mapper: (item: any) => any): HelmExpression
```

**Examples:**

```typescript
// Iterate over environment variables
env: v.range('envVars', (item) => ({
  name: item.name,
  value: item.value
}))

// Iterate over secrets
data: v.range('secrets', (secret) => ({
  [secret.key]: secret.value
}))
```

## Environment Variables

### loadAndGenerateEnvVars()

Loads and generates environment variables from configuration.

**Signature:**
```typescript
loadAndGenerateEnvVars(
  values: Record<string, unknown>,
  scope: string,
  options?: EnvVarsOptions
): Array<{ name: string; value: string }>
```

**Examples:**

Basic usage:
```typescript
import { loadAndGenerateEnvVars } from 'timonel';

const envVars = loadAndGenerateEnvVars(
  chart.defaultValues,
  'global.env'
);

chart.addManifest({
  spec: {
    containers: [{
      env: envVars
    }]
  }
}, 'deployment');
```

With Vault integration:
```typescript
import * as fs from 'fs';
import { loadAndGenerateEnvVars } from 'timonel';

// Load from Vault (in CI/CD)
const envConfig = JSON.parse(fs.readFileSync('env-config.json', 'utf-8'));

const chart = new Rutter({
  defaultValues: {
    global: { env: envConfig }
  }
});

const envVars = loadAndGenerateEnvVars(
  chart.defaultValues,
  'global.env'
);
```

Nested scopes:
```typescript
// Load from postgres.env scope
const postgresEnvVars = loadAndGenerateEnvVars(
  chart.defaultValues,
  'postgres.env'
);
```
constructor(props: UmbrellaRutterProps)
```

**Example:**
```typescript
import { UmbrellaRutter } from 'timonel';

const umbrella = new UmbrellaRutter({
  meta: {
    name: 'microservices-app',
    version: '1.0.0',
    description: 'Complete microservices application'
  },
  subcharts: [
    {
      name: 'frontend',
      rutter: frontendRutter,
      version: '1.0.0'
    },
    {
      name: 'backend',
      rutter: backendRutter,
      version: '1.0.0'
    }
  ]
});
```

## Utility Classes

### SecurityUtils Class

Provides security validation and sanitization utilities.

#### Methods

##### `validatePath(path: string): string`

Validates a filesystem path to prevent directory traversal attacks.

**Parameters:**
- `path` - Path to validate

**Returns:** `string` - Validated and sanitized path

**Throws:** `Error` if path is invalid

##### `sanitizeLogMessage(message: string): string`

Sanitizes log messages to prevent injection attacks.

**Parameters:**
- `message` - Log message to sanitize

**Returns:** `string` - Sanitized message

### Enhanced Helm Helpers System

The enhanced Helm helpers system provides a comprehensive set of pre-built Helm template helpers organized into four main categories.

#### Helper Categories

**Environment Helpers (`env`)**
```typescript
import { ENV_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - env.required: Required environment variable validation
// - env.isDev, env.isProd, env.isStaging, env.isTest: Environment detection
// - config.merge: Configuration merging with precedence
// - config.getOrDefault: Safe configuration value retrieval
```

**GitOps Helpers (`gitops`)**
```typescript
import { GITOPS_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - gitops.commit: Git commit information
// - gitops.branch: Branch name extraction
// - gitops.tag: Git tag information
// - gitops.buildNumber: Build number from CI
// - gitops.deploymentId: Unique deployment identifier
```

**Observability Helpers (`observability`)**
```typescript
import { OBSERVABILITY_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - observability.healthCheck: Health check endpoint configuration
// - observability.metrics: Metrics collection setup
// - observability.tracing: Distributed tracing configuration
// - observability.logging: Structured logging configuration
// - observability.alerts: Alert rule generation
```

**Validation Helpers (`validation`)**
```typescript
import { VALIDATION_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - validation.email: Email format validation
// - validation.url: URL format validation
// - validation.ip: IP address validation
// - validation.port: Port number validation
// - validation.resourceName: Kubernetes resource name validation
```

#### Helper Management Functions

**Get Helpers by Category**
```typescript
import { getNewHelpersByCategory } from 'timonel/lib/utils/helmHelpers';

const envHelpers = getNewHelpersByCategory('env');
const gitopsHelpers = getNewHelpersByCategory('gitops');
```

**Options-Based Helper Selection**
```typescript
import { getHelpersByOptions } from 'timonel/lib/utils/helmHelpers';

const helpers = getHelpersByOptions({
  includeEnv: true,
  includeGitops: true,
  includeObservability: false,
  includeValidation: true,
});
```

**Template Generation**
```typescript
import { generateNewHelpersTemplate, formatNewHelpers } from 'timonel/lib/utils/helmHelpers';

// Generate complete template
const template = generateNewHelpersTemplate({
  includeEnv: true,
  includeValidation: true,
});

// Format specific helpers
const formattedHelpers = formatNewHelpers(envHelpers);
```

**Custom Helper Creation**
```typescript
import { createNewHelper, validateHelperNames } from 'timonel/lib/utils/helmHelpers';

// Create custom helper
const customHelper = createNewHelper('myapp.databaseUrl', `
{{- $value := . -}}
{{- if $value }}
  {{- $value | upper }}
{{- else }}
  {{- "DEFAULT" }}
{{- end }}
`);

// Validate helper names
validateHelperNames([customHelper]);
```

**Performance Optimization**
```typescript
import { getCachedNewHelpersTemplate } from 'timonel/lib/utils/helmHelpers';

// Use cached template generation for better performance
const template = getCachedNewHelpersTemplate({
  includeEnv: true,
  includeGitops: true,
});
```

For detailed documentation on the Helm Helpers System, see [Helm Helpers System](Helm-Helpers-System).

### HelmHelpers Class

Provides utility functions for Helm template helpers.

#### Methods

##### `formatHelpers(helpers: HelperDefinition[]): string`

Formats helper definitions into a Helm template string.

**Parameters:**
- `helpers` - Array of helper definitions

**Returns:** `string` - Formatted template string

## Type-Safe Helm Helpers

Timonel provides 9 type-safe helpers for generating Helm templates without raw strings.

### Import

```typescript
import {
  helmIf,
  helmRange,
  helmWith,
  helmInclude,
  helmDefine,
  helmVar,
  helmBlock,
  helmComment,
  helmFragment,
  createHelmExpression as helm
} from 'timonel';
```

### Modern Type-Safe Approach: `valuesRef()`

For field-level conditionals and scope switching, use `valuesRef()` instead of legacy helpers:

```typescript
import { valuesRef } from 'timonel';

const v = valuesRef();

// Field-level conditional
nodeSelector: v.nodeSelector.if(() => helm('{{ toYaml . | nindent 8 }}')),

// Field-level scope switching
affinity: v.affinity.with(() => helm('{{ toYaml . | nindent 8 }}'))
```

See [Helm-Helpers-System.md](Helm-Helpers-System.md) for complete `valuesRef()` documentation.

### Template Helpers

#### `helmInclude`

Template inclusion with optional pipe operations.

```typescript
function helmInclude(
  templateName: string,
  scope: string = '.',
  options?: { pipe?: string } & HelmWhitespaceOptions
): HelmConstruct
```

**Example:**
```typescript
helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })
```

#### `helmDefine`

Template definition (for `_helpers.tpl`).

```typescript
function helmDefine(
  name: string,
  content: HelmContent,
  options?: HelmWhitespaceOptions
): HelmConstruct
```

**Example:**
```typescript
helmDefine('my-app.labels', {
  'app.kubernetes.io/name': helm('{{ .Chart.Name }}')
})
```

#### `helmVar`

Variable assignment.

```typescript
function helmVar(
  name: string,
  value: string,
  options?: HelmWhitespaceOptions
): HelmConstruct
```

**Example:**
```typescript
helmVar('$fullName', 'include "my-app.fullname" .')
```

#### `helmBlock`

Named template blocks.

```typescript
function helmBlock(
  name: string,
  content: HelmContent,
  options?: HelmWhitespaceOptions
): HelmConstruct
```

#### `helmComment`

Template comments (not rendered in output).

```typescript
function helmComment(text: string): HelmConstruct
```

**Example:**
```typescript
helmComment('This is a template comment')
```

### Composition Helpers

#### `helmFragment`

Compose multiple Helm constructs.

```typescript
function helmFragment(...contents: HelmContent[]): HelmConstruct
```

**Example:**
```typescript
helmFragment(
  helmIf('.Values.annotations', ...),
  helmIf('eq .Values.cloud "aws"', ...)
)
```

### Helper Types

#### `HelmContent`

```typescript
type HelmContent =
  | string
  | number
  | boolean
  | null
  | undefined
  | HelmConstruct
  | HelmExpression
  | { [key: string]: HelmContent }
  | HelmContent[];
```

#### `HelmConstruct`

```typescript
interface HelmConstruct {
  __helmConstruct: true;
  type: 'if' | 'range' | 'with' | 'include' | 'define' | 'var' | 'block' | 'comment' | 'fragment';
  data: unknown;
  options?: {
    trimLeft?: boolean;
    trimRight?: boolean;
  };
}
```

#### `HelmWhitespaceOptions`

```typescript
interface HelmWhitespaceOptions {
  trimLeft?: boolean;  // Trim whitespace to the left ({{-)
  trimRight?: boolean; // Trim whitespace to the right (-}})
}
```

For detailed examples and patterns, see [Type-Safe Helm Helpers](Helm-Helpers-System).

## Types & Interfaces

### ChartMetadata

```typescript
interface ChartMetadata {
  name: string;
  version: string;
  description: string;
  appVersion?: string;
  home?: string;
  sources?: string[];
  maintainers?: Array<{
    name: string;
    email: string;
    url?: string;
  }>;
  keywords?: string[];
  annotations?: Record<string, string>;
}
```

### ChartProps

The `ChartProps` interface defines the configuration for both simple and umbrella charts, providing maximum flexibility for different use cases.

```typescript
interface ChartProps {
  name: string;
  version: string;
  description: string;
  namespace?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  services?: Array<{
    name: string;
    port: number;
    targetPort: number;
  }>;
  subcharts?: Array<{
    name: string;
    chart: Chart | ((scope: Chart, id: string) => Chart) | unknown;
    version?: string;
    enabled?: boolean;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}
```

**Properties:**
- `name` (required): Chart name
- `version` (required): Chart version
- `description` (required): Chart description
- `namespace` (optional): Kubernetes namespace for the chart
- `labels` (optional): Labels to apply to chart resources
- `annotations` (optional): Annotations to apply to chart resources
- `services` (optional): Array of service definitions for simple charts
- `subcharts` (optional): Array of subchart definitions for umbrella charts
- `[key: string]: unknown` (optional): Additional properties for maximum flexibility

**Example - Simple Chart:**
```typescript
const chartProps: ChartProps = {
  name: 'my-app',
  version: '1.0.0',
  description: 'My simple application',
  namespace: 'production',
  labels: {
    'app.kubernetes.io/name': 'my-app',
    'app.kubernetes.io/version': '1.0.0'
  },
  services: [
    { name: 'web', port: 80, targetPort: 8080 }
  ]
};
```

**Example - Umbrella Chart:**
```typescript
const umbrellaProps: ChartProps = {
  name: 'fullstack-app',
  version: '1.0.0',
  description: 'Full-stack application umbrella chart',
  namespace: 'production',
  labels: {
    'app.kubernetes.io/name': 'fullstack-app',
    'app.kubernetes.io/managed-by': 'timonel'
  },
  subcharts: [
    {
      name: 'frontend',
      chart: (scope: Chart, id: string) => new FrontendChart(scope, id),
      version: '1.0.0',
      enabled: true
    },
    {
      name: 'backend',
      chart: (scope: Chart, id: string) => new BackendChart(scope, id),
      version: '1.0.0',
      enabled: true
    }
  ]
};
```

### RutterProps

```typescript
interface RutterProps {
  meta: ChartMetadata;
  chartProps?: ChartProps;
  defaultValues?: Record<string, unknown>;
  envValues?: Record<string, Record<string, unknown>>;
  helpersTpl?: string | HelperDefinition[];
  manifestPrefix?: string;
  namespace?: string;
  singleManifestFile?: boolean;
  cloudProvider?: 'aws' | 'azure' | 'gcp';
}
```

## Examples

### Complete Web Application

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'web-app',
    version: '1.0.0',
    description: 'Complete web application with database'
  },
  defaultValues: {
    replicas: 3,
    image: {
      repository: 'nginx',
      tag: 'latest'
    },
    service: {
      type: 'ClusterIP',
      port: 80
    }
  }
});

// Add deployment
rutter.addManifest('web-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    replicas: '{{ .Values.replicas }}',
    selector: {
      matchLabels: '{{ include "chart.selectorLabels" . }}'
    },
    template: {
      metadata: {
        labels: '{{ include "chart.selectorLabels" . }}'
      },
      spec: {
        containers: [{
          name: 'web',
          image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
          ports: [{
            containerPort: '{{ .Values.service.port }}'
          }]
        }]
      }
    }
  }
});

// Write the chart
rutter.write('./dist/web-app');
```

This API reference provides comprehensive information for using Timonel effectively.
