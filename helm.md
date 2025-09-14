# Helm Utilities (`helm.ts`)

The `helm.ts` file provides utilities for working with Helm templates in a type-safe manner within TypeScript. It includes functions to generate Helm template expressions, validate paths, and handle common Helm operations.

## Key Features

- **Type-safe Helm template generation**: Create Helm template expressions with validation.
- **Built-in references**: Access common Helm variables like `.Release.Name` and `.Chart.Version`.
- **Path validation**: Ensure Helm template paths are valid and secure.
- **Quoting and indentation**: Properly format Helm expressions for YAML embedding.
- **Typed references**: Generate type-specific Helm references for better code safety.

## Functions

### `valuesRef(path: string): string`

Creates a reference to a value in `.Values` of Helm.

```typescript
const imageTag = valuesRef('image.tag');
// Returns: '{{ .Values.image.tag }}'
```

### `requiredValuesRef(path: string, message?: string): string`

Creates a required reference to a value in `.Values`, failing chart rendering if the value is missing.

```typescript
const dbPassword = requiredValuesRef('database.password', 'Database password is required');
// Returns: '{{ required "Database password is required" .Values.database.password }}'
```

### `quote(expr: string): string`

Quotes a Helm template expression for safe YAML embedding.

```typescript
const quoted = quote('{{ .Values.image.tag }}');
// Returns: "'{{ .Values.image.tag }}'"
```

### `indent(n: number, expr: string): string`

Indents text by the specified number of spaces.

```typescript
const indented = indent(4, 'line1\nline2');
// Returns: "    line1\n    line2"
```

### `template(name: string, context = '.'): string`

Inserts a call to a named Helm template using the `template` function.

```typescript
const tmpl = template('myapp.labels');
// Returns: '{{ template "myapp.labels" . }}'
```

### `include(name: string, context = '.'): string`

Inserts a call to a named Helm template using the `include` function (preferred over `template`).

```typescript
const tmpl = include('myapp.labels');
// Returns: '{{ include "myapp.labels" . }}'
```

### `createTypedRef(path: string, type: 'number' | 'boolean' | 'string' | 'float', options?: TypedRefOptions): string`

Generates type-specific Helm references with optional default values.

```typescript
const port = createTypedRef('service.port', 'number', { defaultValue: 8080 });
// Returns: '{{ .Values.service.port | default 8080 }}'
```

## Built-in Helm References

The `helm` object provides common references to Helm's built-in variables:

```typescript
const deploymentName = `${helm.releaseName}-deployment`;
// Uses: '{{ .Release.Name }}-deployment'

const version = helm.chartVersion;
// Uses: '{{ .Chart.Version }}'
```

## Security

All paths are validated using `SecurityUtils.isValidHelmTemplatePath` to ensure they are secure and correctly formatted.

## Usage Example

```typescript
import { valuesRef, requiredValuesRef, helm } from './helm.js';

const deployment = {
  name: `${helm.releaseName}-app`,
  image: {
    repository: 'nginx',
    tag: valuesRef('image.tag'),
  },
  port: requiredValuesRef('service.port', 'Service port is required'),
};
```
