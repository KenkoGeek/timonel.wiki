# API Reference - Enhanced

This document provides comprehensive API documentation for Timonel, covering all major classes, interfaces, and their methods with detailed examples.

## Table of Contents

- [Core Classes](#core-classes)
  - [Rutter](#rutter-class)
  - [UmbrellaRutter](#umbrellarutter-class)
- [Utility Classes](#utility-classes)
  - [HelmChartWriter](#helmchartwriter-class)
  - [SecurityUtils](#securityutils-class)
  - [HelmHelpers](#helmhelpers-class)
  - [Enhanced Helm Helpers System](#enhanced-helm-helpers-system)
- [AWS Resources](#aws-resources)
- [Types & Interfaces](#types--interfaces)
- [Examples](#examples)

## Core Classes

### Rutter Class

The `Rutter` class is the main entry point for creating Kubernetes manifests and Helm charts programmatically.

#### Constructor

```typescript
constructor(props: RutterProps)
```

**Parameters:**
- `props` - Configuration properties for the Rutter instance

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
    image: 'nginx:latest'
  }
});
```

#### Properties

| Property | Type | Description |
|----------|------|-------------|
| `chart` | `Chart` | The underlying CDK8s chart instance |
| `meta` | `ChartMetadata` | Chart metadata (name, version, description) |
| `defaultValues` | `Record<string, unknown>` | Default values for the Helm chart |
| `envValues` | `Record<string, Record<string, unknown>>` | Environment-specific values |
| `assets` | `Array<SynthAsset>` | Generated assets (CRDs, etc.) |

#### Core Methods

##### `addManifest(id: string, manifest: Record<string, unknown>): ApiObject`

Adds a raw Kubernetes manifest to the chart.

**Parameters:**
- `id` - Unique identifier for the manifest
- `manifest` - Kubernetes manifest object

**Returns:** `ApiObject` - The created CDK8s API object

**Example:**
```typescript
rutter.addManifest('my-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: 'my-app',
    labels: { app: 'my-app' }
  },
  spec: {
    replicas: 3,
    selector: { matchLabels: { app: 'my-app' } },
    template: {
      metadata: { labels: { app: 'my-app' } },
      spec: {
        containers: [{
          name: 'app',
          image: 'nginx:latest',
          ports: [{ containerPort: 80 }]
        }]
      }
    }
  }
});
```

##### `addConditionalManifest(id: string, manifest: Record<string, unknown>, condition: string): ApiObject`

Adds a conditional Kubernetes manifest that will only be included if the Helm condition is met.

**Parameters:**
- `id` - Unique identifier for the manifest
- `manifest` - Kubernetes manifest object
- `condition` - Helm condition expression (e.g., `.Values.enableFeature`)

**Example:**
```typescript
rutter.addConditionalManifest('optional-service', {
  apiVersion: 'v1',
  kind: 'Service',
  metadata: { name: 'optional-service' },
  spec: { /* service spec */ }
}, '.Values.features.optionalService');
```

##### `write(outDir: string): void`

Writes the complete Helm chart to the specified output directory.

**Parameters:**
- `outDir` - Output directory path for the generated chart

**Example:**
```typescript
rutter.write('./dist/my-chart');
```

#### AWS Integration Methods

##### `addAWSALBIngress(id: string, props: AWSALBIngressSpec): Ingress`

Creates an AWS Application Load Balancer Ingress.

**Example:**
```typescript
rutter.addAWSALBIngress('web-ingress', {
  annotations: {
    'kubernetes.io/ingress.class': 'alb',
    'alb.ingress.kubernetes.io/scheme': 'internet-facing'
  },
  rules: [{
    host: 'myapp.example.com',
    http: {
      paths: [{
        path: '/*',
        pathType: 'ImplementationSpecific',
        backend: {
          service: {
            name: 'my-app-service',
            port: { number: 80 }
          }
        }
      }]
    }
  }]
});
```

##### `addAWSIRSAServiceAccount(id: string, props: AWSIRSAServiceAccountSpec): ServiceAccount`

Creates a ServiceAccount with AWS IAM Role for Service Accounts (IRSA).

**Example:**
```typescript
rutter.addAWSIRSAServiceAccount('api-service-account', {
  roleArn: 'arn:aws:iam::123456789012:role/my-app-role'
});
```

#### Karpenter Integration Methods

##### `addKarpenterNodePool(id: string, props: KarpenterNodePoolSpec): ApiObject`

Creates a Karpenter NodePool for advanced node provisioning.

**Example:**
```typescript
rutter.addKarpenterNodePool('general-nodes', {
  spec: {
    template: {
      spec: {
        nodeClassRef: { name: 'general' },
        requirements: [
          { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['spot'] }
        ]
      }
    }
  }
});
```

### UmbrellaRutter Class

Manages multiple Rutter instances as subcharts to create complex Helm umbrella charts.

#### Constructor

```typescript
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

### Control Flow Helpers

#### `helmIf`

Conditional rendering with optional else clause.

```typescript
function helmIf(
  condition: string,
  thenContent: HelmContent,
  elseContent?: HelmContent,
  options?: HelmWhitespaceOptions
): HelmConstruct
```

**Example:**
```typescript
helmIf('.Values.production',
  { replicas: 5 },
  { replicas: 1 }
)
```

#### `helmRange`

Iteration over lists, maps, or indexed collections.

```typescript
function helmRange(
  vars: string,
  collection: string,
  content: HelmContent,
  options?: HelmWhitespaceOptions
): HelmConstruct
```

**Example:**
```typescript
helmRange('$key, $value', '.Values.secrets',
  helm('{{ $key }}: {{ $value | quote }}')
)
```

#### `helmWith`

Scope/context switching for simplified nested access.

```typescript
function helmWith(
  scope: string,
  content: HelmContent,
  options?: HelmWhitespaceOptions
): HelmConstruct
```

**Example:**
```typescript
helmWith('.Values.database', {
  host: helm('{{ .host }}'),
  port: helm('{{ .port }}')
})
```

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
