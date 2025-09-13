# Resource Naming

Timonel provides utilities for consistent and safe Kubernetes resource naming and manifest file generation.

## Overview

The resource naming utilities help with:

- **Resource Identification**: Generate descriptive names from Kubernetes objects
- **Manifest File Naming**: Create consistent file names for generated templates
- **Name Sanitization**: Ensure Kubernetes-compatible names
- **Name Validation**: Verify names follow Kubernetes rules

## Resource Name Generation

### getResourceName()

Generates descriptive names from Kubernetes resource objects:

```typescript
import { getResourceName } from 'timonel';

// From complete resource object
const deployment = {
  kind: 'Deployment',
  metadata: { name: 'web-server' }
};
console.log(getResourceName(deployment)); // → "deployment-web-server"

// From partial objects
const service = {
  kind: 'Service',
  metadata: { name: 'api' }
};
console.log(getResourceName(service)); // → "service-api"

// Fallback behavior
console.log(getResourceName({ kind: 'ConfigMap' })); // → "configmap"
console.log(getResourceName({ metadata: { name: 'data' } })); // → "data"
console.log(getResourceName({})); // → "resource"
```

**Naming Pattern:**

- Format: `{kind-lowercase}-{name}`
- Falls back to `kind` only if no name
- Falls back to `name` only if no kind
- Falls back to `"resource"` if neither

## Manifest File Naming

### generateManifestName()

Creates consistent file names for Helm templates:

```typescript
import { generateManifestName } from 'timonel';

const resource = {
  kind: 'Deployment',
  metadata: { name: 'web-app' }
};

// Descriptive naming (default)
const descriptive = generateManifestName(resource, 'descriptive');
console.log(descriptive); // → "deployment-web-app"

// Numbered naming
const numbered = generateManifestName(resource, 'numbered', 1);
console.log(numbered); // → "manifests-001"

// With custom prefix
const prefixed = generateManifestName(resource, 'numbered', 5, 'app');
console.log(prefixed); // → "app-005"

// Kind-only naming
const kindOnly = generateManifestName(resource, 'kind-only');
console.log(kindOnly); // → "deployment"

// Name-only naming
const nameOnly = generateManifestName(resource, 'name-only');
console.log(nameOnly); // → "web-app"
```

### Naming Strategies

#### 1. Descriptive (Recommended)

Best for most use cases - provides clear resource identification:

```typescript
// Examples of descriptive naming
generateManifestName({ kind: 'Deployment', metadata: { name: 'api' } });
// → "deployment-api"

generateManifestName({ kind: 'Service', metadata: { name: 'database' } });
// → "service-database"

generateManifestName({ kind: 'ConfigMap', metadata: { name: 'app-config' } });
// → "configmap-app-config"
```

#### 2. Numbered

Useful for sequential resource generation:

```typescript
const resources = [
  { kind: 'Deployment', metadata: { name: 'web' } },
  { kind: 'Service', metadata: { name: 'web' } },
  { kind: 'ConfigMap', metadata: { name: 'config' } }
];

resources.forEach((resource, index) => {
  const fileName = generateManifestName(resource, 'numbered', index + 1);
  console.log(fileName);
});
// → "manifests-001"
// → "manifests-002" 
// → "manifests-003"
```

#### 3. Kind-Only

When you have one resource per kind:

```typescript
generateManifestName({ kind: 'Deployment' }, 'kind-only');
// → "deployment"

generateManifestName({ kind: 'Service' }, 'kind-only');
// → "service"
```

#### 4. Name-Only

When resource names are unique across kinds:

```typescript
generateManifestName({ metadata: { name: 'wordpress' } }, 'name-only');
// → "wordpress"

generateManifestName({ metadata: { name: 'mysql' } }, 'name-only');
// → "mysql"
```

## Name Sanitization

### sanitizeKubernetesName()

Converts arbitrary strings to Kubernetes-compatible names:

```typescript
import { sanitizeKubernetesName } from 'timonel';

// Basic sanitization
console.log(sanitizeKubernetesName('My App Name')); // → "my-app-name"
console.log(sanitizeKubernetesName('API_v2.0')); // → "api-v2-0"
console.log(sanitizeKubernetesName('web@server')); // → "web-server"

// Handle edge cases
console.log(sanitizeKubernetesName('---app---')); // → "app"
console.log(sanitizeKubernetesName('APP_NAME_123')); // → "app-name-123"
console.log(sanitizeKubernetesName('a'.repeat(100))); // → "aaa...aaa" (63 chars max)
```

**Sanitization Rules:**

- Converts to lowercase
- Replaces non-alphanumeric characters with hyphens
- Removes leading/trailing hyphens
- Collapses multiple hyphens into one
- Truncates to 63 characters maximum

### Use Cases

```typescript
// User input sanitization
function createResource(userProvidedName: string) {
  const safeName = sanitizeKubernetesName(userProvidedName);
  
  return {
    kind: 'Deployment',
    metadata: { name: safeName }
  };
}

// Environment-based naming
function getEnvironmentName(env: string, app: string) {
  return sanitizeKubernetesName(`${app}-${env}`);
}

console.log(getEnvironmentName('Production', 'My API')); // → "my-api-production"
```

## Name Validation

### isValidKubernetesName()

Validates names against Kubernetes RFC 1123 rules:

```typescript
import { isValidKubernetesName } from 'timonel';

// Valid names
console.log(isValidKubernetesName('web-app')); // → true
console.log(isValidKubernetesName('api-v2')); // → true
console.log(isValidKubernetesName('database123')); // → true
console.log(isValidKubernetesName('a')); // → true

// Invalid names
console.log(isValidKubernetesName('Web-App')); // → false (uppercase)
console.log(isValidKubernetesName('web_app')); // → false (underscore)
console.log(isValidKubernetesName('-webapp')); // → false (starts with hyphen)
console.log(isValidKubernetesName('webapp-')); // → false (ends with hyphen)
console.log(isValidKubernetesName('')); // → false (empty)
console.log(isValidKubernetesName('a'.repeat(64))); // → false (too long)
```

**Validation Rules:**

- Must start and end with alphanumeric character
- Can contain hyphens in the middle
- Only lowercase letters, numbers, and hyphens
- Maximum 63 characters
- Cannot be empty

### Validation in Practice

```typescript
function createKubernetesResource(name: string, kind: string) {
  if (!isValidKubernetesName(name)) {
    // Auto-sanitize invalid names
    name = sanitizeKubernetesName(name);
    console.warn(`Name sanitized to: ${name}`);
  }
  
  return {
    kind,
    metadata: { name }
  };
}

// Usage
const resource1 = createKubernetesResource('My App', 'Deployment');
// Warning: Name sanitized to: my-app
// Returns: { kind: 'Deployment', metadata: { name: 'my-app' } }
```

## Integration with Rutter

The naming utilities integrate seamlessly with Timonel's chart generation:

```typescript
import { Rutter, generateManifestName, sanitizeKubernetesName } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  // Custom manifest naming strategy
  manifestNaming: 'descriptive'
});

// Resources automatically get proper names
const deployment = rutter.addDeployment({
  name: sanitizeKubernetesName('Web Server API'),
  image: 'nginx:1.27'
});

// Generated file will be: deployment-web-server-api.yaml
```

## Advanced Patterns

### Dynamic Resource Naming

```typescript
function createMicroserviceResources(serviceName: string, environment: string) {
  const baseName = sanitizeKubernetesName(`${serviceName}-${environment}`);
  
  const resources = [];
  
  // Deployment
  resources.push({
    fileName: generateManifestName({ 
      kind: 'Deployment', 
      metadata: { name: baseName } 
    }),
    resource: { kind: 'Deployment', metadata: { name: baseName } }
  });
  
  // Service
  resources.push({
    fileName: generateManifestName({ 
      kind: 'Service', 
      metadata: { name: `${baseName}-svc` } 
    }),
    resource: { kind: 'Service', metadata: { name: `${baseName}-svc` } }
  });
  
  return resources;
}

const microservice = createMicroserviceResources('User API', 'production');
// Results in:
// - deployment-user-api-production.yaml
// - service-user-api-production-svc.yaml
```

### Bulk Resource Processing

```typescript
function processResourceBatch(resources: any[], strategy: NamingStrategy = 'descriptive') {
  return resources.map((resource, index) => ({
    originalResource: resource,
    fileName: generateManifestName(resource, strategy, index + 1),
    sanitizedName: sanitizeKubernetesName(getResourceName(resource))
  }));
}

const batch = [
  { kind: 'Deployment', metadata: { name: 'Web App' } },
  { kind: 'Service', metadata: { name: 'API Gateway' } },
  { kind: 'ConfigMap', metadata: { name: 'App Config' } }
];

const processed = processResourceBatch(batch);
console.log(processed);
// Results in sanitized names and consistent file naming
```

## Best Practices

### 1. Always Sanitize User Input

```typescript
// ✅ Good: Sanitize user-provided names
function createChart(userAppName: string) {
  const safeName = sanitizeKubernetesName(userAppName);
  return new Rutter({ meta: { name: safeName, version: '1.0.0' } });
}

// ❌ Bad: Use user input directly
function createChart(userAppName: string) {
  return new Rutter({ meta: { name: userAppName, version: '1.0.0' } });
}
```

### 2. Use Descriptive Naming

```typescript
// ✅ Good: Descriptive file names
const fileName = generateManifestName(resource, 'descriptive');
// → "deployment-web-server.yaml"

// ❌ Bad: Generic numbering for everything
const fileName = generateManifestName(resource, 'numbered', index);
// → "manifests-001.yaml" (unclear what this contains)
```

### 3. Validate Before Use

```typescript
// ✅ Good: Validate then sanitize if needed
function ensureValidName(name: string): string {
  if (isValidKubernetesName(name)) {
    return name;
  }
  return sanitizeKubernetesName(name);
}

// ❌ Bad: Always sanitize without checking
function ensureValidName(name: string): string {
  return sanitizeKubernetesName(name); // Unnecessary if already valid
}
```

### 4. Consistent Naming Patterns

```typescript
// ✅ Good: Consistent naming across resources
const baseName = sanitizeKubernetesName(appName);
const deploymentName = baseName;
const serviceName = `${baseName}-svc`;
const configMapName = `${baseName}-config`;

// ❌ Bad: Inconsistent naming
const deploymentName = sanitizeKubernetesName(appName);
const serviceName = sanitizeKubernetesName(`${appName}Service`);
const configMapName = sanitizeKubernetesName(`config-${appName}`);
```

## Error Handling

Handle naming edge cases gracefully:

```typescript
function safeResourceNaming(resource: unknown): string {
  try {
    const name = getResourceName(resource);
    
    if (!isValidKubernetesName(name)) {
      const sanitized = sanitizeKubernetesName(name);
      console.warn(`Resource name sanitized: ${name} → ${sanitized}`);
      return sanitized;
    }
    
    return name;
  } catch (error) {
    console.error('Failed to generate resource name:', error);
    return 'unnamed-resource';
  }
}
```

## Next Steps

- **[Kubernetes Resources](Kubernetes-Resources)** - Apply naming to resource creation
- **[Chart Configuration](Chart-Configuration)** - Configure naming strategies
- **[Security Utils](Security-Utils)** - Related security utilities
- **[Best Practices](Best-Practices)** - Naming best practices
