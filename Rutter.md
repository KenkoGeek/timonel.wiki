# Rutter (`rutter.ts`)

The `Rutter` class provides a modular and backward-compatible API for defining Kubernetes resources using CDK8s, with specialized providers for AWS and Karpenter resources. It simplifies the process of creating complex Kubernetes deployments by abstracting away much of the underlying CDK8s and cloud-specific configurations.

## Class `Rutter`

### Constructor

`constructor(props: RutterProps)`

Initializes a new `Rutter` instance. It sets up the CDK8s application and chart, and initializes resource providers for AWS and Karpenter.

- `props`: An object of type `RutterProps` containing metadata, default values, environment-specific values, and other chart properties.

### AWS Resources Methods

These methods delegate to the `AWSResources` provider to create AWS-specific Kubernetes resources.

- `addAWSEBSStorageClass(spec: AWSEBSStorageClassSpec)`: Creates an AWS EBS StorageClass.
- `addAWSEFSStorageClass(spec: AWSEFSStorageClassSpec)`: Creates an AWS EFS StorageClass.
- `addAWSIRSAServiceAccount(spec: AWSIRSAServiceAccountSpec)`: Creates an AWS IRSA ServiceAccount.
- `addAWSALBIngress(spec: AWSALBIngressSpec)`: Creates an AWS ALB Ingress.
- `addAWSECRServiceAccount(spec: AWSECRServiceAccountSpec)`: Creates a ServiceAccount with ECR access annotations.

### AWS Karpenter Resources Methods

These methods delegate to the `KarpenterResources` provider to create Karpenter-specific Kubernetes resources.

- `addKarpenterNodePool(spec: KarpenterNodePoolSpec)`: Creates a Karpenter NodePool resource.
- `addKarpenterNodeClaim(spec: KarpenterNodeClaimSpec)`: Creates a Karpenter NodeClaim resource.
- `addKarpenterEC2NodeClass(spec: KarpenterEC2NodeClassSpec)`: Creates a Karpenter EC2NodeClass resource.
- `addKarpenterNodePoolWithDisruption(spec: object)`: Creates a Karpenter NodePool with optimized disruption settings.
- `addKarpenterNodePoolWithScheduling(spec: object)`: Creates a Karpenter NodePool with scheduling constraints and priorities.

### Utility Methods

- `addManifest(yamlOrObject: string | Record<string, unknown>, id: string)`: Adds a Kubernetes manifest to the chart using CDK8s. It accepts either a YAML string or a JavaScript object.
- `getMeta(): ChartMetadata`: Returns the chart metadata.
- `getDefaultValues(): Record<string, unknown>`: Returns the default values.
- `getEnvValues(): Record<string, Record<string, unknown>>`: Returns environment-specific values.
- `getAssets(): Array<{ id: string; yaml: string; target: string }>`: Returns an array of synthesized assets.
- `write(outDir: string)`: Writes the Helm chart to the specified output directory.

## Interfaces

- `ChartMetadata`: Defines the metadata structure for `Chart.yaml`.
- `RutterProps`: Defines the properties for initializing the `Rutter` class.

## Example Usage

```typescript
import { Rutter } from './rutter';

const rutter = new Rutter({
  meta: {
    name: 'my-chart',
    version: '1.0.0',
    description: 'My Helm Chart',
  },
  defaultValues: {
    image: {
      repository: 'nginx',
      tag: 'latest',
    },
  },
});

rutter.addAWSEBSStorageClass({
  name: 'fast-ebs',
  volumeType: 'gp3',
});

rutter.write('./helm-output');
```
