# Timonel Documentation

Welcome to the comprehensive documentation for Timonel - a TypeScript library for programmatically generating Helm charts using cdk8s.

## 📖 What is Timonel?

Timonel (Spanish for "helmsman") enables you to:

- **🚀 CLI-First Experience** - Use `tl` commands for instant chart scaffolding and generation
- **Type-safe Helm charts** with strict TypeScript and cdk8s constructs
- **Multi-environment support** with automatic values files generation
- **Cloud-native integrations** for AWS, Azure, and GCP
- **Security-first approach** with NetworkPolicies and best practices
- **Umbrella chart management** for complex multi-service deployments
- **🆕 v2.5.0+**: Reusable pod templates with security profiles and health checks

## ⚡ Get Started in 30 seconds

```bash
# Install globally
npm install -g timonel

# Create your first chart
tl init my-app

# Generate Helm chart
tl synth charts/my-app charts/my-app-dist

# Deploy with Helm
helm install my-app charts/my-app-dist
```

Ready for more? Check out the **[Quick Start](Quick-Start)** guide!

## 📚 Documentation Structure

### Getting Started

- **[Installation](Installation)** - Setup and CLI installation
- **[Quick Start](Quick-Start)** - Your first chart with `tl` CLI in 5 minutes
- **[CLI Commands](CLI-Commands)** - Complete `tl` command reference with benefits
- **[Basic Examples](Basic-Examples)** - WordPress deployment, Services, Storage, AWS ALB
- **[Umbrella Examples](Umbrella-Examples)** - Multi-chart deployments

### Core Features

- **[Architecture](Architecture)** - Modular design and resource providers
- **[API Reference](API-Reference)** - Complete reference for all classes, methods, and functions
- **[Chart Configuration](Chart-Configuration)** - Metadata, values, and environments
- **[Advanced Configuration](Advanced-Configuration)** - Helpers, file naming, and cloud providers
- **[Kubernetes Resources](Kubernetes-Resources)** - Complete resource reference with examples
- **[Resource Providers](Resource-Providers)** - CoreResources, StorageResources, AutoscalingResources, and cloud providers
- **[Pod Templates](Pod-Templates)** - Reusable, secure pod specifications with security profiles
- **[Helm Templating](Helm-Templating)** - Values references and helpers
- **[Advanced Helm Functions](Advanced-Helm-Functions)** - v2.6.0+ conditional, default, base64, and JSON functions
- **[Helm Helpers](Helm-Helpers)** - formatHelpers, getDefaultHelpers, and cloud-specific helpers
- **[Security Utils](Security-Utils)** - Complete security utilities including sanitizeEnvVar, validateImageTag, generateSecretName
- **[Resource Naming](Resource-Naming)** - Kubernetes-compatible naming and file generation

### Advanced Features

- **[Extending Timonel](Extending-Timonel)** - What if Timonel doesn't have what you need? (Spoiler: it's extensible!)

- **[AWS Integration](AWS-Integration)** - Complete EKS deployment guide with IRSA, ALB, and Secrets Manager
- **[Azure Integration](Azure-Integration)** - Complete AKS deployment guide with Workload Identity, Key Vault, and AGIC
- **[GKE Integration](GKE-Integration)** - Complete GKE deployment guide with Workload Identity, Load Balancer, and Persistent Disks
- **[Karpenter Integration](Karpenter-Integration)** - Intelligent node provisioning and autoscaling on EKS
- **[Network Security](Network-Security)** - NetworkPolicies and Zero Trust
- **[Auto-scaling](Auto-scaling)** - HPA, VPA, and PodDisruptionBudgets

### CLI Reference

- **[CLI Commands](CLI-Commands)** - Complete `tl` command reference with examples
- **[Scaffolding](Scaffolding)** - Project templates and generators via CLI

### Examples & Patterns

- **[Examples](Examples)** - Complete *-Example.md files with tested implementations
- **[Best Practices](Best-Practices)** - Security, performance, and maintainability

### Development & Contributing

- **[Developer Guide](Developer-Guide)** - Complete development setup and strict quality standards

### Cloud Integrations

- **[AWS Integration](AWS-Integration)** - EKS, IRSA, EBS, EFS, ALB, Secrets Manager
- **[Azure Integration](Azure-Integration)** - AKS, Workload Identity, Azure Disk/Files, AGIC, Key Vault
- **[GKE Integration](GKE-Integration)** - GKE, Workload Identity, Persistent Disk, Filestore, GCE Ingress

### Community & Support

- **[Contributing](Contributing)** - Quick guide for contributors
- **[Support](Support)** - Get help, report issues, and community resources

### Troubleshooting

- **[Common Issues](Common-Issues)** - Solutions to frequent problems
- **[FAQ](FAQ)** - Frequently asked questions

## 🚀 Quick Links

- [GitHub Repository](https://github.com/KenkoGeek/timonel)
- [npm Package](https://www.npmjs.com/package/timonel)
- [Examples Directory](https://github.com/KenkoGeek/timonel/tree/main/examples)
- [Issue Tracker](https://github.com/KenkoGeek/timonel/issues)
