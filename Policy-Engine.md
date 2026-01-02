# Timonel Policy Engine

The Timonel Policy Engine is a lightweight, extensible validation system for Kubernetes manifests. It enables validation of generated charts through external plugins following industry best practices for plugin architecture and extensibility.

## Table of Contents

- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [Plugin Development](#plugin-development)
- [Configuration](#configuration)
- [Examples](#examples)
- [Advanced Usage](#advanced-usage)

## Quick Start

### Basic Usage

```typescript
import { PolicyEngine } from 'timonel/policy';
import { MySecurityPlugin } from './plugins/security';

// Create a policy engine instance
const policyEngine = new PolicyEngine({
  timeout: 5000,
  parallel: true,
  failFast: false
});

// Register plugins
await policyEngine.use(new MySecurityPlugin());

// Validate manifests
const manifests = [
  { apiVersion: 'v1', kind: 'Pod', metadata: { name: 'test' } }
];

const result = await policyEngine.validate(manifests);

if (!result.valid) {
  console.error('Validation failed:', result.violations);
} else {
  console.log('Validation passed!');
}
```

### Integration with Rutter

```typescript
import { Rutter } from 'timonel';
import { PolicyEngine } from 'timonel/policy';
import { SecurityPlugin, BestPracticesPlugin } from './plugins';

const policyEngine = new PolicyEngine({ parallel: true });
await policyEngine.use(new SecurityPlugin());
await policyEngine.use(new BestPracticesPlugin());

const rutter = new Rutter({
  // ... other rutter options
  policyEngine // Optional - enables policy validation
});

// Policy validation will run automatically during chart generation
const chart = await rutter.synth();
```

## API Reference

### PolicyEngine

The main class for orchestrating policy validation.

#### Constructor

```typescript
new PolicyEngine(options?: PolicyEngineOptions)
```

**Parameters:**
- `options` (optional): Configuration options for the policy engine

#### Methods

##### `use(plugin: PolicyPlugin): Promise<PolicyEngine>`

Registers a policy plugin for validation.

**Parameters:**
- `plugin`: The policy plugin to register

**Returns:** Promise resolving to the engine instance for method chaining

**Example:**
```typescript
await policyEngine.use(new MyPlugin());
```

##### `validate(manifests: unknown[]): Promise<PolicyResult>`

Validates Kubernetes manifests against registered policies.

**Parameters:**
- `manifests`: Array of Kubernetes manifest objects

**Returns:** Promise resolving to validation results

**Example:**
```typescript
const result = await policyEngine.validate(manifests);
console.log(`Valid: ${result.valid}, Violations: ${result.violations.length}`);
```

##### `configure(options: PolicyEngineOptions): PolicyEngine`

Configures engine-wide settings.

**Parameters:**
- `options`: Configuration options to merge with existing settings

**Returns:** The engine instance for method chaining

**Example:**
```typescript
policyEngine.configure({
  timeout: 10000,
  parallel: true
});
```

##### `formatResult(result: PolicyResult): string`

Formats validation results using the configured formatter.

**Parameters:**
- `result`: Validation result to format

**Returns:** Formatted string representation

##### `getCacheStats(): CacheStats`

Gets cache statistics for monitoring.

**Returns:** Cache statistics object

##### `invalidateCache(criteria: object): number`

Invalidates cache entries based on criteria.

**Parameters:**
- `criteria`: Invalidation criteria object

**Returns:** Number of invalidated entries

### PolicyEngineOptions

Configuration options for the PolicyEngine.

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

### PolicyResult

Complete validation result returned by the policy engine.

```typescript
interface PolicyResult {
  /** Overall validation success status */
  readonly valid: boolean;
  
  /** Array of policy violations found */
  readonly violations: PolicyViolation[];
  
  /** Non-blocking warnings */
  readonly warnings: PolicyWarning[];
  
  /** Execution metadata */
  readonly metadata: ValidationMetadata;
  
  /** Summary statistics for quick overview */
  readonly summary?: ResultSummary;
}
```

### PolicyViolation

Represents a policy violation found during validation.

```typescript
interface PolicyViolation {
  /** Plugin that detected the violation */
  readonly plugin: string;
  
  /** Severity level of the violation */
  readonly severity: 'error' | 'warning' | 'info';
  
  /** Human-readable violation message */
  readonly message: string;
  
  /** Path to the violating resource */
  readonly resourcePath?: string;
  
  /** Specific field that caused the violation */
  readonly field?: string;
  
  /** Suggested remediation steps */
  readonly suggestion?: string;
  
  /** Additional context data */
  readonly context?: Record<string, unknown>;
}
```

## Plugin Development

See the [Plugin Development Guide](Plugin-Development) for detailed information on creating custom policy plugins.

## Configuration

See the [Configuration Reference](Policy-Configuration) for detailed information on configuring the policy engine and plugins.

## Examples

See the [Policy Examples](Policy-Examples) for complete working examples of policy plugins and usage patterns.

## Advanced Usage

### Performance Optimization

The policy engine includes several performance optimization features:

- **Caching**: Validation results are cached to avoid redundant processing
- **Parallel Execution**: Plugins can run in parallel for better performance
- **Timeout Management**: Configurable timeouts prevent hanging validations

### Error Handling

The policy engine provides robust error handling:

- **Error Isolation**: Plugin failures don't affect other plugins
- **Graceful Degradation**: Continue validation even when plugins fail
- **Retry Logic**: Automatic retry for transient failures

### Monitoring and Observability

- **Structured Logging**: All operations are logged with structured data
- **Performance Metrics**: Execution time and resource usage tracking
- **Cache Statistics**: Monitor cache hit rates and performance

For more detailed information, see the individual documentation files in this wiki.