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

## 📦 Complete Helper Reference

### Modern Type-Safe Approach: `valuesRef()`

**Recommended for all new code.** The `valuesRef()` system provides 100% type-safe Helm value references with field-level conditionals and scope switching.

#### `v.if()` - Field-Level Conditionals

Conditionally include entire fields with type safety.

**Signature:**
```typescript
v.fieldName.if(() => helmExpression): HelmFieldConditional
```

**Examples:**

```typescript
// Conditional field inclusion
annotations: v.podAnnotations.if(() => helm('{{ toYaml .Values.podAnnotations | nindent 8 }}')),

// Nested conditionals
labels: v.labels.if(() => 
  v.production.if(() => helm('{{ toYaml .Values.prod.labels | nindent 4 }}'))
)
```

**Output:**
```yaml
{{- if .Values.podAnnotations }}
annotations: {{ toYaml .Values.podAnnotations | nindent 8 }}
{{- end }}
```

#### `v.with()` - Field-Level Scope Switching

Changes scope for a specific field with type safety.

**Signature:**
```typescript
v.fieldName.with(() => helmExpression): HelmExpression
```

**Examples:**

```typescript
// Scope switching for field value
nodeSelector: v.nodeSelector.with(() => helm('{{ toYaml . | nindent 8 }}')),

// Database configuration
database: v.database.with(() => helm(`
  host: {{ .host }}
  port: {{ .port }}
  username: {{ .username }}
`))
```

**Output:**
```yaml
{{- with .Values.nodeSelector }}
nodeSelector:
  {{ toYaml . | nindent 8 }}
{{- end }}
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
  v.ingress.annotations.if(() => helm('{{ toYaml .Values.ingress.annotations | nindent 4 }}')),
  v.cloud.if(() => helm('{{ if eq .Values.cloud "aws" }}kubernetes.io/ingress.class: alb{{ end }}'))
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
```

## 🚀 Usage Patterns

### Basic Import

```typescript
import { 
  Rutter,
  helmInclude,
  helmFragment,
  valuesRef,
  createHelmExpression as helm
} from 'timonel';

const v = valuesRef();
```

### Complete Example with valuesRef()

```typescript
const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    replicaCount: 3,
    production: false,
    database: {
      host: 'localhost',
      port: 5432
    }
  }
});

const v = valuesRef();

// Deployment with type-safe helpers
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('my-app.fullname', '.'),
    labels: helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    replicas: v.replicaCount,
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
        }],
        // Type-safe field-level conditionals
        nodeSelector: v.nodeSelector.if(() => helm('{{ toYaml . | nindent 8 }}')),
        affinity: v.affinity.with(() => helm('{{ toYaml . | nindent 8 }}')),
        tolerations: v.tolerations.with(() => helm('{{ toYaml . | nindent 8 }}'))
      }
    }
  }
}, 'deployment');
```

## 🎯 Best Practices

### 1. Use `valuesRef()` for Field-Level Logic

```typescript
// ✅ Good: Type-safe field conditionals
nodeSelector: v.nodeSelector.if(() => helm('{{ toYaml . | nindent 8 }}')),

// ❌ Avoid: Raw strings
nodeSelector: helm('{{ if .Values.nodeSelector }}{{ toYaml .Values.nodeSelector | nindent 8 }}{{ end }}')
```

### 2. Use `helmInclude` for Template Reuse

```typescript
// ✅ Good: Type-safe template inclusion
labels: helmInclude('my-app.labels', '.', { pipe: 'nindent 4' })

// ❌ Avoid: Raw strings
labels: helm('{{ include "my-app.labels" . | nindent 4 }}')
```

### 3. Compose with `helmFragment` for Multiple Conditions

```typescript
// ✅ Good: Compose multiple conditions
annotations: helmFragment(
  v.ingress.annotations.if(() => helm('{{ toYaml .Values.ingress.annotations | nindent 4 }}')),
  helmComment('Cloud-specific annotations')
)
```

### 4. Leverage `v.with()` for Nested Objects

```typescript
// ✅ Good: Simplified scope with type safety
database: v.database.with(() => helm(`
  host: {{ .host }}
  port: {{ .port }}
  username: {{ .username }}
`))
```

## 🔍 Common Patterns

### Multi-Cloud Ingress Annotations

```typescript
metadata: {
  annotations: helmFragment(
    v.ingress.annotations.if(() => helm('{{ toYaml .Values.ingress.annotations | nindent 4 }}')),
    v.cloud.if(() => helm('{{ if eq .Values.cloud "aws" }}kubernetes.io/ingress.class: alb{{ end }}'))
  )
}
```

### Conditional Service Account Annotations

```typescript
metadata: {
  annotations: v.serviceAccount.annotations.if(() => 
    helm('{{ toYaml .Values.serviceAccount.annotations | nindent 4 }}')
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
labels: helm('{{ include "my-app.labels" . | nindent 4 }}'),
nodeSelector: helm('{{ if .Values.nodeSelector }}{{ toYaml .Values.nodeSelector | nindent 8 }}{{ end }}')
```

**After:**
```typescript
labels: helmInclude('my-app.labels', '.', { pipe: 'nindent 4' }),
nodeSelector: v.nodeSelector.if(() => helm('{{ toYaml . | nindent 8 }}'))
```

**Benefits:**
- Type checking
- IDE autocomplete
- Refactoring support
- Error prevention
- 100% type-safe

---

**Ready to get started?** Check out the [Examples](Examples) page for complete working examples using type-safe helpers.
