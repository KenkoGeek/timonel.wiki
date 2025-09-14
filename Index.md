# Main Entry Point (`index.ts`)

The `src/index.ts` file is the main entry point for the Timonel library. It aggregates and exports all the public-facing modules, types, and functions, making them accessible to consumers of the library.

When you import from `timonel`, you are importing from this file.

## Core Module Exports

These are the primary modules that provide the core functionality of Timonel:

- **`lib/helm.js`**: Exports Helm-specific template functions like `valuesRef`, `include`, `template`, etc. See [Helm Functions](./helm.md) for details.
- **`lib/helmChartWriter.js`**: Provides the `HelmChartWriter` class for synthesizing Helm charts. See [HelmChartWriter](./HelmChartWriter.md) for details.
- **`lib/rutter.js`**: Exports the `Rutter` class, the main orchestrator for defining Kubernetes resources. See [Rutter](./Rutter.md) for details.
- **`lib/security.js`**: Provides the `SecurityUtils` class for input validation and sanitization. See [Security](./Security.md) for details.
- **`lib/umbrella.js`**: Exports the `createUmbrella` function for managing umbrella charts. See [Umbrella Charts](./Umbrella-Charts.md) for details.

## Resource Type Exports

Timonel exports TypeScript types for various custom resources, primarily for AWS and Karpenter.

### AWS Resources

These types are used when defining AWS-specific resources with a `Rutter` instance.

- `AWSALBIngressSpec`
- `AWSEBSStorageClassSpec`
- `AWSEFSStorageClassSpec`
- `AWSIRSAServiceAccountSpec`

### Karpenter Resources

These types are for configuring Karpenter, the Kubernetes node auto-scaler.

- `KarpenterDisruption`
- `KarpenterDisruptionBudget`
- `KarpenterEC2NodeClassSpec`
- `KarpenterNodeClaimSpec`
- `KarpenterNodePoolSpec`

## Utility Exports

### Karpenter Utilities

- **`DEFAULT_TERMINATION_GRACE_PERIOD`**: A constant for the default grace period.
- **`isValidDisruptionBudget`**: A function to validate a disruption budget.
- **`isValidKubernetesDuration`**: A function to validate a Kubernetes duration string.
- **`KarpenterVersionUtils`**: A class with utilities for managing Karpenter versions.

### Helm Helpers

These are re-exported from `lib/utils/helmHelpers.js`:

- `AWS_HELPERS`
- `STANDARD_HELPERS`
- `formatHelpers`
- `generateHelpersTemplate`
- `getDefaultHelpers`
- `HelperDefinition` (type)

See [Helm Helpers](./Helm-Helpers.md) for more information.

## Examples

- [Basic Chart Example](./Basic-Chart-Example.md)
