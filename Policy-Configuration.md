# Configuration Reference

This document provides comprehensive information about configuring the Timonel Policy Engine and its plugins.

## Table of Contents

- [Engine Configuration](#engine-configuration)
- [Plugin Configuration](#plugin-configuration)
- [Environment-Specific Configuration](#environment-specific-configuration)
- [Configuration Loading](#configuration-loading)
- [Configuration Validation](#configuration-validation)
- [Examples](#examples)

## Engine Configuration

### PolicyEngineOptions

The main configuration interface for the policy engine:

```typescript
interface PolicyEngineOptions {
  /** Maximum time to wait for plugin execution (milliseconds) */
  timeout?: number;
  
  /** Whether to run plugins in parallel */
  parallel?: boolean;
  
  /** Fail fast on first error or collect all violations */
  failFast?: boolean;
  
  /** Custom result formatter */
  formatter?: ResultFormatter;
  
  /** Plugin-specific configuration */
  pluginConfig?: Record<string, unknown>;
  
  /** Retry configuration for plugin execution */
  retryConfig?: RetryConfig;
  
  /** Whether to enable graceful degradation on plugin failures */
  gracefulDegradation?: boolean;
  
  /** Configuration loader options */
  configurationLoader?: ConfigurationLoaderOptions;
  
  /** Target environment for configuration loading */
  environment?: string;
  
  /** Cache configuration options */
  cacheOptions?: CacheOptions;
  
  /** Parallel execution configuration options */
  parallelOptions?: ParallelExecutionOptions;
}
```

### Basic Configuration

```typescript
import { PolicyEngine } from 'timonel/policy';

const policyEngine = new PolicyEngine({
  // Execution timeout for each plugin (default: 5000ms)
  timeout: 10000,
  
  // Run plugins in parallel for better performance (default: false)
  parallel: true,
  
  // Stop on first error or collect all violations (default: false)
  failFast: false,
  
  // Enable graceful degradation when plugins fail (default: true)
  gracefulDegradation: true,
  
  // Target environment for configuration (default: 'development')
  environment: 'production'
});
```

### Retry Configuration

Configure retry behavior for plugin execution:

```typescript
const policyEngine = new PolicyEngine({
  retryConfig: {
    // Maximum number of retry attempts (default: 3)
    maxAttempts: 5,
    
    // Base delay between retries in milliseconds (default: 1000)
    baseDelay: 2000,
    
    // Exponential backoff multiplier (default: 2)
    backoffMultiplier: 1.5,
    
    // Maximum delay between retries (default: 10000)
    maxDelay: 30000,
    
    // Retry on timeout errors (default: true)
    retryOnTimeout: true,
    
    // Retry on plugin errors (default: false)
    retryOnPluginError: true
  }
});
```

### Cache Configuration

Configure validation result caching:

```typescript
const policyEngine = new PolicyEngine({
  cacheOptions: {
    // Maximum number of cached results (default: 1000)
    maxSize: 5000,
    
    // Time-to-live for cache entries in milliseconds (default: 300000 = 5 minutes)
    ttl: 600000, // 10 minutes
    
    // Enable cache statistics collection (default: true)
    enableStats: true,
    
    // Cache cleanup interval in milliseconds (default: 60000 = 1 minute)
    cleanupInterval: 120000 // 2 minutes
  }
});
```

### Parallel Execution Configuration

Configure parallel plugin execution:

```typescript
const policyEngine = new PolicyEngine({
  parallel: true,
  parallelOptions: {
    // Maximum number of concurrent plugins (default: calculated based on CPU cores)
    maxConcurrency: 8,
    
    // Timeout for individual plugin execution (inherits from main timeout)
    pluginTimeout: 15000,
    
    // Fail fast in parallel mode (default: false)
    failFast: false,
    
    // Resource monitoring options
    enableResourceMonitoring: true,
    
    // Memory threshold for resource monitoring (MB)
    memoryThresholdMB: 512
  }
});
```

## Plugin Configuration

### Basic Plugin Configuration

Configure individual plugins through the `pluginConfig` option:

```typescript
const policyEngine = new PolicyEngine({
  pluginConfig: {
    'security-plugin': {
      strictMode: true,
      allowedNamespaces: ['default', 'kube-system'],
      securityContext: {
        required: true,
        runAsNonRoot: true
      }
    },
    'best-practices-plugin': {
      enforceResourceLimits: true,
      requireLabels: ['app', 'version'],
      maxReplicas: 10
    }
  }
});
```

### Plugin-Specific Configuration Files

Create separate configuration files for complex plugin configurations:

```typescript
// config/security-plugin.json
{
  "strictMode": true,
  "allowedNamespaces": ["default", "kube-system", "monitoring"],
  "securityContext": {
    "required": true,
    "runAsNonRoot": true,
    "allowPrivilegeEscalation": false
  },
  "networkPolicies": {
    "required": true,
    "defaultDeny": true
  },
  "podSecurityStandards": {
    "level": "restricted",
    "enforce": true
  }
}
```

```typescript
// config/best-practices.yaml
enforceResourceLimits: true
requireLabels:
  - app
  - version
  - environment
maxReplicas: 10
imagePolicy:
  allowLatestTag: false
  requiredRegistries:
    - "registry.company.com"
    - "gcr.io/company-project"
probes:
  livenessRequired: true
  readinessRequired: true
```

## Environment-Specific Configuration

### Configuration Loader Options

Configure how the policy engine loads configurations:

```typescript
const policyEngine = new PolicyEngine({
  configurationLoader: {
    // Default environment if not specified
    defaultEnvironment: 'development',
    
    // Validate configurations against plugin schemas
    validateSchemas: true,
    
    // Allow unknown properties in configurations
    allowUnknownProperties: false,
    
    // Configuration file paths to load
    configurationFiles: [
      'config/policy-engine.json',
      'config/plugins/*.json',
      'config/environments/${environment}.json'
    ],
    
    // Environment variable prefix for configuration
    environmentPrefix: 'TIMONEL_POLICY'
  },
  
  // Target environment
  environment: process.env.NODE_ENV || 'development'
});
```

### Environment-Specific Files

Organize configuration by environment:

```
config/
├── policy-engine.json          # Base configuration
├── environments/
│   ├── development.json        # Development overrides
│   ├── staging.json           # Staging overrides
│   └── production.json        # Production overrides
└── plugins/
    ├── security-plugin.json   # Plugin-specific config
    └── best-practices.json    # Plugin-specific config
```

### Environment Variables

Override configuration using environment variables:

```bash
# Engine configuration
export TIMONEL_POLICY_TIMEOUT=15000
export TIMONEL_POLICY_PARALLEL=true
export TIMONEL_POLICY_FAIL_FAST=false

# Plugin configuration
export TIMONEL_POLICY_SECURITY_PLUGIN_STRICT_MODE=true
export TIMONEL_POLICY_SECURITY_PLUGIN_ALLOWED_NAMESPACES="default,kube-system"

# Cache configuration
export TIMONEL_POLICY_CACHE_MAX_SIZE=10000
export TIMONEL_POLICY_CACHE_TTL=900000
```

## Configuration Loading

### Loading Order

Configuration is loaded and merged in the following order (later values override earlier ones):

1. Default plugin configuration (from plugin metadata)
2. Base configuration files
3. Environment-specific configuration files
4. Environment variables
5. Programmatic configuration (passed to constructor)

### Configuration Merging

```typescript
// Base configuration (config/policy-engine.json)
{
  "timeout": 5000,
  "parallel": false,
  "pluginConfig": {
    "security-plugin": {
      "strictMode": false,
      "allowedNamespaces": ["default"]
    }
  }
}

// Environment configuration (config/environments/production.json)
{
  "timeout": 10000,
  "parallel": true,
  "pluginConfig": {
    "security-plugin": {
      "strictMode": true,
      "allowedNamespaces": ["default", "kube-system", "monitoring"]
    }
  }
}

// Final merged configuration in production
{
  "timeout": 10000,        // From production.json
  "parallel": true,        // From production.json
  "pluginConfig": {
    "security-plugin": {
      "strictMode": true,  // From production.json
      "allowedNamespaces": ["default", "kube-system", "monitoring"] // From production.json
    }
  }
}
```

## Configuration Validation

### Schema Validation

Plugins can define configuration schemas for validation:

```typescript
export class SecurityPlugin implements PolicyPlugin {
  readonly configSchema = {
    type: 'object',
    properties: {
      strictMode: {
        type: 'boolean',
        description: 'Enable strict security validation',
        default: false
      },
      allowedNamespaces: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of allowed namespaces',
        default: ['default']
      },
      securityContext: {
        type: 'object',
        properties: {
          required: { type: 'boolean', default: true },
          runAsNonRoot: { type: 'boolean', default: true },
          allowPrivilegeEscalation: { type: 'boolean', default: false }
        },
        additionalProperties: false
      }
    },
    required: ['strictMode'],
    additionalProperties: false
  };
  
  // ... plugin implementation
}
```

### Validation Errors

Configuration validation errors are logged and can be handled:

```typescript
const policyEngine = new PolicyEngine({
  configurationLoader: {
    validateSchemas: true,
    // Validation errors will be logged as warnings
    // Invalid configurations will use default values
  }
});

// Register plugin - validation happens here
try {
  await policyEngine.use(new SecurityPlugin());
} catch (error) {
  console.error('Plugin registration failed:', error.message);
  // Handle configuration validation errors
}
```

## Examples

### Complete Configuration Example

```typescript
import { PolicyEngine, DefaultResultFormatter } from 'timonel/policy';
import { SecurityPlugin, BestPracticesPlugin, AwsPlugin } from './plugins';

const policyEngine = new PolicyEngine({
  // Basic execution settings
  timeout: 15000,
  parallel: true,
  failFast: false,
  gracefulDegradation: true,
  environment: process.env.NODE_ENV || 'development',
  
  // Retry configuration
  retryConfig: {
    maxAttempts: 3,
    baseDelay: 1000,
    backoffMultiplier: 2,
    maxDelay: 10000,
    retryOnTimeout: true,
    retryOnPluginError: false
  },
  
  // Cache configuration
  cacheOptions: {
    maxSize: 5000,
    ttl: 600000, // 10 minutes
    enableStats: true,
    cleanupInterval: 120000 // 2 minutes
  },
  
  // Parallel execution configuration
  parallelOptions: {
    maxConcurrency: 6,
    pluginTimeout: 12000,
    failFast: false,
    enableResourceMonitoring: true,
    memoryThresholdMB: 512
  },
  
  // Configuration loader settings
  configurationLoader: {
    defaultEnvironment: 'development',
    validateSchemas: true,
    allowUnknownProperties: false,
    configurationFiles: [
      'config/policy-engine.json',
      'config/plugins/*.json',
      `config/environments/${process.env.NODE_ENV || 'development'}.json`
    ],
    environmentPrefix: 'TIMONEL_POLICY'
  },
  
  // Plugin-specific configuration
  pluginConfig: {
    'security-plugin': {
      strictMode: process.env.NODE_ENV === 'production',
      allowedNamespaces: ['default', 'kube-system', 'monitoring'],
      securityContext: {
        required: true,
        runAsNonRoot: true,
        allowPrivilegeEscalation: false
      }
    },
    'best-practices-plugin': {
      enforceResourceLimits: true,
      requireLabels: ['app', 'version', 'environment'],
      maxReplicas: process.env.NODE_ENV === 'production' ? 50 : 10,
      imagePolicy: {
        allowLatestTag: process.env.NODE_ENV !== 'production',
        requiredRegistries: ['registry.company.com']
      }
    },
    'aws-plugin': {
      region: process.env.AWS_REGION || 'us-east-1',
      validateIamRoles: true,
      enforceTagging: true,
      costOptimization: {
        enabled: true,
        maxInstanceSize: 'xlarge'
      }
    }
  },
  
  // Custom result formatter
  formatter: new DefaultResultFormatter()
});

// Register plugins
await policyEngine.use(new SecurityPlugin());
await policyEngine.use(new BestPracticesPlugin());
await policyEngine.use(new AwsPlugin());
```

### Configuration File Example

```json
{
  "timeout": 10000,
  "parallel": true,
  "failFast": false,
  "gracefulDegradation": true,
  "retryConfig": {
    "maxAttempts": 3,
    "baseDelay": 1000,
    "backoffMultiplier": 2,
    "maxDelay": 10000,
    "retryOnTimeout": true,
    "retryOnPluginError": false
  },
  "cacheOptions": {
    "maxSize": 5000,
    "ttl": 600000,
    "enableStats": true,
    "cleanupInterval": 120000
  },
  "parallelOptions": {
    "maxConcurrency": 6,
    "pluginTimeout": 12000,
    "enableResourceMonitoring": true,
    "memoryThresholdMB": 512
  },
  "pluginConfig": {
    "security-plugin": {
      "strictMode": false,
      "allowedNamespaces": ["default", "kube-system"],
      "securityContext": {
        "required": true,
        "runAsNonRoot": true
      }
    },
    "best-practices-plugin": {
      "enforceResourceLimits": true,
      "requireLabels": ["app", "version"],
      "maxReplicas": 10
    }
  }
}
```

This configuration reference provides comprehensive information for configuring the Timonel Policy Engine for various use cases and environments.