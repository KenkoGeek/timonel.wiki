# Timonel Examples

## Core Kubernetes Resources

### Workloads
- **[Deployment](Deployment-Example)** - Application deployments
- **[StatefulSet](StatefulSet-Example)** - Stateful applications  
- **[DaemonSet](DaemonSet-Example)** - Node-level services
- **[Job](Job-Example)** - Batch processing
- **[CronJob](CronJob-Example)** - Scheduled tasks

### Networking
- **[Service](Service-Example)** - Service discovery
- **[Ingress](Ingress-Example)** - HTTP routing
- **[Network Security](Network-Security)** - NetworkPolicy examples and Zero Trust patterns

### Storage
- **[StorageClass](StorageClass-Example)** - Storage configuration

### Security & Access
- **[RBAC Complete](RBAC-Complete-Example)** - Role-based access control
- **[Pod Templates](Pod-Templates-Example)** - Security profiles

### Scaling
- **[HorizontalPodAutoscaler](HorizontalPodAutoscaler-Example)** - CPU/Memory scaling
- **[VerticalPodAutoscaler](VerticalPodAutoscaler-Example)** - Resource optimization

## Cloud Provider Integrations

### AWS (Amazon EKS)
- **[AWS EBS](AWS-EBS-Example)** - EBS storage
- **[AWS EFS](AWS-EFS-Example)** - EFS shared storage
- **[AWS ALB](AWS-ALB-Example)** - Application Load Balancer
- **[AWS IRSA](AWS-IRSA-Example)** - IAM Roles for Service Accounts
- **[AWS ECR ServiceAccount](AWSECRServiceAccount-Example)** - ECR access
- **[Karpenter](Karpenter-Example)** - 5 Karpenter helpers

### Azure (Azure AKS)
- **Azure Container Registry ServiceAccount** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **Azure Load Balancer** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **Azure Managed Identity** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **Azure Files StorageClass** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))

### GCP (Google GKE)
- **[GCP Artifact Registry ServiceAccount](GCPArtifactRegistryServiceAccount-Example)** - Artifact Registry access
- **GCP Load Balancer** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **GCP Workload Identity** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))
- **GCP Persistent Disk StorageClass** (⚠️ Untested - [Contribute](https://github.com/KenkoGeek/timonel/wiki/Contributing))

## Network Policies
- **[DenyAllNetworkPolicy](DenyAllNetwork-Security)** - Default deny
- **[AllowFromPodsNetworkPolicy](AllowFromPodsNetwork-Security)** - Pod-to-pod access
- **[AllowFromNamespaceNetworkPolicy](AllowFromNamespaceNetwork-Security)** - Namespace access

## Advanced Features
- **[Advanced Utilities](Advanced-Utilities-Example)** - Advanced classes and utilities

## Complete Applications
- **[WordPress Umbrella](WordPress-Umbrella-Example)** - Production WordPress on EKS

