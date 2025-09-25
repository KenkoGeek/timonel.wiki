# Helm Helpers System

The Helm Helpers System in Timonel provides a comprehensive set of pre-built Helm template helpers organized into four main categories: environment management, GitOps integration, observability, and validation.

## 🎯 Overview

Timonel's enhanced Helm helpers system offers:

- **Modular Architecture**: Organized helper categories with clear separation of concerns
- **Performance Optimized**: O(1) lookups and cached template compilation
- **Type Safety**: Full TypeScript support with comprehensive interfaces
- **Helm Compatible**: All helpers validated with `helm lint`
- **Extensible**: Easy to add custom helpers and categories

## 📦 Helper Categories

### 🌍 Environment Helpers (`env`)

Environment and configuration management helpers for robust environment variable handling and configuration merging.

```typescript
import { ENV_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - env.required: Required environment variable validation
// - env.isDev, env.isProd, env.isStaging, env.isTest: Environment detection
// - config.merge: Configuration merging with precedence
// - config.getOrDefault: Safe configuration value retrieval
```

**Example Usage:**
```yaml
# In your Helm template
{{- if env.isProd }}
  replicas: 3
{{- else }}
  replicas: 1
{{- end }}

{{- $dbHost := env.required "DB_HOST" }}
```

### 🔄 GitOps Helpers (`gitops`)

CI/CD integration and deployment metadata helpers for modern GitOps workflows.

```typescript
import { GITOPS_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - gitops.commit: Git commit information
// - gitops.branch: Branch name extraction
// - gitops.tag: Git tag information
// - gitops.buildNumber: Build number from CI
// - gitops.deploymentId: Unique deployment identifier
```

**Example Usage:**
```yaml
# Add deployment metadata
metadata:
  labels:
    app.kubernetes.io/version: {{ gitops.tag | default "latest" }}
    deployment.timonel.io/build: {{ gitops.buildNumber }}
    deployment.timonel.io/commit: {{ gitops.commit | trunc 8 }}
```

### 📊 Observability Helpers (`observability`)

Monitoring, tracing, and health check helpers for comprehensive observability.

```typescript
import { OBSERVABILITY_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - observability.healthCheck: Health check endpoint configuration
// - observability.metrics: Metrics collection setup
// - observability.tracing: Distributed tracing configuration
// - observability.logging: Structured logging configuration
// - observability.alerts: Alert rule generation
```

**Example Usage:**
```yaml
# Health check configuration
spec:
  containers:
  - name: app
    livenessProbe:
      httpGet:
        path: {{ observability.healthCheck "/health" }}
        port: 8080
    readinessProbe:
      httpGet:
        path: {{ observability.healthCheck "/ready" }}
        port: 8080
```

### ✅ Validation Helpers (`validation`)

Type safety and format validation helpers for data integrity.

```typescript
import { VALIDATION_HELPERS } from 'timonel/lib/utils/helmHelpers';

// Available helpers:
// - validation.email: Email format validation
// - validation.url: URL format validation
// - validation.ip: IP address validation
// - validation.port: Port number validation
// - validation.resourceName: Kubernetes resource name validation
```

**Example Usage:**
```yaml
# Validate configuration values
{{- if validation.email .Values.adminEmail }}
  adminEmail: {{ .Values.adminEmail }}
{{- else }}
  {{- fail "Invalid email format" }}
{{- end }}
```

## 🚀 Usage Patterns

### Basic Helper Usage

```typescript
import { getNewHelpersByCategory, formatNewHelpers } from 'timonel/lib/utils/helmHelpers';

// Get specific helper category
const envHelpers = getNewHelpersByCategory('env');

// Format helpers for Helm template
const helpersTemplate = formatNewHelpers(envHelpers);
```

### Options-Based Helper Selection

```typescript
import { getHelpersByOptions } from 'timonel/lib/utils/helmHelpers';

// Select helpers based on requirements
const helpers = getHelpersByOptions({
  includeEnv: true,
  includeGitops: true,
  includeObservability: false,
  includeValidation: true,
});
```

### Custom Helper Integration

```typescript
import { createNewHelper, generateNewHelpersTemplate } from 'timonel/lib/utils/helmHelpers';

// Create custom helper
const customHelper = createNewHelper('custom.myHelper', `
{{- $value := . -}}
{{- if $value }}
  {{- $value | upper }}
{{- else }}
  {{- "DEFAULT" }}
{{- end }}
`);

// Generate complete template with custom helpers
const template = generateNewHelpersTemplate(
  { includeEnv: true },
  [customHelper]
);
```

## 🔧 Advanced Features

### Performance Optimization

The helpers system includes several performance optimizations:

- **Cached Compilation**: Templates are compiled once and cached
- **Map-based Lookups**: O(1) time complexity for helper retrieval
- **Lazy Loading**: Helpers are loaded only when needed

```typescript
import { getCachedNewHelpersTemplate } from 'timonel/lib/utils/helmHelpers';

// Use cached template generation
const template = getCachedNewHelpersTemplate({
  includeEnv: true,
  includeGitops: true,
});
```

### Helper Validation

```typescript
import { validateHelperNames } from 'timonel/lib/utils/helmHelpers';

// Validate helper names for Helm compatibility
try {
  validateHelperNames(helpers);
  console.log('All helpers have valid names');
} catch (error) {
  console.error('Validation failed:', error.message);
}
```

### Helper Statistics

```typescript
import { getHelperStatistics } from 'timonel/lib/utils/helmHelpers';

// Get statistics about helpers
const stats = getHelperStatistics(helpers);
console.log(`Total helpers: ${stats.totalHelpers}`);
console.log(`Average template length: ${stats.averageTemplateLength}`);
console.log(`Longest helper: ${stats.longestHelper}`);
```

## 🎯 Best Practices

### 1. Selective Helper Usage

Only include helpers you actually need to keep templates lean:

```typescript
// ✅ Good: Selective inclusion
const helpers = getHelpersByOptions({
  includeEnv: true,
  includeValidation: true,
  includeGitops: false,
  includeObservability: false,
});

// ❌ Avoid: Including all helpers unnecessarily
const allHelpers = getHelpersByOptions({
  includeEnv: true,
  includeGitops: true,
  includeObservability: true,
  includeValidation: true,
});
```

### 2. Custom Helper Naming

Follow consistent naming conventions for custom helpers:

```typescript
// ✅ Good: Descriptive, namespaced names
const customHelper = createNewHelper('myapp.databaseUrl', '...');
const customHelper2 = createNewHelper('myapp.apiKey', '...');

// ❌ Avoid: Generic or unclear names
const customHelper = createNewHelper('helper1', '...');
const customHelper2 = createNewHelper('util', '...');
```

### 3. Template Validation

Always validate your templates with Helm:

```bash
# Validate generated templates
helm lint ./dist
helm template ./dist --dry-run
```

## 🔍 Troubleshooting

### Common Issues

**Helper Not Found Error:**
```
Error: Unknown helper category: invalid
```
**Solution:** Use valid category names: `env`, `gitops`, `observability`, `validation`

**Helm Template Error:**
```
Error: template: my-chart/templates/deployment.yaml:1:1: executing "my-chart/templates/deployment.yaml"
```
**Solution:** Validate helper syntax with `helm lint` and check for balanced parentheses/quotes

**Performance Issues:**
**Solution:** Use cached template generation and selective helper inclusion

### Debug Mode

Enable debug logging to troubleshoot helper issues:

```typescript
import { logger } from 'timonel/lib/utils/logger';

// Enable debug logging
logger.level = 'debug';

// Helper operations will now log detailed information
const helpers = getNewHelpersByCategory('env');
```

## 📚 Related Documentation

- [API Reference](API-Reference) - Complete API documentation
- [Custom Helpers](Custom-Helpers) - Creating custom helpers
- [Best Practices](Best-Practices) - Recommended patterns
- [Examples](Examples) - Real-world usage examples

## 🤝 Contributing

Want to add new helpers or improve existing ones? See our [Contributing Guide](Contributing) for details on:

- Adding new helper categories
- Creating custom helpers
- Improving existing helpers
- Testing helper functionality

---

**Next Steps:**
- [Custom Helpers](Custom-Helpers) - Learn to create your own helpers
- [Best Practices](Best-Practices) - Follow recommended patterns
- [Examples](Examples) - See helpers in action
