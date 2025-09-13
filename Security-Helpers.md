# Security Helpers (v2.6.0+)

Timonel v2.6.0 introduces three essential security helper functions to enhance Kubernetes security and prevent common vulnerabilities in generated Helm charts.

## Overview

The security helpers provide proactive validation and sanitization to prevent:
- **Command injection attacks** through environment variables
- **Supply chain attacks** via insecure image tags
- **Resource naming conflicts** and security issues

## sanitizeEnvVar(name, value)

Sanitizes environment variable names and values for Kubernetes security.

### Syntax

```typescript
SecurityUtils.sanitizeEnvVar(name: string, value: string): { name: string; value: string }
```

### Security Features

- **Command Injection Prevention**: Blocks `$()`, backticks, `${}` patterns
- **Control Character Filtering**: Removes dangerous control characters
- **RFC 1123 Compliance**: Ensures Kubernetes-compatible naming
- **Length Validation**: Prevents DoS through oversized values (32KB limit)

### Examples

```typescript
import { SecurityUtils } from 'timonel';

// Basic sanitization
const result = SecurityUtils.sanitizeEnvVar('database.url', 'postgres://localhost:5432/db');
// Returns: { name: 'DATABASE_URL', value: 'postgres://localhost:5432/db' }

// Handles special characters
const appVar = SecurityUtils.sanitizeEnvVar('my-app.config', 'production');
// Returns: { name: 'MY_APP_CONFIG', value: 'production' }

// Prevents injection attacks
try {
  SecurityUtils.sanitizeEnvVar('cmd', '$(rm -rf /)');
} catch (error) {
  console.log('Blocked dangerous command injection');
}
```

### Use Cases

- Sanitizing user-provided environment variable names
- Validating configuration values from external sources
- Preventing injection attacks in containerized applications
- Ensuring Kubernetes naming compliance

## validateImageTag(tag)

Validates container image tags for security best practices.

### Syntax

```typescript
SecurityUtils.validateImageTag(tag: string): boolean
```

### Security Features

- **Dangerous Tag Detection**: Rejects `latest`, `master`, `dev`, `staging`, etc.
- **Format Validation**: Ensures Docker-compatible tag format
- **Length Limits**: Prevents oversized tags (128 character limit)
- **Pattern Recognition**: Warns about non-standard versioning patterns

### Examples

```typescript
import { SecurityUtils } from 'timonel';

// Valid specific versions
SecurityUtils.validateImageTag('1.27.0'); // ✅ Valid
SecurityUtils.validateImageTag('v2.1.3'); // ✅ Valid
SecurityUtils.validateImageTag('abc1234'); // ✅ Valid (hash)
SecurityUtils.validateImageTag('2023-12-01'); // ✅ Valid (date)

// Rejected dangerous tags
try {
  SecurityUtils.validateImageTag('latest');
} catch (error) {
  console.log("Insecure image tag detected: 'latest'. Use specific version tags for security.");
}

try {
  SecurityUtils.validateImageTag('dev');
} catch (error) {
  console.log("Insecure image tag detected: 'dev'. Use specific version tags for security.");
}
```

### Dangerous Tags List

The following tags are automatically rejected:
- `latest` - Mutable, points to different images over time
- `master` / `main` - Branch-based tags that change
- `dev` / `development` - Development builds
- `test` / `staging` - Testing environments
- And other non-specific mutable tags

### Use Cases

- Enforcing specific versioning in production deployments
- Preventing supply chain attacks via mutable tags
- Ensuring reproducible container deployments
- Compliance with security policies

## generateSecretName(baseName, suffix?)

Generates secure names for Kubernetes secrets following RFC 1123 compliance.

### Syntax

```typescript
SecurityUtils.generateSecretName(baseName: string, suffix?: string): string
```

### Security Features

- **RFC 1123 Compliance**: Ensures Kubernetes-compatible naming
- **Character Sanitization**: Replaces invalid characters safely
- **Length Management**: Handles length limits (63 characters)
- **Collision Prevention**: Consistent naming patterns

### Examples

```typescript
import { SecurityUtils } from 'timonel';

// Basic secret naming
const secretName = SecurityUtils.generateSecretName('database-credentials');
// Returns: 'database-credentials'

// With suffix
const appSecret = SecurityUtils.generateSecretName('my-app', 'config');
// Returns: 'my-app-config'

// Sanitizes invalid characters
const sanitized = SecurityUtils.generateSecretName('My App Config!', 'v2');
// Returns: 'my-app-config-v2'

// Handles numeric prefixes
const numericSecret = SecurityUtils.generateSecretName('123-secret');
// Returns: 's123-secret'
```

### Use Cases

- Generating consistent secret names across environments
- Ensuring Kubernetes naming compliance
- Preventing resource naming conflicts
- Organizing secrets with systematic naming

## Practical Integration

### Deployment with Security Helpers

```typescript
import { Rutter, SecurityUtils, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'secure-app', version: '1.0.0' },
  defaultValues: {
    image: { repository: 'myapp', tag: '1.2.3' },
    database: { host: 'postgres.example.com' },
  },
});

// Validate image tag before use
SecurityUtils.validateImageTag('1.2.3'); // Throws if invalid

// Create deployment with sanitized environment variables
const envVars = [
  SecurityUtils.sanitizeEnvVar('database.host', 'postgres.example.com'),
  SecurityUtils.sanitizeEnvVar('app.name', 'secure-demo'),
];

rutter.addDeployment({
  name: 'secure-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  env: envVars.map(envVar => ({
    name: envVar.name,
    value: envVar.value,
  })),
});

// Create secrets with secure naming
const dbSecretName = SecurityUtils.generateSecretName('database', 'credentials');
const appSecretName = SecurityUtils.generateSecretName('app', 'config');

rutter.addSecret({
  name: dbSecretName,
  data: {
    host: valuesRef('database.host'),
    username: valuesRef('database.username'),
  },
});
```

### Multi-Environment Security

```typescript
// Development environment - relaxed validation
const devEnvVars = [
  SecurityUtils.sanitizeEnvVar('debug.enabled', 'true'),
  SecurityUtils.sanitizeEnvVar('log.level', 'debug'),
];

// Production environment - strict validation
try {
  SecurityUtils.validateImageTag(productionTag);
  const prodEnvVars = [
    SecurityUtils.sanitizeEnvVar('database.ssl', 'require'),
    SecurityUtils.sanitizeEnvVar('monitoring.enabled', 'true'),
  ];
} catch (error) {
  throw new Error(`Production deployment blocked: ${error.message}`);
}
```

## Security Best Practices

### Environment Variables
1. **Always sanitize** user-provided environment variable names and values
2. **Validate sources** before passing to `sanitizeEnvVar`
3. **Use secrets** for sensitive data instead of environment variables
4. **Limit scope** of environment variables to necessary components

### Image Tags
1. **Use specific versions** (semantic versioning preferred)
2. **Validate in CI/CD** pipelines before deployment
3. **Pin dependencies** to specific image tags
4. **Regular updates** with security patches

### Secret Names
1. **Use consistent naming** patterns across environments
2. **Include environment** or purpose in suffix
3. **Avoid sensitive information** in secret names themselves
4. **Document naming** conventions for team consistency

## Error Handling

All security helpers provide descriptive error messages:

```typescript
try {
  SecurityUtils.sanitizeEnvVar('', 'value');
} catch (error) {
  // Error: Environment variable name must be a non-empty string
}

try {
  SecurityUtils.validateImageTag('latest');
} catch (error) {
  // Error: Insecure image tag detected: 'latest'. Use specific version tags for security.
}

try {
  SecurityUtils.generateSecretName('!!!');
} catch (error) {
  // Error: Base name contains no valid characters
}
```

## Migration from Manual Validation

### Before (Manual Approach)
```typescript
// Manual environment variable handling
const envName = userInput.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
const envValue = userValue; // No validation!

// Manual image tag checking
if (imageTag === 'latest') {
  console.warn('Using latest tag is not recommended');
}

// Manual secret naming
const secretName = appName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
```

### After (Security Helpers)
```typescript
// Secure environment variable handling
const { name, value } = SecurityUtils.sanitizeEnvVar(userInput, userValue);

// Secure image tag validation
SecurityUtils.validateImageTag(imageTag); // Throws on insecure tags

// Secure secret naming
const secretName = SecurityUtils.generateSecretName(appName, 'config');
```

## Performance Considerations

- **Input validation** happens before expensive operations
- **Length limits** prevent DoS attacks
- **Efficient patterns** for common use cases
- **Minimal overhead** in typical usage scenarios

## Future Enhancements

The security helpers will be enhanced in future versions with:
- **Configurable tag policies** for different environments
- **Custom validation rules** for organization-specific requirements
- **Integration with secret management** systems
- **Audit logging** for security events

## Related Documentation

- **[Security Utils](Security-Utils)** - Core security utilities
- **[Best Practices](Best-Practices)** - Security best practices
- **[Examples](Examples)** - Real-world security examples
- **[Network Security](Network-Security)** - NetworkPolicies and Zero Trust
