# Examples

Production-ready examples demonstrating real-world deployment patterns with Timonel.

## Core Kubernetes Helpers

### Workload Resources
- **[addDeployment()](Deployment-Example)** - Stateless applications (WordPress example) ✅
- **[addStatefulSet()](StatefulSet-Example)** - Stateful applications (PostgreSQL cluster) ✅  
- **[addDaemonSet()](DaemonSet-Example)** - Node-level services (Log collector) ✅
- **[addJob()](Job-Example)** - One-time tasks (Database migration) ✅

### Networking & Configuration
- **[addService()](Service-Example)** - Pod connectivity with selector matching ✅
- **[addConfigMap()](ConfigMap-Example)** - Configuration data (Multi-file config) ✅
- **[addSecret()](Secret-Example)** - Sensitive data (Passwords, API keys) ✅

### Storage
- **[addPersistentVolume()](PersistentVolume-Example)** - Static storage (NFS example) ✅
- **[addPersistentVolumeClaim()](PersistentVolumeClaim-Example)** - Dynamic storage ✅
- **[addStorageClass()](StorageClass-Example)** - Storage provisioner ✅ *Fixed in v2.6.2+*

### Security & Access Control
- **[addServiceAccount()](ServiceAccount-Example)** - Pod identity and RBAC ✅
- **[addRole()](Role-Example)** - Namespace permissions ✅
- **[addRoleBinding()](RoleBinding-Example)** - Bind roles to subjects ✅
- **[addClusterRole()](ClusterRole-Example)** - Cluster-wide permissions ✅
- **[addClusterRoleBinding()](ClusterRoleBinding-Example)** - Cluster-wide bindings ✅

### Extensions
- **[addCrd()](CRD-Example)** - Custom Resource Definitions ✅

## Advanced Kubernetes Resources (v2.7.0+)

### Karpenter (AWS EKS Node Management)
- **[addKarpenterNodePool()](Advanced-Kubernetes-Resources-Example#addkarpenternodepool)** - Node provisioning with requirements ✅
- **[addKarpenterNodeClaim()](Advanced-Kubernetes-Resources-Example#addkarpenternodeclaim)** - Specific node claims ✅
- **[addKarpenterEC2NodeClass()](Advanced-Kubernetes-Resources-Example#addkarpenterec2nodeclass)** - EC2 instance specifications ✅

### Network Security
- **[addNetworkPolicy()](Advanced-Kubernetes-Resources-Example#addnetworkpolicy)** - General network policies ✅
- **[addDenyAllNetworkPolicy()](Advanced-Kubernetes-Resources-Example#adddenyallnetworkpolicy)** - Zero-trust networking ✅
- **[addAllowFromPodsNetworkPolicy()](Advanced-Kubernetes-Resources-Example#addallowfrompodsnetworkpolicy)** - Pod-to-pod traffic ✅
- **[addAllowFromNamespaceNetworkPolicy()](Advanced-Kubernetes-Resources-Example#addallowfromnamespaceNetworkpolicy)** - Namespace traffic ✅
- **[addIngress()](Advanced-Kubernetes-Resources-Example#addingress)** - External access with TLS ✅

### Autoscaling & Scheduling
- **[addHorizontalPodAutoscaler()](Advanced-Kubernetes-Resources-Example#addhorizontalpodautoscaler)** - CPU/memory scaling ✅
- **[addVerticalPodAutoscaler()](Advanced-Kubernetes-Resources-Example#addverticalpodautoscaler)** - Resource optimization ✅
- **[addCronJob()](Advanced-Kubernetes-Resources-Example#addcronjob)** - Scheduled batch workloads ✅

### Cloud Integration
- **[addAWSECRServiceAccount()](Advanced-Kubernetes-Resources-Example#addawsecrserviceaccount)** - ECR access with IRSA ✅
- **[addGCPArtifactRegistryServiceAccount()](Advanced-Kubernetes-Resources-Example#addgcpartifactregistryserviceaccount)** - GCP registry access ✅

## Utility Functions

### Pod Templates
- **[Pod Templates](Pod-Templates-Example)** - Secure pod specifications with security profiles ✅

## AWS-Specific Helpers

### Identity & Access
- **[addAWSIRSAServiceAccount()](AWS-IRSA-Example)** - IAM roles for pods ✅

### Storage
- **[addAWSEBSStorageClass()](AWS-EBS-Example)** - EBS volumes ✅ *Fixed in v2.6.2+*
- **[addAWSEFSStorageClass()](AWS-EFS-Example)** - Shared NFS storage ✅ *Fixed in v2.6.2+*

### Networking
- **[addAWSALBIngress()](AWS-ALB-Example)** - Application Load Balancer ✅

## Real-World Patterns

### Complete Applications
- **[WordPress on EKS](WordPress-Umbrella-Complete)** - Complete umbrella chart with MySQL, ALB, and storage ✅
- **[Advanced Kubernetes Resources](Advanced-Kubernetes-Resources-Example)** - Modern K8s patterns with Karpenter, NetworkPolicies, and autoscaling ✅ *New in v2.7.0*
- **[Database Cluster](StatefulSet-Example)** - PostgreSQL with headless service ✅
- **[Monitoring Stack](DaemonSet-Example)** - Log collection with RBAC ✅
- **[Batch Processing](Job-Example)** - Migration jobs with ConfigMap ✅

### Multi-Helper Scenarios
- **[RBAC Security Setup](RBAC-Complete-Example)** - Complete permission system ✅
- **[AWS Integration](AWS-Complete-Example)** - IRSA + ALB + Storage
- **[Configuration Management](ConfigMap-Example)** - Complex app configuration ✅

### Architecture Patterns
- **[Umbrella Charts](Umbrella-Examples)** - Multi-service application patterns

## Status Legend

- ✅ **Tested & Working** - Production ready with real test results
- ⚠️ **Known Issues** - Works with documented limitations  
- ❌ **Not Tested** - Needs validation

## Quick Navigation

| Category | Helper Count | Status |
|----------|--------------|--------|
| **Core Workloads** | 4 helpers | ✅ All tested |
| **Networking** | 3 helpers | ✅ All tested |
| **Storage** | 3 helpers | ✅ All working (v2.6.2+) |
| **Security** | 5 helpers | ✅ All tested |
| **AWS Specific** | 4 helpers | ✅ All working (v2.6.2+) |
| **Extensions** | 1 helper | ✅ Tested |
| **Advanced Resources (v2.7.0+)** | 13 helpers | ✅ All tested |
| **Utilities** | 4 functions | ✅ All tested |

**Total: 37 helpers/functions documented with real examples**

## Version Requirements

- **Timonel v2.6.2+** required for StorageClass helpers
- **Timonel v2.6.1** and earlier have StorageClass bugs

## Featured Examples

🌟 **[WordPress on EKS Complete](WordPress-Umbrella-Complete)** - The most comprehensive example showing:
- Production-ready umbrella chart
- Critical selector matching lessons
- ALB health check configuration  
- Environment-specific deployments
- Real troubleshooting scenarios

🚀 **[Advanced Kubernetes Resources](Advanced-Kubernetes-Resources-Example)** - Modern cloud-native patterns (v2.7.0+):
- Karpenter node management for AWS EKS
- Zero-trust networking with NetworkPolicies
- Horizontal and vertical autoscaling
- Scheduled batch processing with CronJobs
- Cloud service account integrations
- Production-ready security configurations
