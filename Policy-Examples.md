# Policy Engine Examples

This page contains example policy plugins and usage patterns for the Timonel Policy Engine.

## Example Plugins

### 1. Security Plugin

A comprehensive security validation plugin that checks for:
- Security context configuration
- Container security settings
- RBAC permissions
- Network policies
- Image security practices
- Service account configurations

**Key Features:**
- Configurable security levels (strict mode)
- Namespace restrictions
- Pod Security Standards compliance
- Container privilege validation

### 2. Best Practices Plugin

Validates general Kubernetes best practices for:
- Resource limits and requests
- Naming conventions
- Required labels and annotations
- Image policies
- Health probes
- Configuration management

**Key Features:**
- Configurable resource limits enforcement
- Custom naming pattern validation
- Image registry restrictions
- Probe requirement validation

### 3. AWS Plugin

AWS-specific validations for EKS and AWS services:
- AWS Load Balancer Controller configuration
- EBS storage class validation
- IAM Roles for Service Accounts (IRSA)
- Cost optimization recommendations
- AWS resource tagging

**Key Features:**
- ALB/NLB configuration validation
- Spot instance recommendations
- Storage encryption enforcement
- WAF integration checks

## Usage Examples

### Basic Usage

```typescript
import { PolicyEngine } from 'timonel/policy';
import { SecurityPlugin, BestPracticesPlugin, AwsPlugin } from './examples';

// Create policy engine
const policyEngine = new PolicyEngine({
  timeout: 10000,
  parallel: true,
  gracefulDegradation: true
});

// Register plugins with configuration
await policyEngine.use(new SecurityPlugin());
await policyEngine.use(new BestPracticesPlugin());
await policyEngine.use(new AwsPlugin());

// Validate manifests
const manifests = [
  {
    apiVersion: 'v1',
    kind: 'Pod',
    metadata: { name: 'test-pod', labels: { app: 'test' } },
    spec: {
      containers: [{
        name: 'app',
        image: 'nginx:1.21',
        resources: {
          requests: { cpu: '100m', memory: '128Mi' },
          limits: { cpu: '200m', memory: '256Mi' }
        }
      }]
    }
  }
];

const result = await policyEngine.validate(manifests);
console.log(`Validation result: ${result.valid ? 'PASS' : 'FAIL'}`);
console.log(`Violations: ${result.violations.length}`);
```

### Advanced Configuration

```typescript
import { PolicyEngine } from 'timonel/policy';
import { SecurityPlugin, BestPracticesPlugin, AwsPlugin } from './examples';

const policyEngine = new PolicyEngine({
  timeout: 15000,
  parallel: true,
  failFast: false,
  gracefulDegradation: true,
  environment: 'production',
  
  // Plugin-specific configuration
  pluginConfig: {
    'security-plugin': {
      strictMode: true,
      allowedNamespaces: ['default', 'kube-system', 'monitoring'],
      securityContext: {
        required: true,
        runAsNonRoot: true,
        allowPrivilegeEscalation: false
      },
      podSecurityStandards: {
        level: 'restricted',
        enforce: true
      }
    },
    
    'best-practices-plugin': {
      enforceResourceLimits: true,
      requireLabels: ['app', 'version', 'environment'],
      maxReplicas: 50,
      imagePolicy: {
        allowLatestTag: false,
        requiredRegistries: ['registry.company.com', 'gcr.io/company-project'],
        requireDigest: true
      },
      probes: {
        livenessRequired: true,
        readinessRequired: true,
        startupProbeRecommended: true
      }
    },
    
    'aws-plugin': {
      region: 'us-west-2',
      validateIamRoles: true,
      enforceTagging: true,
      costOptimization: {
        enabled: true,
        maxInstanceSize: 'xlarge',
        spotInstancesRecommended: true
      },
      loadBalancer: {
        enforceALB: true,
        requireSSL: true,
        enforceWAF: true
      },
      storage: {
        enforceEncryption: true,
        allowedStorageClasses: ['gp3', 'io2'],
        enforceBackup: true
      },
      requiredTags: ['Environment', 'Owner', 'Project', 'CostCenter']
    }
  }
});

// Register plugins
await policyEngine.use(new SecurityPlugin());
await policyEngine.use(new BestPracticesPlugin());
await policyEngine.use(new AwsPlugin());
```

### Integration with Rutter

```typescript
import { Rutter } from 'timonel';
import { PolicyEngine } from 'timonel/policy';
import { SecurityPlugin, BestPracticesPlugin } from './examples';

// Create policy engine
const policyEngine = new PolicyEngine({
  parallel: true,
  pluginConfig: {
    'security-plugin': {
      strictMode: process.env.NODE_ENV === 'production',
      allowedNamespaces: ['default', 'app-namespace']
    },
    'best-practices-plugin': {
      enforceResourceLimits: true,
      requireLabels: ['app', 'version']
    }
  }
});

// Register plugins
await policyEngine.use(new SecurityPlugin());
await policyEngine.use(new BestPracticesPlugin());

// Create Rutter with policy engine
const rutter = new Rutter({
  name: 'my-app',
  version: '1.0.0',
  policyEngine, // Policy validation will run automatically
  // ... other rutter options
});

try {
  // Generate chart with policy validation
  const chart = await rutter.synth();
  console.log('Chart generated successfully with policy validation');
} catch (error) {
  if (error.name === 'PolicyEngineError') {
    console.error('Policy validation failed:', error.message);
    // Handle policy violations
  } else {
    console.error('Chart generation failed:', error.message);
  }
}
```

### Custom Result Formatting

```typescript
import { PolicyEngine, type PolicyResult, type ResultFormatter } from 'timonel/policy';

class CustomResultFormatter implements ResultFormatter {
  format(result: PolicyResult): string {
    if (result.valid) {
      return '✅ All policies passed!';
    }

    const lines = ['❌ Policy validation failed:'];
    
    // Group violations by severity
    const errors = result.violations.filter(v => v.severity === 'error');
    const warnings = result.violations.filter(v => v.severity === 'warning');
    
    if (errors.length > 0) {
      lines.push(`\n🚨 Errors (${errors.length}):`);
      errors.forEach(violation => {
        lines.push(`  • ${violation.resourcePath}: ${violation.message}`);
        if (violation.suggestion) {
          lines.push(`    💡 ${violation.suggestion}`);
        }
      });
    }
    
    if (warnings.length > 0) {
      lines.push(`\n⚠️  Warnings (${warnings.length}):`);
      warnings.forEach(violation => {
        lines.push(`  • ${violation.resourcePath}: ${violation.message}`);
      });
    }
    
    return lines.join('\n');
  }
}

const policyEngine = new PolicyEngine({
  formatter: new CustomResultFormatter()
});
```

### Error Handling and Monitoring

```typescript
import { PolicyEngine } from 'timonel/policy';
import { SecurityPlugin } from './examples';

const policyEngine = new PolicyEngine({
  gracefulDegradation: true,
  retryConfig: {
    maxAttempts: 3,
    baseDelay: 1000,
    retryOnTimeout: true,
    retryOnPluginError: false
  }
});

await policyEngine.use(new SecurityPlugin());

try {
  const result = await policyEngine.validate(manifests);
  
  // Log performance metrics
  console.log('Validation completed:', {
    valid: result.valid,
    executionTime: result.metadata.executionTime,
    pluginCount: result.metadata.pluginCount,
    violationCount: result.violations.length
  });
  
  // Check cache statistics
  const cacheStats = policyEngine.getCacheStats();
  console.log('Cache performance:', {
    hitRate: cacheStats.hitRate,
    totalHits: cacheStats.hits,
    totalMisses: cacheStats.misses
  });
  
} catch (error) {
  console.error('Policy validation error:', error.message);
  
  // Handle specific error types
  if (error.name === 'ValidationTimeoutError') {
    console.log('Consider increasing timeout or optimizing plugins');
  } else if (error.name === 'PluginError') {
    console.log('Plugin execution failed, check plugin configuration');
  }
}
```

## Testing Examples

### Unit Testing Plugins

```typescript
import { describe, it, expect } from 'vitest';
import { SecurityPlugin } from './security-plugin';
import type { ValidationContext } from 'timonel/policy';

describe('SecurityPlugin', () => {
  const plugin = new SecurityPlugin();
  const mockContext: ValidationContext = {
    chart: { name: 'test-chart', version: '1.0.0' },
    logger: console,
    environment: 'test',
    config: {
      strictMode: true,
      allowedNamespaces: ['default']
    }
  };

  it('should detect missing security context', async () => {
    const manifests = [{
      apiVersion: 'v1',
      kind: 'Pod',
      metadata: { name: 'insecure-pod' },
      spec: { containers: [{ name: 'app', image: 'nginx' }] }
    }];

    const violations = await plugin.validate(manifests, mockContext);
    
    expect(violations.length).toBeGreaterThan(0);
    expect(violations.some(v => v.message.includes('security context'))).toBe(true);
  });
});
```

### Integration Testing

```typescript
import { describe, it, expect } from 'vitest';
import { PolicyEngine } from 'timonel/policy';
import { SecurityPlugin, BestPracticesPlugin } from './examples';

describe('Policy Engine Integration', () => {
  it('should validate with multiple plugins', async () => {
    const engine = new PolicyEngine({ parallel: true });
    await engine.use(new SecurityPlugin());
    await engine.use(new BestPracticesPlugin());

    const manifests = [{
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'test-app' },
      spec: {
        replicas: 3,
        selector: { matchLabels: { app: 'test' } },
        template: {
          metadata: { labels: { app: 'test' } },
          spec: {
            containers: [{
              name: 'app',
              image: 'nginx:1.21',
              resources: {
                requests: { cpu: '100m', memory: '128Mi' },
                limits: { cpu: '200m', memory: '256Mi' }
              }
            }]
          }
        }
      }
    }];

    const result = await engine.validate(manifests);
    expect(result).toBeDefined();
    expect(result.metadata.pluginCount).toBe(2);
  });
});
```

## Best Practices for Plugin Development

1. **Configuration Schema**: Always define a JSON schema for plugin configuration
2. **Error Handling**: Handle errors gracefully and provide meaningful messages
3. **Performance**: Use efficient manifest processing and avoid blocking operations
4. **Logging**: Use structured logging for better debugging
5. **Testing**: Write comprehensive unit and integration tests
6. **Documentation**: Provide clear documentation and examples

## Contributing

When creating new example plugins:

1. Follow the established patterns and interfaces
2. Include comprehensive configuration options
3. Provide meaningful violation messages and suggestions
4. Add unit tests for all validation logic
5. Document configuration options and usage patterns
6. Consider performance implications for large manifest sets

For more information, see the [Plugin Development Guide](Plugin-Development).