# Timonel Examples

> **📖 Source of Truth: All *-Example.md files contain the complete, tested implementations**

## Core Kubernetes Resources

### Workloads
- **[Deployment](Deployment-Example.md)** - Application deployments
- **[StatefulSet](StatefulSet-Example.md)** - Stateful applications  
- **[DaemonSet](DaemonSet-Example.md)** - Node-level services
- **[Job](Job-Example.md)** - Batch processing
- **[CronJob](CronJob-Example.md)** - Scheduled tasks

### Networking
- **[Service](Service-Example.md)** - Service discovery
- **[Ingress](Ingress-Example.md)** - HTTP routing
- **[NetworkPolicy](NetworkPolicy-Example.md)** - Network security

### Storage
- **[StorageClass](StorageClass-Example.md)** - Storage configuration

### Security & Access
- **[RBAC Complete](RBAC-Complete-Example.md)** - Role-based access control
- **[Pod Templates](Pod-Templates-Example.md)** - Security profiles

### Scaling
- **[HorizontalPodAutoscaler](HorizontalPodAutoscaler-Example.md)** - CPU/Memory scaling
- **[VerticalPodAutoscaler](VerticalPodAutoscaler-Example.md)** - Resource optimization

## Cloud Provider Integrations

### AWS (Amazon EKS)
- **[AWS EBS](AWS-EBS-Example.md)** - EBS storage
- **[AWS EFS](AWS-EFS-Example.md)** - EFS shared storage
- **[AWS ALB](AWS-ALB-Example.md)** - Application Load Balancer
- **[AWS IRSA](AWS-IRSA-Example.md)** - IAM Roles for Service Accounts
- **[AWS ECR ServiceAccount](AWSECRServiceAccount-Example.md)** - ECR access
- **[Karpenter](Karpenter-Example.md)** - 5 Karpenter helpers

### Azure (Azure AKS)
- **Azure Container Registry ServiceAccount** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **Azure Load Balancer** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **Azure Managed Identity** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **Azure Files StorageClass** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))

### GCP (Google GKE)
- **[GCP Artifact Registry ServiceAccount](GCPArtifactRegistryServiceAccount-Example.md)** - Artifact Registry access
- **GCP Load Balancer** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **GCP Workload Identity** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **GCP Persistent Disk StorageClass** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))

## Network Policies
- **[DenyAllNetworkPolicy](DenyAllNetworkPolicy-Example.md)** - Default deny
- **[AllowFromPodsNetworkPolicy](AllowFromPodsNetworkPolicy-Example.md)** - Pod-to-pod access
- **[AllowFromNamespaceNetworkPolicy](AllowFromNamespaceNetworkPolicy-Example.md)** - Namespace access

## Advanced Features
- **[Advanced Utilities](Advanced-Utilities-Example.md)** - Advanced classes and utilities

## Complete Applications
- **[WordPress Umbrella](WordPress-Umbrella-Example.md)** - Production WordPress on EKS

## Testing Status

All examples have been **fully tested and verified working** with Timonel.
