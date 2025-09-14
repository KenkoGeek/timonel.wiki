# Base Resource Provider (`baseResourceProvider.ts`)

The `baseResourceProvider.ts` file defines the foundational building blocks for creating Kubernetes resource providers in `timonel`. It establishes a consistent pattern for all resource providers, ensuring that they share common functionality and adhere to Kubernetes best practices.

## Interface `IResourceProvider`

This interface defines the basic contract for all resource providers.

- `readonly chart: Chart;`
    A reference to the `cdk8s` chart instance where resources will be synthesized.

## Abstract Class `BaseResourceProvider`

This abstract class implements the `IResourceProvider` interface and provides common functionality and validation patterns that are shared across all resource providers.

### Constructor

- `constructor(public readonly chart: Chart)`
    Initializes the provider with a reference to the `cdk8s` chart.

### Protected Methods

These methods are intended for use by subclasses to implement resource creation logic.

- `protected validateKubernetesName(name: string, resourceType: string): void`
    Validates that a given `name` follows Kubernetes naming conventions (RFC 1123 subdomain). It checks for non-empty strings, valid characters (lowercase alphanumeric and hyphens), and length limits (max 63 characters).
  - Throws an `Error` if the name is invalid.

- `protected validateLabels(labels: Record<string, string> | undefined, resourceType: string): void`
    Validates that a set of `labels` adheres to Kubernetes label conventions. It checks key and value length limits and character validity.
  - It skips validation for values that appear to be Helm template placeholders (i.e., contain `{{` and `}}`).

- `protected createApiObject(...)`
    A factory method for creating a `cdk8s.ApiObject` with standardized metadata. It automatically validates the resource name and labels before creating the object.
  - It accepts parameters for `name`, `apiVersion`, `kind`, `spec`, `labels`, and `annotations`.

- `protected createRootLevelApiObject(...)`
    A specialized factory method for creating `cdk8s.ApiObject` instances for resources that do not have a `spec` field (e.g., `StorageClass`). The fields are placed at the root level of the resource definition.
  - It accepts parameters for `name`, `apiVersion`, `kind`, `fields`, `labels`, and `annotations`.
