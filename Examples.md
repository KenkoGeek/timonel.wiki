# Timonel Examples

> **📖 Source of Truth: All *-Example.md files contain the complete, tested implementations**

## Core Kubernetes Resources

### Workloads
- **[Deployment-Example.md](Deployment-Example.md)** - Application deployments
- **[StatefulSet-Example.md](StatefulSet-Example.md)** - Stateful applications  
- **[DaemonSet-Example.md](DaemonSet-Example.md)** - Node-level services
- **[Job-Example.md](Job-Example.md)** - Batch processing
- **[CronJob-Example.md](CronJob-Example.md)** - Scheduled tasks

### Networking
- **[Service-Example.md](Service-Example.md)** - Service discovery
- **[Ingress-Example.md](Ingress-Example.md)** - HTTP routing
- **[NetworkPolicy-Example.md](NetworkPolicy-Example.md)** - Network security

### Storage
- **[StorageClass-Example.md](StorageClass-Example.md)** - Storage configuration

### Security & Access
- **[RBAC-Complete-Example.md](RBAC-Complete-Example.md)** - Role-based access control
- **[Pod-Templates-Example.md](Pod-Templates-Example.md)** - Security profiles

### Scaling
- **[HorizontalPodAutoscaler-Example.md](HorizontalPodAutoscaler-Example.md)** - CPU/Memory scaling
- **[VerticalPodAutoscaler-Example.md](VerticalPodAutoscaler-Example.md)** - Resource optimization

## Cloud Provider Integrations

### AWS (Amazon EKS)
- **[AWS-EBS-Example.md](AWS-EBS-Example.md)** - EBS storage
- **[AWS-EFS-Example.md](AWS-EFS-Example.md)** - EFS shared storage
- **[AWS-ALB-Example.md](AWS-ALB-Example.md)** - Application Load Balancer
- **[AWS-IRSA-Example.md](AWS-IRSA-Example.md)** - IAM Roles for Service Accounts
- **[AWSECRServiceAccount-Example.md](AWSECRServiceAccount-Example.md)** - ECR access
- **[Karpenter-Example.md](Karpenter-Example.md)** - ✅ **5 Karpenter helpers (v2.7.2)**

### GCP (Google GKE)
- **[GCPArtifactRegistryServiceAccount-Example.md](GCPArtifactRegistryServiceAccount-Example.md)** - Artifact Registry access

## Network Policies
- **[DenyAllNetworkPolicy-Example.md](DenyAllNetworkPolicy-Example.md)** - Default deny
- **[AllowFromPodsNetworkPolicy-Example.md](AllowFromPodsNetworkPolicy-Example.md)** - Pod-to-pod access
- **[AllowFromNamespaceNetworkPolicy-Example.md](AllowFromNamespaceNetworkPolicy-Example.md)** - Namespace access

## Advanced Features
- **[Advanced-Utilities-Example.md](Advanced-Utilities-Example.md)** - ✅ **Advanced classes and utilities (v2.7.2)**

## CLI and Tooling
- **[TL-CLI-Example.md](TL-CLI-Example.md)** - ❌ **CLI testing results (BROKEN in v2.7.2)**

## Complete Applications
- **[WordPress-Umbrella-Example.md](WordPress-Umbrella-Example.md)** - ✅ **Production WordPress on EKS**

## Testing Status

All examples marked with ✅ have been **fully tested and verified working** with Timonel v2.7.2.
Examples marked with ❌ have **critical issues** documented with GitHub issues.

## Usage Pattern

Each *-Example.md file contains:
- ✅ **Working code examples**
- ✅ **Real test results** 
- ✅ **Generated YAML output**
- ✅ **Deployment instructions**
- ✅ **Troubleshooting guides**

**These files are the authoritative source of truth for Timonel functionality.**
