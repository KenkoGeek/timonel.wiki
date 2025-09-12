# Advanced Helm Functions (v2.6.0+)

Timonel v2.6.0 introduces four powerful new functions for advanced Helm templating scenarios.

## Overview

These functions address common patterns in complex Helm charts:

- **`conditionalRef`** - Conditional value rendering
- **`defaultRef`** - Fallback values with defaults
- **`base64Ref`** - Base64 encoding for secrets
- **`jsonRef`** - JSON serialization for complex configs

## conditionalRef(path, condition)

Renders a value only if a condition is truthy.

### Syntax

```typescript
conditionalRef(path: string, condition: string): string
```

### Examples

```typescript
import { conditionalRef } from 'timonel';

// Basic conditional rendering
const secretName = conditionalRef('database.secretName', 'database.enabled');
// → {{ if .Values.database.enabled }}{{ .Values.database.secretName }}{{ end }}

// Nested conditions
const monitoringUrl = conditionalRef('monitoring.prometheus.url', 'features.monitoring.enabled');
// → {{ if .Values.features.monitoring.enabled }}{{ .Values.monitoring.prometheus.url }}{{ end }}
```

### Use Cases

- Optional database configurations
- Feature-gated services
- Environment-specific resources
- Conditional secrets and configs

```typescript
// Deployment with conditional database
rutter.addDeployment({
  name: 'app',
  image: 'myapp:latest',
  env: [
    {
      name: 'DATABASE_URL',
      value: conditionalRef('database.host', 'database.enabled')
    },
    {
      name: 'REDIS_URL', 
      value: conditionalRef('redis.endpoint', 'cache.enabled')
    }
  ]
});
```

## defaultRef(path, defaultValue)

Provides fallback values when a path is not set.

### Syntax

```typescript
defaultRef(path: string, defaultValue: string): string
```

### Examples

```typescript
import { defaultRef } from 'timonel';

// Image with default tag
const imageTag = defaultRef('image.tag', 'latest');
// → {{ .Values.image.tag | default "latest" }}

// Numeric defaults
const replicas = defaultRef('replicas', '3');
// → {{ .Values.replicas | default "3" }}

// Complex defaults
const logLevel = defaultRef('app.logLevel', 'info');
// → {{ .Values.app.logLevel | default "info" }}
```

### Use Cases

- Default image tags
- Fallback configurations
- Environment-agnostic deployments
- Graceful degradation

```typescript
// Deployment with sensible defaults
rutter.addDeployment({
  name: 'web',
  image: `${defaultRef('image.repository', 'nginx')}:${defaultRef('image.tag', 'latest')}`,
  replicas: Number(defaultRef('replicas', '2')),
  env: [
    {
      name: 'LOG_LEVEL',
      value: defaultRef('logging.level', 'info')
    },
    {
      name: 'PORT',
      value: defaultRef('service.port', '8080')
    }
  ]
});
```

## base64Ref(path)

Encodes values using base64 encoding.

### Syntax

```typescript
base64Ref(path: string): string
```

### Examples

```typescript
import { base64Ref } from 'timonel';

// API key encoding
const encodedKey = base64Ref('secrets.apiKey');
// → {{ .Values.secrets.apiKey | b64enc }}

// Certificate encoding
const tlsCert = base64Ref('tls.certificate');
// → {{ .Values.tls.certificate | b64enc }}
```

### ⚠️ Security Warning

**Base64 is encoding, not encryption!** Base64-encoded data can be easily decoded and should not be considered secure. Use proper encryption for sensitive data.

### Use Cases

- Kubernetes secrets (required format)
- TLS certificates and keys
- Configuration files as secrets
- Binary data in YAML

```typescript
// Secret with base64-encoded values
rutter.addSecret({
  name: 'app-secrets',
  data: {
    'api-key': base64Ref('secrets.apiKey'),
    'tls-cert': base64Ref('tls.certificate'),
    'tls-key': base64Ref('tls.privateKey'),
    'config.json': base64Ref('secrets.configFile')
  }
});
```

## jsonRef(path)

Serializes values to JSON format.

### Syntax

```typescript
jsonRef(path: string): string
```

### Examples

```typescript
import { jsonRef } from 'timonel';

// Configuration object
const appConfig = jsonRef('app.config');
// → {{ .Values.app.config | toJson }}

// Database settings
const dbConfig = jsonRef('database.connection');
// → {{ .Values.database.connection | toJson }}
```

### Use Cases

- Complex configuration objects
- Microservice configurations
- Feature flags as JSON
- Dynamic environment variables

```typescript
// ConfigMap with JSON configurations
rutter.addConfigMap({
  name: 'app-config',
  data: {
    'app-settings.json': jsonRef('app.settings'),
    'feature-flags.json': jsonRef('features'),
    'database-config.json': jsonRef('database.connection'),
    'cache-settings.json': jsonRef('cache.config')
  }
});

// Deployment consuming JSON config
rutter.addDeployment({
  name: 'api',
  image: 'myapi:latest',
  env: [
    {
      name: 'APP_CONFIG',
      value: jsonRef('app.settings')
    },
    {
      name: 'FEATURE_FLAGS',
      value: jsonRef('features.enabled')
    }
  ]
});
```

## Combining Functions

These functions work together for powerful templating:

```typescript
// Advanced example combining all functions
rutter.addDeployment({
  name: 'advanced-app',
  image: `${defaultRef('image.repository', 'myapp')}:${defaultRef('image.tag', 'latest')}`,
  replicas: Number(defaultRef('replicas', '2')),
  env: [
    // Conditional database URL
    {
      name: 'DATABASE_URL',
      value: conditionalRef('database.host', 'database.enabled')
    },
    // JSON configuration with fallback
    {
      name: 'APP_CONFIG',
      value: jsonRef('app.config')
    },
    // Default log level
    {
      name: 'LOG_LEVEL',
      value: defaultRef('logging.level', 'info')
    }
  ]
});

// Secret with conditional and encoded values
rutter.addSecret({
  name: 'app-secrets',
  data: {
    // Base64-encoded API key
    'api-key': base64Ref('secrets.apiKey'),
    // Conditional database password
    'db-password': conditionalRef('database.password', 'database.enabled'),
    // Default certificate with encoding
    'tls-cert': base64Ref('tls.certificate')
  }
});

// ConfigMap with mixed approaches
rutter.addConfigMap({
  name: 'app-config',
  data: {
    // JSON serialized config
    'settings.json': jsonRef('app.settings'),
    // Conditional monitoring endpoint
    'monitoring.url': conditionalRef('monitoring.endpoint', 'monitoring.enabled'),
    // Default application name
    'app.name': defaultRef('app.name', 'my-application')
  }
});
```

## Values.yaml Example

```yaml
# Example values.yaml for advanced functions
image:
  repository: myapp
  tag: v1.2.3

replicas: 3

database:
  enabled: true
  host: postgres.example.com
  password: secret123

monitoring:
  enabled: false
  endpoint: http://prometheus:9090

app:
  name: advanced-demo
  logLevel: debug
  settings:
    maxConnections: 100
    timeout: 30
    features:
      - authentication
      - caching
      - monitoring

secrets:
  apiKey: my-secret-api-key

tls:
  certificate: |
    -----BEGIN CERTIFICATE-----
    MIICljCCAX4CCQCKw...
    -----END CERTIFICATE-----
```

## Migration from Basic Functions

If you're using basic `valuesRef` with manual defaults:

```typescript
// Before (manual approach)
const imageTag = `{{ .Values.image.tag | default "latest" }}`;

// After (using defaultRef)
const imageTag = defaultRef('image.tag', 'latest');
```

```typescript
// Before (manual conditional)
const dbUrl = `{{ if .Values.database.enabled }}{{ .Values.database.host }}{{ end }}`;

// After (using conditionalRef)
const dbUrl = conditionalRef('database.host', 'database.enabled');
```

## Best Practices

1. **Use `defaultRef` for fallback values** instead of manual Helm syntax
2. **Use `conditionalRef` for optional features** to keep templates clean
3. **Use `base64Ref` only for Kubernetes secrets** - remember it's not encryption
4. **Use `jsonRef` for complex configurations** that need structured data
5. **Combine functions** for powerful templating patterns
6. **Validate your values.yaml** structure matches your function calls
7. **Test with different environments** to ensure fallbacks work correctly

## Error Handling

All functions validate input paths and throw descriptive errors:

```typescript
// Invalid path examples (will throw errors)
conditionalRef('', 'enabled'); // Empty path
defaultRef('invalid path', 'default'); // Spaces in path
base64Ref('invalid@path'); // Special characters
jsonRef('path.with.{{template}}'); // Template injection attempt
```

## Security Considerations

- **Path Validation**: All functions validate Helm template paths for security
- **Template Injection**: Functions prevent template injection through path validation
- **Base64 Warning**: Clear documentation that base64 ≠ encryption
- **Input Sanitization**: Default values are properly escaped for YAML safety

These advanced functions make Timonel even more powerful for complex Helm chart generation while maintaining type safety and security best practices.
