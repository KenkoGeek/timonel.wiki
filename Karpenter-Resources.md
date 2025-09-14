# Karpenter Resources

The `KarpenterResources` class provides a set of methods for creating and managing Karpenter-specific Kubernetes resources for AWS EKS node management. This class extends `BaseResourceProvider`.

## `addKarpenterNodePool(spec)`

Creates a Karpenter `NodePool` resource.

- `spec`: A `KarpenterNodePoolSpec` object.

## `addKarpenterNodeClaim(spec)`

Creates a Karpenter `NodeClaim` resource.

- `spec`: A `KarpenterNodeClaimSpec` object.

## `addKarpenterEC2NodeClass(spec)`

Creates a Karpenter `EC2NodeClass` resource.

- `spec`: A `KarpenterEC2NodeClassSpec` object.

## `addKarpenterNodePoolWithDisruption(spec)`

Creates a Karpenter `NodePool` with optimized disruption settings for cost efficiency.

- `spec`: An object containing the `NodePool` specification with disruption settings.

## `addKarpenterNodePoolWithScheduling(spec)`

Creates a Karpenter `NodePool` with scheduling constraints and priorities.

- `spec`: An object containing the `NodePool` specification with scheduling settings.

## Utility Functions

- `KarpenterVersionUtils`: A class with static methods to check for Karpenter v1 compatibility and get the appropriate API versions for `NodePool` and `NodeClaim` resources.
- `isValidDisruptionBudget(budget)`: Validates a `KarpenterDisruptionBudget` configuration.
- `isValidKubernetesDuration(duration)`: Validates a Kubernetes duration string format.
