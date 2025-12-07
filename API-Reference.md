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
import { valuesRef } from 'timonel';

interface MyValues {
  replicas: number;
  image: { repository: string; tag: string };
}

const v = valuesRef<MyValues>();

rutter.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: { name: 'myapp' },
  spec: {
    replicas: v.replicas,
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: `{{ .Values.image.repository }}:{{ .Values.image.tag }}`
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

Creates type-safe proxy-based references to Helm values with full IDE support.

**Signature:**
```typescript
function valuesRef<T extends Record<string, unknown>>(): HelmValue<T> & HelmHelpers
```

**Basic Usage:**

```typescript
import { valuesRef } from 'timonel';

interface MyValues {
  replicaCount: number;
  image: { repository: string; tag: string };
  autoscaling: { enabled: boolean };
}

const v = valuesRef<MyValues>();

// Direct value references
const replicas = v.replicaCount; // {{ .Values.replicaCount }}
const imageRepo = v.image.repository; // {{ .Values.image.repository }}
```

**Comparison Operators:**

```typescript
// Equality
v.environment.eq('production'); // eq .Values.environment "production"
v.replicaCount.ne(1); // ne .Values.replicaCount 1

// Numeric comparisons
v.replicaCount.gt(1); // gt .Values.replicaCount 1
v.replicaCount.ge(2); // ge .Values.replicaCount 2
v.replicaCount.lt(10); // lt .Values.replicaCount 10
v.replicaCount.le(5); // le .Values.replicaCount 5
```

**Logical Operators:**

```typescript
// NOT
v.autoscaling.enabled.not(); // not .Values.autoscaling.enabled

// AND
v.enabled.and(v.production); // and .Values.enabled .Values.production

// OR
v.enabled.or(v.staging); // or .Values.enabled .Values.staging
```

**String Functions:**

```typescript
v.image.tag.quote(); // .Values.image.tag | quote
v.environment.upper(); // .Values.environment | upper
v.environment.lower(); // .Values.environment | lower
v.name.trim(); // .Values.name | trim
```

**Default Values:**

```typescript
v.port.default(8080); // {{ .Values.port | default 8080 }}
v.image.tag.default('latest'); // {{ .Values.image.tag | default "latest" }}
```

**YAML Functions:**

```typescript
v.config.toYaml(); // .Values.config | toYaml
v.config.toJson(); // .Values.config | toJson
v.labels.nindent(4); // .Values.labels | nindent 4
```

### v.if()

Conditionally includes entire fields based on a condition.

**Signature:**
```typescript
v.if(condition: HelmCondition | HelmValue, thenValue: any): HelmFieldConditional
```

**Examples:**

```typescript
const v = valuesRef<MyValues>();

// Conditional field inclusion
const deployment = {
  spec: {
    // Only include replicas if autoscaling is NOT enabled
    replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount),
    
    // Only include nodeSelector if it exists
    nodeSelector: v.if(v.nodeSelector, v.nodeSelector),
    
    // Conditional with comparison
    resources: v.if(v.environment.eq('production'), v.resources.production),
  }
};
```

**Output:**
```yaml
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  {{- if .Values.nodeSelector }}
  nodeSelector: {{ .Values.nodeSelector }}
  {{- end }}
```

### v.range()

Iterates over arrays with type safety.

**Signature:**
```typescript
v.range(callback: (item: HelmValue, index: HelmValue<number>) => any): HelmRange
```

**Examples:**

```typescript
const v = valuesRef<MyValues>();

// Iterate over environment variables
const envVars = v.env.range((item, index) => ({
  name: item.name,
  value: item.value,
}));

// Iterate over volumes
const volumes = v.volumes.range((vol, idx) => ({
  name: vol.name,
  persistentVolumeClaim: {
    claimName: vol.claimName,
  },
}));
```

**Output:**
```yaml
{{- range .Values.env }}
- name: {{ .name }}
  value: {{ .value }}
{{- end }}
```

### v.with()

Changes scope for a block of configuration.

**Signature:**
```typescript
v.with(callback: (ctx: HelmValue) => any): HelmWith
```

**Examples:**

```typescript
const v = valuesRef<MyValues>();

// Switch context to database config
const dbConfig = v.database.with((db) => ({
  host: db.host,
  port: db.port,
  username: db.username,
}));

// Switch context for nodeSelector
const nodeSelector = v.nodeSelector.with((ns) => ns);
```

**Output:**
```yaml
{{- with .Values.database }}
host: {{ .host }}
port: {{ .port }}
username: {{ .username }}
{{- end }}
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

## Chart File Generation

### NOTES.txt (Post-Install Instructions)

Timonel supports generating `templates/NOTES.txt` for post-install instructions displayed after `helm install` or `helm upgrade`.

**Usage:**

```typescript
import { HelmChartWriter } from 'timonel';

HelmChartWriter.write({
  outDir: './dist/my-chart',
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: {},
  assets: [],
  notesTpl: `
1. Get the application URL by running these commands:
{{- if .Values.ingress.enabled }}
{{- range $host := .Values.ingress.hosts }}
  {{- range .paths }}
  http{{ if $.Values.ingress.tls }}s{{ end }}://{{ $host.host }}{{ .path }}
  {{- end }}
{{- end }}
{{- else if contains "NodePort" .Values.service.type }}
  export NODE_PORT=$(kubectl get --namespace {{ .Release.Namespace }} -o jsonpath="{.spec.ports[0].nodePort}" services {{ include "chart.fullname" . }})
  export NODE_IP=$(kubectl get nodes --namespace {{ .Release.Namespace }} -o jsonpath="{.items[0].status.addresses[0].address}")
  echo http://$NODE_IP:$NODE_PORT
{{- else if contains "LoadBalancer" .Values.service.type }}
     NOTE: It may take a few minutes for the LoadBalancer IP to be available.
           You can watch the status of by running 'kubectl get --namespace {{ .Release.Namespace }} svc -w {{ include "chart.fullname" . }}'
  export SERVICE_IP=$(kubectl get svc --namespace {{ .Release.Namespace }} {{ include "chart.fullname" . }} --template "{{"{{ range (index .status.loadBalancer.ingress 0) }}{{.}}{{ end }}"}}")
  echo http://$SERVICE_IP:{{ .Values.service.port }}
{{- else if contains "ClusterIP" .Values.service.type }}
  export POD_NAME=$(kubectl get pods --namespace {{ .Release.Namespace }} -l "app.kubernetes.io/name={{ include "chart.name" . }},app.kubernetes.io/instance={{ .Release.Name }}" -o jsonpath="{.items[0].metadata.name}")
  export CONTAINER_PORT=$(kubectl get pod --namespace {{ .Release.Namespace }} $POD_NAME -o jsonpath="{.spec.containers[0].ports[0].containerPort}")
  echo "Visit http://127.0.0.1:8080 to use your application"
  kubectl --namespace {{ .Release.Namespace }} port-forward $POD_NAME 8080:$CONTAINER_PORT
{{- end }}
  `,
});
```

**With Rutter:**

```typescript
import { Rutter, valuesRef } from 'timonel';

interface AppValues {
  ingress: {
    enabled: boolean;
    hosts: Array<{ host: string; paths: Array<{ path: string }> }>;
    tls: boolean;
  };
  service: {
    type: string;
    port: number;
  };
}

const v = valuesRef<AppValues>();

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: {
    ingress: {
      enabled: false,
      hosts: [{ host: 'example.com', paths: [{ path: '/' }] }],
      tls: false,
    },
    service: {
      type: 'ClusterIP',
      port: 80,
    },
  },
});

// Add resources...

// Write with NOTES.txt
chart.writeHelmChart('./dist/my-chart', {
  notesTpl: `
1. Get the application URL by running these commands:
{{- if .Values.ingress.enabled }}
  Application is available at: https://{{ (index .Values.ingress.hosts 0).host }}
{{- else }}
  export POD_NAME=$(kubectl get pods -l "app={{ include "chart.name" . }}" -o jsonpath="{.items[0].metadata.name}")
  kubectl port-forward $POD_NAME 8080:{{ .Values.service.port }}
  echo "Visit http://127.0.0.1:8080"
{{- end }}
  `,
});
```

**Best Practices:**

1. **Provide clear instructions** for accessing the application
2. **Handle different service types** (ClusterIP, NodePort, LoadBalancer, Ingress)
3. **Include troubleshooting commands** for common issues
4. **Use Helm template syntax** for dynamic content
5. **Keep it concise** - users see this after every install/upgrade

### .helmignore (Exclude Files from Chart)

Timonel automatically generates `.helmignore` with common exclusion patterns when writing charts.

**Auto-Generated Content:**

```
# VCS
.git/
.hg/
.svn/

# OS/editor
.DS_Store
.idea/
.vscode/

# Build/test
*.swp
*.bak
*.tmp
*.orig

# Chart dependencies and packages
charts/
*.tgz
```

**Behavior:**

- Generated automatically by `HelmChartWriter.write()` and `chart.write()`
- Only created if `.helmignore` doesn't already exist (won't overwrite)
- Available since version 2.8.0+

**Custom .helmignore:**

If you need custom exclusions, create `.helmignore` manually before calling `write()`:

```typescript
import fs from 'fs';
import { Rutter } from 'timonel';

const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {},
});

// Create custom .helmignore before write()
const customHelmIgnore = `
# VCS
.git/

# Custom exclusions
*.log
*.md
docs/
examples/
test/
`;

fs.writeFileSync('./dist/my-chart/.helmignore', customHelmIgnore);

// Write chart (won't overwrite existing .helmignore)
chart.write('./dist/my-chart');
```

**Common Patterns:**

```
# Documentation
*.md
docs/

# Tests
test/
tests/
*.test.js

# CI/CD
.github/
.gitlab-ci.yml
Jenkinsfile

# Development
node_modules/
*.log
.env
.env.*

# Chart development
values-*.yaml  # Exclude environment-specific values from package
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

Timonel provides type-safe helpers for generating Helm templates without raw strings.

### Import

```typescript
import {
  helmInclude,
  helmDefine,
  helmVar,
  helmBlock,
  helmComment,
  helmFragment,
  createHelmExpression as helm
} from 'timonel';
```

**Note:** For conditionals, loops, and context switching, use the modern `valuesRef()` system with `v.if()`, `v.range()`, and `v.with()` instead of legacy `helmIf`, `helmRange`, `helmWith`.

### Modern Type-Safe Approach: `valuesRef()`

For field-level conditionals and scope switching, use the `valuesRef()` system:

```typescript
import { valuesRef } from 'timonel';

const v = valuesRef<MyValues>();

// Conditional field inclusion
replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount),

// Context switching
database: v.database.with((db) => ({
  host: db.host,
  port: db.port
}))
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
import { helmFragment, helmInclude, helmComment } from 'timonel';

helmFragment(
  helmInclude('myapp.labels', '.'),
  helmComment('Additional configuration'),
  { customKey: 'customValue' }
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
