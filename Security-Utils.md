# Security Utils ✅ TESTED

Timonel provides comprehensive security utilities to validate inputs and prevent common security vulnerabilities in CLI tools and chart generation.

**Last Tested**: September 13, 2025  
**Timonel Version**: v2.6.2  
**Test Results**: All security utilities working correctly

## Overview

The `SecurityUtils` class provides static methods for:

- **Environment Variable Security**: Sanitize env vars and prevent injection
- **Image Tag Validation**: Prevent supply chain attacks via insecure tags
- **Secret Name Generation**: Generate secure Kubernetes-compliant names
- **Path Validation**: Prevent path traversal attacks
- **Input Sanitization**: Clean log messages and user inputs
- **File Validation**: Ensure safe file operations
- **Helm Template Security**: Validate template paths
- **Chart Name Validation**: Ensure RFC 1123 compliance

## Environment Variable Security ✅ WORKING

### sanitizeEnvVar()

Sanitizes environment variable names and values for Kubernetes security.

```typescript
import { SecurityUtils } from 'timonel';

// Basic sanitization
const { name, value } = SecurityUtils.sanitizeEnvVar('app-name', 'my-app');
// Result: { name: 'APP_NAME', value: 'my-app' }

// Tested examples
const env1 = SecurityUtils.sanitizeEnvVar('database.host', 'postgres.example.com');
// Returns: { name: 'DATABASE_HOST', value: 'postgres.example.com' }

const env2 = SecurityUtils.sanitizeEnvVar('app.name', 'secure-demo');
// Returns: { name: 'APP_NAME', value: 'secure-demo' }
```

**Security Features**:

- **Command Injection Prevention**: Blocks `$()`, backticks, `${}` patterns
- **Control Character Filtering**: Removes dangerous control characters
- **RFC 1123 Compliance**: Ensures Kubernetes-compatible naming
- **Length Validation**: Prevents DoS through oversized values (32KB limit)

**Injection Prevention** ✅ Verified:

```typescript
// This throws an error
SecurityUtils.sanitizeEnvVar('cmd', '$(rm -rf /)');
// Throws: "Environment variable value contains dangerous pattern (command substitution): $(rm -rf /)"
```

## Image Tag Validation ✅ WORKING

### validateImageTag()

Validates container image tags to prevent supply chain attacks.

```typescript
import { SecurityUtils } from 'timonel';

// Valid tags ✅
SecurityUtils.validateImageTag('1.27.0');    // ✅ Semantic version
SecurityUtils.validateImageTag('v2.1.3');    // ✅ Version with prefix
SecurityUtils.validateImageTag('abc1234');   // ✅ Git hash
SecurityUtils.validateImageTag('2023-12-01'); // ✅ Date-based tag

// Invalid tags ❌ (these throw errors)
SecurityUtils.validateImageTag('latest');    // ❌ Insecure
SecurityUtils.validateImageTag('dev');       // ❌ Insecure
SecurityUtils.validateImageTag('master');    // ❌ Insecure
SecurityUtils.validateImageTag('staging');   // ❌ Insecure
```

**Blocked Tags**: `latest`, `dev`, `master`, `main`, `staging`, `test`, `prod`, `production`

## Secret Name Generation ✅ WORKING

### generateSecretName()

Generates secure, Kubernetes-compliant secret names.

```typescript
import { SecurityUtils } from 'timonel';

// Basic usage
const secretName = SecurityUtils.generateSecretName('My App Config!', 'tls');
// Result: 'my-app-config-tls'

// Tested examples
const dbSecret = SecurityUtils.generateSecretName('database', 'credentials');
// Returns: 'database-credentials'

const appSecret = SecurityUtils.generateSecretName('my-app', 'config');
// Returns: 'my-app-config'

const sanitized = SecurityUtils.generateSecretName('My App Config!', 'v2');
// Returns: 'my-app-config-v2'
```

**Features**:

- Converts to lowercase
- Replaces invalid characters with hyphens
- Ensures RFC 1123 compliance
- Handles special characters and spaces

## Path Security

### validatePath()

Validates and sanitizes file paths to prevent path traversal attacks:

```typescript
import { SecurityUtils } from 'timonel';

const safePath = SecurityUtils.validatePath('./charts/app', process.cwd());

// ❌ These throw errors:
// SecurityUtils.validatePath('../../../etc/passwd', process.cwd());
// SecurityUtils.validatePath('/etc/passwd', process.cwd());
```

**Security Features:**

- Detects `../` and `..\\` sequences
- Prevents URL-encoded traversal (`%2e%2e%2f`)
- Ensures paths stay within allowed base directory

### sanitizeEnvironmentName()

Validates environment names for safe file operations:

```typescript
SecurityUtils.sanitizeEnvironmentName('production'); // ✅ OK
SecurityUtils.sanitizeEnvironmentName('dev-staging'); // ✅ OK
SecurityUtils.sanitizeEnvironmentName('prod/../secrets'); // ❌ Throws
```

## Input Sanitization

### sanitizeLogMessage()

Removes control characters and prevents log injection:

```typescript
const clean = SecurityUtils.sanitizeLogMessage("Hello\r\nWorld\x00");
// Result: "Hello World"
```

## File & Template Validation

### isValidTypeScriptFile()

Ensures only TypeScript files are loaded:

```typescript
SecurityUtils.isValidTypeScriptFile('chart.ts'); // true
SecurityUtils.isValidTypeScriptFile('chart.js'); // false
```

### isValidHelmTemplatePath()

Validates Helm template paths:

```typescript
SecurityUtils.isValidHelmTemplatePath('image.tag'); // true
SecurityUtils.isValidHelmTemplatePath('{{ malicious }}'); // false
```

## Chart Name Validation

### isValidChartName()

Validates chart names according to Helm RFC 1123 rules:

```typescript
SecurityUtils.isValidChartName('my-app'); // true
SecurityUtils.isValidKubernetesName('My-App'); // false
```

## Complete Example

```typescript
import { Rutter, SecurityUtils } from 'timonel';

// Validate image tag
SecurityUtils.validateImageTag('1.25.3');

// Sanitize environment variables
const env1 = SecurityUtils.sanitizeEnvVar('database.host', 'postgres.example.com');
const env2 = SecurityUtils.sanitizeEnvVar('app.name', 'secure-demo');

// Generate secret name
const secretName = SecurityUtils.generateSecretName('my-app', 'config');

// Create secure deployment
const rutter = new Rutter({
  meta: { name: 'secure-app', version: '1.0.0' }
});

rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.25.3', // Validated tag
  env: [env1, env2], // Sanitized env vars
  secrets: [{ name: secretName }] // Generated secret name
});
```

## Error Handling

All SecurityUtils methods throw descriptive errors:

```typescript
try {
  SecurityUtils.validatePath(userPath, baseDir);
} catch (error) {
  console.error(SecurityUtils.sanitizeLogMessage(error.message));
}
```

## Next Steps

- **[API Reference](API-Reference)** - Complete method signatures
- **[Best Practices](Best-Practices)** - Security best practices
- **[Developer Guide](Developer-Guide)** - Secure development patterns
