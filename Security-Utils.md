# Security Utils

Timonel provides comprehensive security utilities to validate inputs and prevent common security vulnerabilities in CLI tools and chart generation.

## Overview

The `SecurityUtils` class provides static methods for:

- **Path Validation**: Prevent path traversal attacks
- **Input Sanitization**: Clean log messages and user inputs
- **File Validation**: Ensure safe file operations
- **Helm Template Security**: Validate template paths
- **Chart Name Validation**: Ensure RFC 1123 compliance

## Path Security

### validatePath()

Validates and sanitizes file paths to prevent path traversal attacks:

```typescript
import { SecurityUtils } from 'timonel';

try {
  // Safe path validation
  const safePath = SecurityUtils.validatePath(
    './charts/my-app/chart.ts',
    process.cwd()
  );
  console.log('Safe path:', safePath);
} catch (error) {
  console.error('Invalid path:', error.message);
}

// ❌ These will throw errors:
// SecurityUtils.validatePath('../../../etc/passwd', process.cwd());
// SecurityUtils.validatePath('/etc/passwd', process.cwd());
// SecurityUtils.validatePath('charts/../../../secrets', process.cwd());
```

**Security Features:**
- Detects `../` and `..\\` sequences
- Prevents URL-encoded traversal (`%2e%2e%2f`)
- Ensures paths stay within allowed base directory
- Resolves and normalizes paths for comparison

## Input Sanitization

### sanitizeLogMessage()

Removes control characters and prevents log injection:

```typescript
import { SecurityUtils } from 'timonel';

// Clean log messages
const userInput = "Hello\r\nWorld\x00\x1F";
const clean = SecurityUtils.sanitizeLogMessage(userInput);
console.log(clean); // → "Hello World"

// Prevent log injection
const maliciousInput = "Normal log\r\n[ERROR] Fake error message";
const sanitized = SecurityUtils.sanitizeLogMessage(maliciousInput);
console.log(sanitized); // → "Normal log [ERROR] Fake error message"
```

**Removes:**
- Control characters (ASCII 0-31 and 127)
- Carriage returns and line feeds
- Null bytes and other dangerous characters

### sanitizeEnvironmentName()

Validates environment names for safe file operations:

```typescript
import { SecurityUtils } from 'timonel';

try {
  // Valid environment names
  const env1 = SecurityUtils.sanitizeEnvironmentName('production'); // ✅ OK
  const env2 = SecurityUtils.sanitizeEnvironmentName('dev-staging'); // ✅ OK
  const env3 = SecurityUtils.sanitizeEnvironmentName('test_env'); // ✅ OK
  
  // Invalid names throw errors
  SecurityUtils.sanitizeEnvironmentName('prod/../secrets'); // ❌ Throws
  SecurityUtils.sanitizeEnvironmentName('env with spaces'); // ❌ Throws
  SecurityUtils.sanitizeEnvironmentName(''); // ❌ Throws
} catch (error) {
  console.error('Invalid environment name:', error.message);
}
```

**Validation Rules:**
- Only alphanumeric, hyphens, and underscores
- 1-63 characters length
- No path traversal sequences

## File Validation

### isValidTypeScriptFile()

Ensures only TypeScript files are loaded dynamically:

```typescript
import { SecurityUtils } from 'timonel';

// File extension validation
console.log(SecurityUtils.isValidTypeScriptFile('chart.ts')); // → true
console.log(SecurityUtils.isValidTypeScriptFile('chart.tsx')); // → true
console.log(SecurityUtils.isValidTypeScriptFile('chart.js')); // → false
console.log(SecurityUtils.isValidTypeScriptFile('malicious.exe')); // → false

// Use in dynamic imports
const filePath = './charts/my-app/chart.ts';
if (SecurityUtils.isValidTypeScriptFile(filePath)) {
  // Safe to import
  const module = await import(filePath);
} else {
  throw new Error('Only TypeScript files allowed');
}
```

## Helm Template Security

### isValidHelmTemplatePath()

Validates Helm template paths to prevent template injection:

```typescript
import { SecurityUtils } from 'timonel';

// Valid Helm paths
console.log(SecurityUtils.isValidHelmTemplatePath('image.tag')); // → true
console.log(SecurityUtils.isValidHelmTemplatePath('database.host')); // → true
console.log(SecurityUtils.isValidHelmTemplatePath('app.config-map')); // → true

// Invalid paths
console.log(SecurityUtils.isValidHelmTemplatePath('{{ malicious }}')); // → false
console.log(SecurityUtils.isValidHelmTemplatePath('path with spaces')); // → false
console.log(SecurityUtils.isValidHelmTemplatePath('')); // → false

// Use with valuesRef
import { valuesRef } from 'timonel';

function safeValuesRef(path: string): string {
  if (!SecurityUtils.isValidHelmTemplatePath(path)) {
    throw new Error(`Invalid Helm template path: ${path}`);
  }
  return valuesRef(path);
}
```

## Chart Name Validation

### isValidChartName()

Validates chart names according to Helm RFC 1123 rules:

```typescript
import { SecurityUtils } from 'timonel';

// Valid chart names
console.log(SecurityUtils.isValidChartName('my-app')); // → true
console.log(SecurityUtils.isValidChartName('wordpress')); // → true
console.log(SecurityUtils.isValidChartName('app-v2')); // → true

// Invalid chart names
console.log(SecurityUtils.isValidChartName('My-App')); // → false (uppercase)
console.log(SecurityUtils.isValidChartName('app_name')); // → false (underscore)
console.log(SecurityUtils.isValidChartName('-app')); // → false (starts with hyphen)
console.log(SecurityUtils.isValidChartName('app-')); // → false (ends with hyphen)

// Use in chart creation
function createChart(name: string) {
  if (!SecurityUtils.isValidChartName(name)) {
    throw new Error('Invalid chart name: must be RFC 1123 compliant');
  }
  // Proceed with chart creation
}
```

### isValidSubchartName()

Validates subchart names (same rules as chart names):

```typescript
import { SecurityUtils } from 'timonel';

// Validate subchart names
const subchartName = 'database';
if (SecurityUtils.isValidSubchartName(subchartName)) {
  // Add to umbrella chart
  umbrella.addSubchart(subchartName);
}
```

## CLI Integration

The Timonel CLI uses these security utilities internally:

```typescript
// Path validation in CLI commands
const chartPath = SecurityUtils.validatePath(
  path.join(projectDir, 'chart.ts'),
  process.cwd()
);

// Chart name validation
if (!SecurityUtils.isValidChartName(chartName)) {
  console.error('Invalid chart name: must be RFC 1123 compliant');
  process.exit(1);
}

// Log sanitization
console.log(SecurityUtils.sanitizeLogMessage(`Chart created: ${chartPath}`));
```

## Best Practices

### 1. Always Validate User Input

```typescript
// ✅ Good: Validate before use
function processChart(name: string, path: string) {
  if (!SecurityUtils.isValidChartName(name)) {
    throw new Error('Invalid chart name');
  }
  
  const safePath = SecurityUtils.validatePath(path, process.cwd());
  // Proceed with safe inputs
}

// ❌ Bad: Use input directly
function processChart(name: string, path: string) {
  // Direct use without validation
  fs.readFileSync(path); // Vulnerable to path traversal
}
```

### 2. Sanitize All Log Output

```typescript
// ✅ Good: Sanitize log messages
function logError(userMessage: string) {
  const clean = SecurityUtils.sanitizeLogMessage(userMessage);
  console.error(`Error: ${clean}`);
}

// ❌ Bad: Log user input directly
function logError(userMessage: string) {
  console.error(`Error: ${userMessage}`); // Vulnerable to log injection
}
```

### 3. Validate File Extensions

```typescript
// ✅ Good: Check file types
function loadModule(filePath: string) {
  if (!SecurityUtils.isValidTypeScriptFile(filePath)) {
    throw new Error('Only TypeScript files allowed');
  }
  return import(filePath);
}

// ❌ Bad: Load any file
function loadModule(filePath: string) {
  return import(filePath); // Could load malicious files
}
```

### 4. Use Centralized Validation

```typescript
// ✅ Good: Centralized security checks
class ChartManager {
  createChart(name: string, path: string) {
    // All validation in one place
    if (!SecurityUtils.isValidChartName(name)) {
      throw new Error('Invalid chart name');
    }
    
    const safePath = SecurityUtils.validatePath(path, this.baseDir);
    
    if (!SecurityUtils.isValidTypeScriptFile(safePath)) {
      throw new Error('Invalid file type');
    }
    
    // Proceed with validated inputs
  }
}
```

## Security Considerations

### Path Traversal Prevention

- Always use `validatePath()` for user-provided paths
- Never trust relative paths from user input
- Validate against a known safe base directory

### Input Sanitization

- Sanitize all user input before logging
- Remove control characters that could break terminals
- Prevent log injection attacks

### File Type Validation

- Only allow expected file extensions
- Validate before dynamic imports
- Use allowlists, not blocklists

### Template Security

- Validate Helm template paths
- Prevent template injection attacks
- Use safe character sets for paths

## Error Handling

All SecurityUtils methods throw descriptive errors:

```typescript
try {
  SecurityUtils.validatePath(userPath, baseDir);
} catch (error) {
  if (error.message.includes('path traversal')) {
    // Handle traversal attempt
  } else if (error.message.includes('must be within')) {
    // Handle out-of-bounds path
  }
  // Log sanitized error
  console.error(SecurityUtils.sanitizeLogMessage(error.message));
}
```

## Next Steps

- **[CLI Commands](CLI-Commands)** - See security in CLI usage
- **[Best Practices](Best-Practices)** - Security best practices
- **[Developer Guide](Developer-Guide)** - Secure development patterns
