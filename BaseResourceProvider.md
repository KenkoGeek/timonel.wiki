# Base Resource Provider (`baseResourceProvider.ts`)

`baseResourceProvider.ts` defines the abstract `BaseResourceProvider` class, which serves as a standardized foundation for creating and managing Kubernetes resources within a `cdk8s` chart. It enforces common validation patterns and simplifies the creation of `ApiObject` instances.

## Key Features

- **Standardized Interface**: Provides the `IResourceProvider` interface to ensure all providers have a consistent structure.
- **Validation**: Includes built-in methods to validate Kubernetes resource names and labels against standard conventions.
- **Simplified Resource Creation**: Offers factory methods (`createApiObject` and `createRootLevelApiObject`) to streamline the instantiation of `ApiObject`.
- **Extensible**: Designed to be extended by concrete resource provider classes (e.g., for `StorageClass`, `Ingress`, etc.).

## `IResourceProvider` Interface

This interface ensures that every resource provider holds a reference to the `cdk8s` chart it belongs to.

```typescript
interface IResourceProvider {
  readonly chart: Chart;
}
```

## `BaseResourceProvider` Abstract Class

This is the core abstract class that other resource providers should extend. It implements `IResourceProvider` and provides common functionality.

### Constructor

```typescript
constructor(public readonly chart: Chart)
```

The constructor takes a `cdk8s` `Chart` instance, making it available to all methods within the provider.

### Validation Methods

#### `validateKubernetesName(name: string, resourceType: string)`

Validates that a given `name` conforms to Kubernetes naming conventions (RFC 1123 subdomain). It checks for:

- Non-empty string.
- Maximum length of 63 characters.
- Allowed characters: lowercase alphanumeric and hyphens.

It throws an error if the name is invalid.

#### `validateLabels(labels: Record<string, string> | undefined, resourceType: string)`

Validates that a set of `labels` adheres to Kubernetes standards:

- Label keys must be 253 characters or less.
- Label values must be 63 characters or less.
- Label values must consist of alphanumeric characters, hyphens, underscores, and dots.

It intelligently skips validation for values that appear to be Helm templates (containing `{{` and `}}`).

### Resource Creation Methods

#### `createApiObject(...)`

This method creates a standard Kubernetes `ApiObject` where the resource configuration is nested under a `spec` field.

```typescript
protected createApiObject(
  name: string,
  apiVersion: string,
  kind: string,
  spec: Record<string, unknown>,
  labels?: Record<string, string>,
  annotations?: Record<string, string>
): ApiObject
```

It automatically validates the name and labels before creating the `ApiObject` and assembling the metadata.

#### `createRootLevelApiObject(...)`

This method is used for Kubernetes resources that do not wrap their configuration under a `spec` field (e.g., `StorageClass`). The fields are placed at the root of the object.

```typescript
protected createRootLevelApiObject(
  name: string,
  apiVersion: string,
  kind: string,
  fields: Record<string, unknown>,
  labels?: Record<string, string>,
  annotations?: Record<string, string>
): ApiObject
```

## Example Usage

A concrete provider would extend `BaseResourceProvider` like this:

```typescript
import { BaseResourceProvider } from './baseResourceProvider';
import type { Chart } from 'cdk8s';

class MyResourceProvider extends BaseResourceProvider {
  constructor(chart: Chart) {
    super(chart);
  }

  public addResource(name: string, spec: any) {
    this.createApiObject(name, 'v1', 'MyResource', spec);
  }
}
```
