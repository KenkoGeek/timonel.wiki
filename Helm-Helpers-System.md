# Type-Safe Helm Helpers

Timonel provides a comprehensive suite of **type-safe Helm template helpers** that eliminate raw string interpolation and enable full TypeScript type checking for Helm chart generation.

## 🎯 Overview

The type-safe helper system offers:

- **🔒 100% Type-Safe**: Full TypeScript validation at compile time
- **🎨 Composable**: Nest and combine helpers freely
- **📝 Multiline Support**: All helpers support multiline content
- **🔄 Nestable**: Helpers can be nested to any depth
- **💡 IDE Support**: Full IntelliSense and autocomplete
- **🛡️ Error Prevention**: Catch template errors before deployment

## 📦 ValuesRef System (Recommended)

The `valuesRef()` system provides type-safe Helm value references with full IDE support.

### Basic Usage

```typescript
import { valuesRef } from 'timonel';

interface MyValues {
  replicaCount: number;
  image: { repository: string; tag: string };
  autoscaling: { enabled: boolean; minReplicas: number };
}

const v = valuesRef<MyValues>();

// Direct value references
const replicas = v.replicaCount; // {{ .Values.replicaCount }}
const imageTag = v.image.tag; // {{ .Values.image.tag }}
```

### Comparison Operators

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

### Logical Operators

```typescript
// NOT
v.autoscaling.enabled.not(); // not .Values.autoscaling.enabled

// AND
v.enabled.and(v.production); // and .Values.enabled .Values.production

// OR
v.enabled.or(v.staging); // or .Values.enabled .Values.staging
```

### String Functions

```typescript
// Quote
v.image.tag.quote(); // .Values.image.tag | quote

// Case conversion
v.environment.upper(); // .Values.environment | upper
v.environment.lower(); // .Values.environment | lower

// Trimming
v.name.trim(); // .Values.name | trim
v.name.trimPrefix('app-'); // .Values.name | trimPrefix "app-"
v.name.trimSuffix('-svc'); // .Values.name | trimSuffix "-svc"

// String operations
v.name.replace('old', 'new'); // .Values.name | replace "old" "new"
v.name.contains('substring'); // contains "substring" .Values.name
```

### Default Values

```typescript
v.port.default(8080); // {{ .Values.port | default 8080 }}
v.image.tag.default('latest'); // {{ .Values.image.tag | default "latest" }}
```

### YAML Functions

```typescript
v.config.toYaml(); // .Values.config | toYaml
v.config.toJson(); // .Values.config | toJson
v.labels.nindent(4); // .Values.labels | nindent 4
v.annotations.indent(2); // .Values.annotations | indent 2
```

### Field-Level Conditionals: `v.if()`

Conditionally include entire fields based on a condition.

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
    // Only include replicas field if autoscaling is NOT enabled
    replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount),
    
    // Only include nodeSelector if it exists
    nodeSelector: v.if(v.nodeSelector, v.nodeSelector),
    
    // Conditional with comparison
    resources: v.if(v.resources.enabled, v.resources.limits),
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

### Range Loops: `v.range()`

Iterate over arrays with type safety.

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

### Context Switching: `v.with()`

Change scope for a block of configuration.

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

## Template Helpers

### `helmInclude` ⭐ - Template Inclusion

Includes named templates with optional pipe operations.

**Signature:**
```typescript
helmInclude(templateName: string, scope: string = '.', options?: { pipe?: string }): HelmConstruct
```

**Examples:**

```typescript
import { helmInclude } from 'timonel';

// Simple inclusion
helmInclude('myapp.labels', '.')

// With pipe operation
helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })

// Multiple pipes
helmInclude('myapp.config', '.', { pipe: 'toYaml | nindent 2' })
```

**Output:**
```yaml
{{ include "myapp.labels" . | nindent 4 }}
```

### `helmDefine` - Template Definition

Defines reusable templates (typically in `_helpers.tpl`).

**Signature:**
```typescript
helmDefine(name: string, content: any): HelmConstruct
```

**Examples:**

```typescript
import { helmDefine, createHelmExpression as helm } from 'timonel';

// Define common labels
helmDefine('myapp.labels', {
  'app.kubernetes.io/name': helm('{{ .Chart.Name }}'),
  'app.kubernetes.io/instance': helm('{{ .Release.Name }}'),
  'app.kubernetes.io/version': helm('{{ .Chart.Version }}')
})
```

**Output:**
```yaml
{{- define "myapp.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.Version }}
{{- end }}
```

### `helmVar` - Variable Assignment

Assigns values to Helm template variables.

**Signature:**
```typescript
helmVar(name: string, value: string): HelmConstruct
```

**Examples:**

```typescript
import { helmVar } from 'timonel';

// Assign from include
helmVar('$fullName', 'include "myapp.fullname" .')

// Assign from value
helmVar('$replicas', '.Values.replicaCount')
```

**Output:**
```yaml
{{- $fullName := include "myapp.fullname" . -}}
```

### `helmComment` - Template Comments

Adds comments to Helm templates (not rendered in output).

**Signature:**
```typescript
helmComment(text: string): HelmConstruct
```

**Examples:**
```typescript
import { helmComment } from 'timonel';

helmComment('This is a template comment')
helmComment('TODO: Add validation for this field')
```

**Output:**
```yaml
{{/* This is a template comment */}}
```

### `helmFragment` - Compose Multiple Helpers

Combines multiple Helm constructs into a single field value.

**Signature:**
```typescript
helmFragment(...contents: any[]): HelmConstruct
```

**Examples:**

```typescript
import { helmFragment, helmInclude, helmComment } from 'timonel';

// Combine multiple constructs
helmFragment(
  helmInclude('myapp.labels', '.'),
  helmComment('Additional labels'),
  { 'custom-label': 'value' }
)
```

## 🚀 Complete Example

```typescript
import { 
  Rutter,
  valuesRef,
  helmInclude,
  createHelmExpression as helm
} from 'timonel';

interface MyValues {
  replicaCount: number;
  image: { repository: string; tag: string };
  autoscaling: { enabled: boolean; minReplicas: number; maxReplicas: number };
  nodeSelector?: Record<string, string>;
  tolerations?: Array<any>;
}

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicaCount: 3,
    image: {
      repository: 'nginx',
      tag: 'latest'
    },
    autoscaling: {
      enabled: false,
      minReplicas: 2,
      maxReplicas: 10
    }
  }
});

const v = valuesRef<MyValues>();

// Deployment with type-safe helpers
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('myapp.fullname', '.'),
    labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    // Conditional replicas field
    replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount),
    selector: {
      matchLabels: helmInclude('myapp.selectorLabels', '.', { pipe: 'nindent 6' })
    },
    template: {
      metadata: {
        labels: helmInclude('myapp.selectorLabels', '.', { pipe: 'nindent 8' })
      },
      spec: {
        containers: [{
          name: helm('{{ .Chart.Name }}'),
          image: helm('{{ .Values.image.repository }}:{{ .Values.image.tag }}'),
          ports: [{ containerPort: 80 }]
        }],
        // Conditional fields with v.if()
        nodeSelector: v.if(v.nodeSelector, v.nodeSelector),
        tolerations: v.if(v.tolerations, v.tolerations)
      }
    }
  }
}, 'deployment');

// HorizontalPodAutoscaler with direct value references
chart.addManifest({
  apiVersion: 'autoscaling/v2',
  kind: 'HorizontalPodAutoscaler',
  metadata: {
    name: helmInclude('myapp.fullname', '.'),
    labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    scaleTargetRef: {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      name: helmInclude('myapp.fullname', '.')
    },
    minReplicas: v.autoscaling.minReplicas,
    maxReplicas: v.autoscaling.maxReplicas,
    metrics: [{
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: {
          type: 'Utilization',
          averageUtilization: 80
        }
      }
    }]
  }
}, 'hpa');
```

## 🎯 Best Practices

### 1. Use `valuesRef()` for Value References

```typescript
// ✅ Good: Type-safe value references
const v = valuesRef<MyValues>();
minReplicas: v.autoscaling.minReplicas

// ❌ Avoid: Raw strings
minReplicas: helm('{{ .Values.autoscaling.minReplicas }}')
```

### 2. Use `v.if()` for Conditional Fields

```typescript
// ✅ Good: Type-safe field conditionals
replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount)

// ❌ Avoid: Raw strings
replicas: helm('{{ if not .Values.autoscaling.enabled }}{{ .Values.replicaCount }}{{ end }}')
```

### 3. Use `helmInclude` for Template Reuse

```typescript
// ✅ Good: Type-safe template inclusion
labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })

// ❌ Avoid: Raw strings
labels: helm('{{ include "myapp.labels" . | nindent 4 }}')
```

### 4. Leverage Comparison Operators

```typescript
// ✅ Good: Type-safe comparisons
const isProd = v.environment.eq('production');
const hasReplicas = v.replicaCount.gt(1);

// Use in conditionals
resources: v.if(isProd, v.resources.production)
```

## 📚 Related Documentation

- [API Reference](API-Reference) - Complete API documentation
- [Examples](Examples) - Real-world usage examples
- [Best Practices](Best-Practices) - Recommended patterns

---

**Ready to get started?** Check out the [Examples](Examples) page for complete working examples using type-safe helpers.
