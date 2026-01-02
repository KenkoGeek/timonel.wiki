# Plugin Development Guide

This guide covers how to create custom policy plugins for the Timonel Policy Engine.

## Table of Contents

- [Plugin Interface](#plugin-interface)
- [Basic Plugin Structure](#basic-plugin-structure)
- [Validation Logic](#validation-logic)
- [Configuration Schema](#configuration-schema)
- [Error Handling](#error-handling)
- [Testing Plugins](#testing-plugins)
- [Best Practices](#best-practices)
- [Publishing Plugins](#publishing-plugins)

## Plugin Interface

All policy plugins must implement the `PolicyPlugin` interface:

```typescript
interface PolicyPlugin {
  /** Unique plugin identifier */
  readonly name: string;
  
  /** Semantic version of the plugin */
  readonly version: string;
  
  /** Human-readable description */
  readonly description?: string;
  
  /**
   * Validates manifests and returns violations
   * @param manifests - Kubernetes manifests to validate
   * @param context - Validation context and configuration
   * @returns Promise resolving to validation results
   */
  validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]>;
  
  /** Optional plugin configuration schema */
  readonly configSchema?: JSONSchema;
  
  /** Plugin metadata for discovery and compatibility */
  readonly metadata?: PluginMetadata;
}
```

## Basic Plugin Structure

Here's a minimal plugin implementation:

```typescript
import type { PolicyPlugin, PolicyViolation, ValidationContext } from 'timonel/policy';

export class MySecurityPlugin implements PolicyPlugin {
  readonly name = 'my-security-plugin';
  readonly version = '1.0.0';
  readonly description = 'Validates security best practices';

  async validate(
    manifests: unknown[], 
    context: ValidationContext
  ): Promise<PolicyViolation[]> {
    const violations: PolicyViolation[] = [];
    
    for (const manifest of manifests) {
      // Type guard to ensure we have a Kubernetes manifest
      if (!this.isKubernetesManifest(manifest)) {
        continue;
      }
      
      // Perform validation logic
      const manifestViolations = await this.validateManifest(manifest, context);
      violations.push(...manifestViolations);
    }
    
    return violations;
  }
  
  private isKubernetesManifest(obj: unknown): obj is KubernetesManifest {
    return (
      typeof obj === 'object' &&
      obj !== null &&
      'apiVersion' in obj &&
      'kind' in obj &&
      'metadata' in obj
    );
  }
  
  private async validateManifest(
    manifest: KubernetesManifest, 
    context: ValidationContext
  ): Promise<PolicyViolation[]> {
    const violations: PolicyViolation[] = [];
    
    // Example: Check for missing security context
    if (manifest.kind === 'Pod' && !manifest.spec?.securityContext) {
      violations.push({
        plugin: this.name,
        severity: 'warning',
        message: 'Pod should define a security context',
        resourcePath: `${manifest.kind}/${manifest.metadata.name}`,
        field: 'spec.securityContext',
        suggestion: 'Add a securityContext to improve pod security',
        context: {
          namespace: manifest.metadata.namespace,
          labels: manifest.metadata.labels
        }
      });
    }
    
    return violations;
  }
}

interface KubernetesManifest {
  apiVersion: string;
  kind: string;
  metadata: {
    name: string;
    namespace?: string;
    labels?: Record<string, string>;
  };
  spec?: Record<string, unknown>;
}
```

## Validation Logic

### Manifest Processing

Process manifests systematically:

```typescript
async validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]> {
  const violations: PolicyViolation[] = [];
  
  for (const manifest of manifests) {
    if (!this.isKubernetesManifest(manifest)) {
      continue;
    }
    
    // Validate based on resource type
    switch (manifest.kind) {
      case 'Pod':
        violations.push(...await this.validatePod(manifest, context));
        break;
      case 'Deployment':
        violations.push(...await this.validateDeployment(manifest, context));
        break;
      case 'Service':
        violations.push(...await this.validateService(manifest, context));
        break;
      default:
        // Handle unknown or generic resources
        violations.push(...await this.validateGeneric(manifest, context));
    }
  }
  
  return violations;
}
```

### Creating Violations

Create informative violations:

```typescript
private createViolation(
  severity: 'error' | 'warning' | 'info',
  message: string,
  manifest: KubernetesManifest,
  field?: string,
  suggestion?: string
): PolicyViolation {
  return {
    plugin: this.name,
    severity,
    message,
    resourcePath: `${manifest.kind}/${manifest.metadata.name}`,
    field,
    suggestion,
    context: {
      namespace: manifest.metadata.namespace,
      apiVersion: manifest.apiVersion,
      timestamp: new Date().toISOString()
    }
  };
}
```

## Configuration Schema

Define configuration schema for your plugin:

```typescript
export class ConfigurablePlugin implements PolicyPlugin {
  readonly name = 'configurable-plugin';
  readonly version = '1.0.0';
  readonly description = 'A plugin with configuration options';
  
  readonly configSchema = {
    type: 'object',
    properties: {
      strictMode: {
        type: 'boolean',
        description: 'Enable strict validation mode',
        default: false
      },
      allowedNamespaces: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of allowed namespaces',
        default: []
      },
      resourceLimits: {
        type: 'object',
        properties: {
          cpu: { type: 'string' },
          memory: { type: 'string' }
        },
        description: 'Default resource limits'
      }
    },
    additionalProperties: false
  };
  
  async validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]> {
    const config = context.config as PluginConfig;
    const violations: PolicyViolation[] = [];
    
    for (const manifest of manifests) {
      if (!this.isKubernetesManifest(manifest)) continue;
      
      // Use configuration in validation logic
      if (config.strictMode) {
        violations.push(...await this.strictValidation(manifest, config));
      } else {
        violations.push(...await this.standardValidation(manifest, config));
      }
    }
    
    return violations;
  }
  
  private async strictValidation(
    manifest: KubernetesManifest, 
    config: PluginConfig
  ): Promise<PolicyViolation[]> {
    // Implement strict validation logic
    return [];
  }
  
  private async standardValidation(
    manifest: KubernetesManifest, 
    config: PluginConfig
  ): Promise<PolicyViolation[]> {
    // Implement standard validation logic
    return [];
  }
}

interface PluginConfig {
  strictMode: boolean;
  allowedNamespaces: string[];
  resourceLimits?: {
    cpu?: string;
    memory?: string;
  };
}
```

## Error Handling

Handle errors gracefully in your plugin:

```typescript
async validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]> {
  const violations: PolicyViolation[] = [];
  
  try {
    for (const manifest of manifests) {
      try {
        const manifestViolations = await this.validateManifest(manifest, context);
        violations.push(...manifestViolations);
      } catch (error) {
        // Handle individual manifest validation errors
        context.logger.warn('Failed to validate manifest', {
          plugin: this.name,
          manifest: this.getManifestIdentifier(manifest),
          error: error instanceof Error ? error.message : String(error)
        });
        
        // Optionally add error as violation
        violations.push({
          plugin: this.name,
          severity: 'error',
          message: `Validation error: ${error instanceof Error ? error.message : String(error)}`,
          resourcePath: this.getManifestIdentifier(manifest),
          suggestion: 'Check manifest format and plugin configuration'
        });
      }
    }
  } catch (error) {
    // Handle plugin-level errors
    context.logger.error('Plugin validation failed', {
      plugin: this.name,
      error: error instanceof Error ? error.message : String(error)
    });
    
    // Re-throw to let the policy engine handle it
    throw error;
  }
  
  return violations;
}

private getManifestIdentifier(manifest: unknown): string {
  if (this.isKubernetesManifest(manifest)) {
    return `${manifest.kind}/${manifest.metadata.name}`;
  }
  return 'unknown-manifest';
}
```

## Testing Plugins

### Unit Tests

```typescript
import { describe, it, expect } from 'vitest';
import { MySecurityPlugin } from './my-security-plugin';
import type { ValidationContext } from 'timonel/policy';

describe('MySecurityPlugin', () => {
  const plugin = new MySecurityPlugin();
  const mockContext: ValidationContext = {
    chart: { name: 'test-chart', version: '1.0.0' },
    logger: console, // Use console for testing
    environment: 'test'
  };

  it('should detect missing security context', async () => {
    const manifests = [
      {
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: { name: 'test-pod' },
        spec: {} // Missing securityContext
      }
    ];

    const violations = await plugin.validate(manifests, mockContext);
    
    expect(violations).toHaveLength(1);
    expect(violations[0].message).toContain('security context');
    expect(violations[0].severity).toBe('warning');
  });

  it('should pass when security context is present', async () => {
    const manifests = [
      {
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: { name: 'test-pod' },
        spec: {
          securityContext: {
            runAsNonRoot: true
          }
        }
      }
    ];

    const violations = await plugin.validate(manifests, mockContext);
    expect(violations).toHaveLength(0);
  });
});
```

### Integration Tests

```typescript
import { describe, it, expect } from 'vitest';
import { PolicyEngine } from 'timonel/policy';
import { MySecurityPlugin } from './my-security-plugin';

describe('MySecurityPlugin Integration', () => {
  it('should integrate with policy engine', async () => {
    const engine = new PolicyEngine();
    await engine.use(new MySecurityPlugin());

    const manifests = [
      {
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: { name: 'insecure-pod' },
        spec: {}
      }
    ];

    const result = await engine.validate(manifests);
    
    expect(result.valid).toBe(false);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0].plugin).toBe('my-security-plugin');
  });
});
```

## Best Practices

### Performance

1. **Efficient Manifest Processing**: Process manifests in batches when possible
2. **Caching**: Cache expensive computations within the plugin
3. **Early Returns**: Return early when no violations are found
4. **Async Operations**: Use async/await for I/O operations

```typescript
async validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]> {
  // Early return if no manifests
  if (manifests.length === 0) {
    return [];
  }
  
  // Filter relevant manifests early
  const relevantManifests = manifests.filter(this.isRelevantManifest);
  if (relevantManifests.length === 0) {
    return [];
  }
  
  // Process in batches for better performance
  const violations: PolicyViolation[] = [];
  const batchSize = 10;
  
  for (let i = 0; i < relevantManifests.length; i += batchSize) {
    const batch = relevantManifests.slice(i, i + batchSize);
    const batchViolations = await Promise.all(
      batch.map(manifest => this.validateManifest(manifest, context))
    );
    violations.push(...batchViolations.flat());
  }
  
  return violations;
}
```

### Logging

Use structured logging for better debugging:

```typescript
async validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]> {
  context.logger.info('Starting validation', {
    plugin: this.name,
    manifestCount: manifests.length,
    environment: context.environment
  });
  
  const violations: PolicyViolation[] = [];
  
  // ... validation logic ...
  
  context.logger.info('Validation completed', {
    plugin: this.name,
    violationCount: violations.length,
    errorCount: violations.filter(v => v.severity === 'error').length,
    warningCount: violations.filter(v => v.severity === 'warning').length
  });
  
  return violations;
}
```

### Configuration Validation

Validate plugin configuration:

```typescript
async validate(manifests: unknown[], context: ValidationContext): Promise<PolicyViolation[]> {
  // Validate configuration
  const config = this.validateConfig(context.config);
  
  // ... use validated config ...
}

private validateConfig(config: unknown): PluginConfig {
  if (!config || typeof config !== 'object') {
    throw new Error(`${this.name}: Invalid configuration - expected object`);
  }
  
  // Validate against schema or use default values
  return {
    strictMode: (config as any).strictMode ?? false,
    allowedNamespaces: (config as any).allowedNamespaces ?? [],
    // ... other config properties
  };
}
```

## Publishing Plugins

### Package Structure

```
my-security-plugin/
├── src/
│   ├── index.ts
│   └── plugin.ts
├── tests/
│   └── plugin.test.ts
├── package.json
├── README.md
└── tsconfig.json
```

### Package.json

```json
{
  "name": "@myorg/timonel-security-plugin",
  "version": "1.0.0",
  "description": "Security validation plugin for Timonel Policy Engine",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "keywords": ["timonel", "policy", "security", "kubernetes"],
  "peerDependencies": {
    "timonel": "^3.0.0"
  },
  "devDependencies": {
    "timonel": "^3.0.0",
    "typescript": "^5.0.0",
    "vitest": "^1.0.0"
  }
}
```

### Export Structure

```typescript
// src/index.ts
export { MySecurityPlugin } from './plugin.js';
export type { PluginConfig } from './types.js';

// Default export for easy importing
export { MySecurityPlugin as default } from './plugin.js';
```

### Documentation

Include comprehensive documentation:

- Plugin purpose and features
- Configuration options
- Usage examples
- Validation rules and rationale
- Contributing guidelines

This completes the plugin development guide. Developers can use this to create robust, well-tested policy plugins for the Timonel Policy Engine.