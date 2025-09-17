# API Reference

## Overview

This document provides detailed API documentation for the Timonel project, covering all major modules
  and their components.

## Helm Module

### `Helm` Class

Core class for Helm chart operations.

#### `Helm` Methods

- **`generateChart(props: HelmChartProps): HelmChart`**
  Generates a Helm chart from the provided properties.
  - **Parameters**:
    - `props`: Configuration for the Helm chart.
  - **Returns**: A `HelmChart` instance.

---

## Security Module

### `SecurityUtils` Class

Utility class for input validation and sanitization.

#### `SecurityUtils` Methods

- **`validatePath(path: string): boolean`**
  Validates a filesystem path to prevent traversal attacks.
  - **Parameters**:
    - `path`: Path to validate.
  - **Returns**: `true` if valid, `false` otherwise.

- **`sanitizeLogMessage(message: string): string`**
  Sanitizes log messages to prevent injection.
  - **Parameters**:
    - `message`: Log message to sanitize.
  - **Returns**: Sanitized message.

## Types

### `ChartProps` Interface

Properties for chart generation.

#### `ChartProps`  Properties

- `name`: Chart name.
- `version`: Chart version.
- `description`: Chart description.

### `SubchartProps` Interface

Properties for subchart generation.

#### `SubchartProps` Properties

- `name`: Subchart name.
- `path`: Path to the subchart.

## Utils Module

### `HelmHelpers` Class

Utility functions for Helm template helpers.

#### `HelmHelpers` Methods

- **`formatHelpers(helpers: HelperDefinition[]): string`**
  Formats helper definitions into a template string.
  - **Parameters**:
    - `helpers`: Array of helper definitions.
  - **Returns**: Formatted template string.

## UmbrellaRutter Module

### `UmbrellaRutter` Class

Manages multiple Rutter instances as subcharts to create Helm umbrella charts with
dependencies.

#### `UmbrellaRutter` Properties

- `props`: Configuration properties for the umbrella chart.

#### `UmbrellaRutter` Methods

- **`constructor(props: UmbrellaRutterProps)`**
  Creates a new `UmbrellaRutter` instance.
  - **Parameters**:
    - `props`: Configuration properties for the umbrella chart.

- **`write(outDir: string): void`**
  Writes the umbrella chart with all subcharts to the specified output directory.
  - **Parameters**:
    - `outDir`: Output directory path for the umbrella chart.

### `SubchartSpec` Interface

Configuration for a subchart within an umbrella chart.

#### `SubchartSpec` Properties

- `name`: Name of the subchart.
- `rutter`: Rutter instance that generates the subchart.
- `version?`: Version of the subchart (optional).
- `condition?`: Helm condition for enabling/disabling the subchart.
- `tags?`: Tags for grouping subcharts.
- `repository?`: Repository URL for the subchart.

### `UmbrellaRutterProps` Interface

Configuration properties for `UmbrellaRutter`.

#### `UmbrellaRutterProps` Properties

- `meta`: Metadata for the umbrella chart.
- `subcharts`: Array of subchart specifications.
- `defaultValues?`: Default values for the umbrella chart.
- `envValues?`: Environment-specific values.

### `Rutter` Class

The `Rutter` class provides a comprehensive solution for generating Kubernetes manifests
and Helm charts, offering functionalities for managing AWS and Karpenter resources,
handling conditional manifests, and processing Helm templates.

#### `Rutter` Properties

- `chart`: The CDK8s chart instance.
- `props`: The properties used to initialize the Rutter instance.
- `meta`: Chart metadata.
- `defaultValues`: Default values for the Helm chart.
- `envValues`: Environment-specific values for the Helm chart.
- `assets`: Array of assets (CRDs, etc.).

#### `Rutter` Methods

- **`constructor(scope: Construct, id: string, props: RutterProps)`**
  Initializes a new instance of the `Rutter` class.
  - **Parameters**:
    - `scope`: The construct scope.
    - `id`: The construct ID.
    - `props`: Properties for the Rutter chart.

- **`addAWSEBSStorageClass(id: string, props: AWSEBSStorageClassSpec): StorageClass`**
  Adds an AWS EBS StorageClass to the chart.
  - **Parameters**:
    - `id`: The ID of the StorageClass.
    - `props`: Specifications for the EBS StorageClass.
  - **Returns**: The created `StorageClass` object.

- **`addAWSEFSStorageClass(id: string, props: AWSEFSStorageClassSpec): StorageClass`**
  Adds an AWS EFS StorageClass to the chart.
  - **Parameters**:
    - `id`: The ID of the StorageClass.
    - `props`: Specifications for the EFS StorageClass.
  - **Returns**: The created `StorageClass` object.

- **`addAWSIRSAServiceAccount(id: string, props: AWSIRSAServiceAccountSpec): ServiceAccount`**
  Adds an AWS IRSA ServiceAccount to the chart.
  - **Parameters**:
    - `id`: The ID of the ServiceAccount.
    - `props`: Specifications for the IRSA ServiceAccount.
  - **Returns**: The created `ServiceAccount` object.

- **`addAWSALBIngress(id: string, props: AWSALBIngressSpec): Ingress`**
  Adds an AWS ALB Ingress to the chart.
  - **Parameters**:
    - `id`: The ID of the Ingress.
    - `props`: Specifications for the ALB Ingress.
  - **Returns**: The created `Ingress` object.

- **`addKarpenterNodePool(id: string, props: KarpenterNodePoolSpec): ApiObject`**
  Adds a Karpenter NodePool to the chart.
  - **Parameters**:
    - `id`: The ID of the NodePool.
    - `props`: Specifications for the Karpenter NodePool.
  - **Returns**: The created `ApiObject` for the NodePool.

- **`addKarpenterNodeClaim(id: string, props: KarpenterNodeClaimSpec): ApiObject`**
  Adds a Karpenter NodeClaim to the chart.
  - **Parameters**:
    - `id`: The ID of the NodeClaim.
    - `props`: Specifications for the Karpenter NodeClaim.
  - **Returns**: The created `ApiObject` for the NodeClaim.

- **`addKarpenterEC2NodeClass(id: string, props: KarpenterEC2NodeClassSpec): ApiObject`**
  Adds a Karpenter EC2NodeClass to the chart.
  - **Parameters**:
    - `id`: The ID of the EC2NodeClass.
    - `props`: Specifications for the Karpenter EC2NodeClass.
  - **Returns**: The created `ApiObject` for the EC2NodeClass.

- **`addKarpenterNodePoolWithScheduling(id: string, props: KarpenterNodePoolWithSchedulingSpec): ApiObject`**
  Adds a Karpenter NodePool with scheduling options.
  - **Parameters**:
    - `id`: The ID of the NodePool.
    - `props`: Specifications for the Karpenter NodePool with scheduling.
  - **Returns**: The created `ApiObject` for the NodePool.

- **`addAWSECRServiceAccount(id: string, props: AWSECRServiceAccountSpec): ServiceAccount`**
  Adds an AWS ECR ServiceAccount to the chart.
  - **Parameters**:
    - `id`: The ID of the ServiceAccount.
    - `props`: Specifications for the ECR ServiceAccount.
  - **Returns**: The created `ServiceAccount` object.

- **`addManifest(id: string, manifest: Record<string, unknown>): ApiObject`**
  Adds a raw Kubernetes manifest to the chart.
  - **Parameters**:
    - `id`: The ID of the manifest.
    - `manifest`: The manifest object.
  - **Returns**: The created `ApiObject` for the manifest.

- **`addConditionalManifest(id: string, manifest: Record<string, unknown>, condition: string): ApiObject`**
  Adds a conditional Kubernetes manifest to the chart.
  - **Parameters**:
    - `id`: The ID of the manifest.
    - `manifest`: The manifest object.
    - `condition`: The Helm condition for the manifest.
  - **Returns**: The created `ApiObject` for the conditional manifest.

- **`getMeta(): ChartMetadata`**
  Gets chart metadata.
  - **Returns**: Chart metadata.

- **`getDefaultValues(): Record<string, unknown>`**
  Gets default values.
  - **Returns**: Default values object.

- **`getEnvValues(): Record<string, Record<string, unknown>>`**
  Gets environment-specific values.
  - **Returns**: Environment values object.

- **`getAssets(): Array<{ id: string; yaml: string; target: string }>`**
  Gets all assets (CRDs, etc.).
  - **Returns**: Array of assets.

- **`write(outDir: string): void`**
  Writes the Helm chart to the specified output directory.
  - **Parameters**:
    - `outDir`: Output directory path.

### `RutterProps` Interface

Properties for the `Rutter` class.

#### `RutterProps` Properties

- `chartProps?`: Optional `ChartProps` for the underlying CDK8s chart.
- `cloudProvider?`: Cloud provider for default helpers (e.g., 'aws').
- `defaultValues?`: Default values for the Helm chart.
- `envValues?`: Environment-specific values for the Helm chart.
- `helpersTpl?`: Custom Helm helpers content or definitions.
- `manifestPrefix?`: Custom prefix for manifest files.
- `meta`: Chart metadata.
- `namespace?`: Kubernetes namespace for the chart.
- `scope?`: The construct scope.
- `singleManifestFile?`: Combine all resources into a single manifest file.
