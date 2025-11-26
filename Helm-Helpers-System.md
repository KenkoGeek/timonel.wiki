# Type-Safe Helm Helpers

Timonel provides a comprehensive suite of **9 type-safe Helm template helpers** that eliminate raw string interpolation and enable full TypeScript type checking for Helm chart generation.

## 🎯 Overview

The type-safe helper system offers:

- **🔒 100% Type-Safe**: Full TypeScript validation at compile time
- **🎨 Composable**: Nest and combine helpers freely
- **📝 Multiline Support**: All helpers support multiline content
- **🔄 Nestable**: Helpers can be nested to any depth
- **💡 IDE Support**: Full IntelliSense and autocomplete
- **🛡️ Error Prevention**: Catch template errors before deployment

## 📦 Complete Helper Reference

### Control Flow Helpers

#### `helmIf` - Conditional Rendering

Renders content conditionally based on Helm values.

**Signature:**
```typescript
helmIf(condition: string, thenContent: HelmContent, elseContent?: HelmContent, options?: HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
// Simple conditional
helmIf('.Values.enabled', { replicas: 3 })

// If-else
helmIf('.Values.production',
  { replicas: 5, env: 'prod' },
  { replicas: 1, env: 'dev' }
)

// Nested conditionals
helmIf('.Values.enabled',
  helmIf('.Values.production',
    { level: 'prod-enabled' },
    { level: 'dev-enabled' }
  ),
  { level: 'disabled' }
)
```

**Output:**
```yaml
{{ if .Values.enabled }}
replicas: 3
{{ end }}
```

---

#### `helmRange` - Iteration

Iterates over lists, maps, or indexed collections.

**Signature:**
```typescript
helmRange(vars: string, collection: string, content: HelmContent, options?: HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
// Map iteration (key-value)
helmRange('$key, $value', '.Values.secrets',
  helm('{{ $key }}: {{ $value | quote }}')
)

// List iteration
helmRange('$host', '.Values.hosts',
  helm('- {{ $host }}')
)

// Indexed iteration
helmRange('$index, $env', '.Values.environments',
  helm('env-{{ $index }}: {{ $env.name }} has {{ $env.replicas }} replicas')
)
```

**Output:**
```yaml
{{ range $key, $value := .Values.secrets }}
{{ $key }}: {{ $value | quote }}
{{ end }}
```

**Important:** Variables must use `$` prefix (e.g., `$key`, not `key`).

---

#### `helmWith` - Scope Switching

Changes the template scope to simplify nested object access.

**Signature:**
```typescript
helmWith(scope: string, content: HelmContent, options?: HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
// Structured object access
helmWith('.Values.database', {
  host: helm('{{ .host }}'),
  port: helm('{{ .port | toString }}'),
  username: helm('{{ .username }}')
})

// Multiline content
helmWith('.Values.service',
  helm(`name: {{ .name }}
port: {{ .port }}
replicas: {{ .replicas }}`)
)
```

**Output:**
```yaml
{{ with .Values.database }}
host: {{ .host }}
port: {{ .port | toString }}
username: {{ .username }}
{{ end }}
```

### Template Helpers

#### `helmInclude` ⭐ - Template Inclusion

Includes named templates with optional pipe operations.

**Signature:**
```typescript
helmInclude(templateName: string, scope: string = '.', options?: { pipe?: string } & HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
// Simple inclusion
helmInclude('my-app.labels', '.')

// With pipe operation
helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })

// Multiple pipes
helmInclude('my-app.config', '.', { pipe: 'toYaml | nindent 2' })
```

**Output:**
```yaml
{{ include "my-app.labels" . | nindent 4 }}
```

**Common Use Cases:**
- Including common labels
- Including template names
- Including selector labels
- Including annotations

---

#### `helmDefine` - Template Definition

Defines reusable templates (typically in `_helpers.tpl`).

**Signature:**
```typescript
helmDefine(name: string, content: HelmContent, options?: HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
// Define common labels
helmDefine('my-app.labels', {
  'app.kubernetes.io/name': helm('{{ .Chart.Name }}'),
  'app.kubernetes.io/instance': helm('{{ .Release.Name }}'),
  'app.kubernetes.io/version': helm('{{ .Chart.Version }}')
})

// Define selector labels
helmDefine('my-app.selectorLabels',
  helm(`app.kubernetes.io/name: {{ include "my-app.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}`)
)
```

**Output:**
```yaml
{{ define "my-app.labels" }}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.Version }}
{{ end }}
```

---

#### `helmVar` - Variable Assignment

Assigns values to Helm template variables.

**Signature:**
```typescript
helmVar(name: string, value: string, options?: HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
// Assign from include
helmVar('$fullName', 'include "my-app.fullname" .')

// Assign from value
helmVar('$replicas', '.Values.replicaCount')

// Use in template
helm(`{{ $fullName := include "my-app.fullname" . }}
name: {{ $fullName }}
fullName: {{ $fullName }}-service`)
```

**Output:**
```yaml
{{ $fullName := include "my-app.fullname" . }}
```

---

#### `helmBlock` - Named Blocks

Creates named template blocks (advanced feature).

**Signature:**
```typescript
helmBlock(name: string, content: HelmContent, options?: HelmWhitespaceOptions): HelmConstruct
```

**Examples:**

```typescript
helmBlock('my-app.config', {
  key1: 'value1',
  key2: 'value2'
})
```

**Output:**
```yaml
{{ block "my-app.config" . }}
key1: value1
key2: value2
{{ end }}
```

---

#### `helmComment` - Template Comments

Adds comments to Helm templates (not rendered in output).

**Signature:**
```typescript
helmComment(text: string): HelmConstruct
```

**Examples:**
```typescript
helmComment('This is a template comment')
helmComment('TODO: Add validation for this field')
```

**Output:**
```yaml
{{/* This is a template comment */}}
```

### Composition Helpers

#### `helmFragment` - Compose Multiple Helpers

Combines multiple Helm constructs into a single field value.

**Signature:**
```typescript
helmFragment(...contents: HelmContent[]): HelmConstruct
```

**Examples:**

```typescript
// Combine multiple conditionals
helmFragment(
  helmIf('.Values.ingress.annotations',
    helm('{{- toYaml .Values.ingress.annotations | nindent 4 }}')
  ),
  helmIf('eq .Values.cloud "aws"', {
    'kubernetes.io/ingress.class': 'alb'
  }),
  helmIf('eq .Values.cloud "gcp"', {
    'kubernetes.io/ingress.class': 'gce'
  })
)
```

**Output:**
```yaml
{{ if .Values.ingress.annotations }}
{{- toYaml .Values.ingress.annotations | nindent 4 }}
{{ end }}
{{ if eq .Values.cloud "aws" }}
kubernetes.io/ingress.class: alb
{{ end }}
{{ if eq .Values.cloud "gcp" }}
kubernetes.io/ingress.class: gce
{{ end }}
```

## 🚀 Usage Patterns

### Basic Import

```typescript
import { 
  Rutter,
  helmIf,
  helmRange,
  helmWith,
  helmInclude,
  helmFragment,
  createHelmExpression as helm
} from 'timonel';
```

### Complete Example

```typescript
const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    replicaCount: 3,
    production: false,
    database: {
      host: 'localhost',
      port: 5432
    },
    secrets: {
      API_KEY: 'secret-key',
      DB_PASSWORD: 'secret-pass'
    }
  }
});

// Deployment with helmInclude
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('my-app.fullname', '.'),
    labels: helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    replicas: helmIf('.Values.production', 
      helm('{{ .Values.replicaCount }}'),
      helm('1')
    ),
    selector: {
      matchLabels: helmInclude('my-app.selectorLabels', '.', { pipe: 'nindent 6' })
    },
    template: {
      metadata: {
        labels: helmInclude('my-app.selectorLabels', '.', { pipe: 'nindent 8' })
      },
      spec: {
        containers: [{
          name: helm('{{ .Chart.Name }}'),
          image: helm('{{ .Values.image.repository }}:{{ .Values.image.tag }}')
        }]
      }
    }
  }
}, 'deployment');

// Secret with helmRange
chart.addManifest({
  apiVersion: 'v1',
  kind: 'Secret',
  metadata: {
    name: 'app-secrets'
  },
  type: 'Opaque',
  stringData: helmRange('$key, $value', '.Values.secrets',
    helm('{{ $key }}: {{ $value | quote }}')
  )
}, 'secrets');

// ConfigMap with helmWith
chart.addManifest({
  apiVersion: 'v1',
  kind: 'ConfigMap',
  metadata: {
    name: 'db-config'
  },
  data: helmWith('.Values.database', {
    host: helm('{{ .host }}'),
    port: helm('{{ .port | toString }}'),
    connection: helm('postgresql://{{ .host }}:{{ .port }}')
  })
}, 'db-config');
```

## 🎯 Best Practices

### 1. Use Type-Safe Helpers Instead of Raw Strings

```typescript
// ✅ Good: Type-safe
helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })

// ❌ Avoid: Raw strings
helm('{{ include "my-app.labels" . | nindent 4 }}')
```

### 2. Nest Helpers for Complex Logic

```typescript
// ✅ Good: Clear nested logic
helmIf('.Values.enabled',
  helmRange('$env', '.Values.environments',
    helm('{{ $env.name }}: {{ $env.replicas }} replicas')
  )
)
```

### 3. Use helmFragment for Multiple Conditionals

```typescript
// ✅ Good: Compose multiple conditions
annotations: helmFragment(
  helmIf('.Values.ingress.annotations', ...),
  helmIf('eq .Values.cloud "aws"', ...),
  helmComment('Cloud-specific annotations')
)
```

### 4. Leverage helmWith for Nested Objects

```typescript
// ✅ Good: Simplified scope
helmWith('.Values.database', {
  host: helm('{{ .host }}'),  // Instead of .Values.database.host
  port: helm('{{ .port }}')
})
```

### 5. Always Use $ Prefix for Variables

```typescript
// ✅ Good: Proper variable syntax
helmRange('$key, $value', '.Values.secrets', ...)

// ❌ Error: Missing $ prefix
helmRange('key, value', '.Values.secrets', ...)  // Helm error!
```

## 🔍 Common Patterns

### Multi-Cloud Ingress Annotations

```typescript
metadata: {
  annotations: helmFragment(
    helmIf('.Values.ingress.annotations',
      helm('{{- toYaml .Values.ingress.annotations | nindent 4 }}')
    ),
    helmIf('eq .Values.global.env.HOST_ENV "AWS_K8"', {
      'kubernetes.io/ingress.class': 'alb',
      'alb.ingress.kubernetes.io/scheme': 'internet-facing'
    }),
    helmIf('eq .Values.global.env.HOST_ENV "AZURE_K8"', {
      'kubernetes.io/ingress.class': 'nginx',
      'cert-manager.io/cluster-issuer': 'letsencrypt-prod'
    })
  )
}
```

### Dynamic Environment Configuration

```typescript
data: helmIf('.Values.production',
  helmWith('.Values.prod', {
    replicas: helm('{{ .replicas }}'),
    resources: helm('{{ toYaml .resources | nindent 2 }}')
  }),
  helmWith('.Values.dev', {
    replicas: helm('{{ .replicas }}'),
    resources: helm('{{ toYaml .resources | nindent 2 }}')
  })
)
```

### Conditional Service Account Annotations

```typescript
metadata: {
  annotations: helmIf('.Values.serviceAccount.annotations',
    helm('{{- toYaml .Values.serviceAccount.annotations | nindent 4 }}')
  )
}
```

## 📚 Related Documentation

- [API Reference](API-Reference) - Complete API documentation
- [Examples](Examples) - Real-world usage examples
- [Best Practices](Best-Practices) - Recommended patterns

## 🤝 Migration Guide

### From Raw Strings to Type-Safe Helpers

**Before:**
```typescript
labels: helm('{{ include "my-app.labels" . | nindent 4 }}')
```

**After:**
```typescript
labels: helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })
```

**Benefits:**
- Type checking
- IDE autocomplete
- Refactoring support
- Error prevention

---

**Ready to get started?** Check out the [Examples](Examples) page for complete working examples using type-safe helpers.
