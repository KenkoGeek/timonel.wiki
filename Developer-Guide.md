# Developer Guide

Complete guide for contributing to Timonel with strict quality standards and development workflows.

## 🚀 Getting Started

### Prerequisites
- **Node.js 20+** (Corepack enabled)
- **Git** with proper configuration
- **Helm** (for validation and packaging)

### Development Setup

```bash
# 1. Fork and clone the repository
git clone https://github.com/YOUR_USERNAME/timonel.git
cd timonel

# 2. Enable Corepack and install dependencies
corepack enable
corepack prepare pnpm@latest --activate
pnpm install

# 3. Set up git hooks (MANDATORY)
pnpm dlx husky init

# 4. Verify setup
pnpm ci:check
```

## 📋 Strict Development Rules

### 1. Conventional Commits (MANDATORY)

**Format:** `type(scope): description`

**Valid Types:**
- `feat` - New features
- `fix` - Bug fixes  
- `docs` - Documentation changes
- `style` - Code style changes
- `refactor` - Code refactoring
- `perf` - Performance improvements
- `test` - Test additions/changes
- `chore` - Maintenance tasks
- `ci` - CI/CD changes
- `build` - Build system changes
- `revert` - Revert previous commits

**Valid Scopes (MANDATORY):**
- `core` - Core library functionality
- `cli` - Command-line interface
- `helm` - Helm chart generation
- `aws` - AWS-specific features
- `network` - NetworkPolicy features
- `umbrella` - Umbrella chart features
- `examples` - Example projects
- `docs` - Documentation
- `ci` - CI/CD pipeline
- `deps` - Dependencies
- `release` - Release process

**Examples:**
```bash
✅ feat(core): add Job and CronJob helpers for batch workloads
✅ fix(cli): enable TypeScript execution with ts-node
✅ docs(examples): update WordPress example with Job usage
✅ chore(deps): bump cdk8s from 2.70.11 to 2.70.12

❌ Add new feature (missing type and scope)
❌ feat: add jobs (missing scope)
❌ feat(jobs): add new feature (invalid scope)
```

### 2. Code Quality Standards

#### ESLint Rules (ENFORCED)
- **Security**: ESLint security plugin with vulnerability detection
- **TypeScript**: Strict TypeScript rules
- **Code Style**: Consistent formatting with Prettier
- **Best Practices**: Industry-standard coding practices

#### Security Requirements
- **No hardcoded secrets** or credentials
- **Input validation** for all user inputs
- **Path traversal prevention** (CWE-22)
- **Injection attack prevention** (CWE-88)
- **Dependency scanning** with automated audits

#### TypeScript Standards
```typescript
// ✅ Good: Strict typing with interfaces
interface DeploymentSpec {
  name: string;
  image: string;
  replicas?: number;
}

// ✅ Good: Proper error handling
if (spec.activeDeadlineSeconds !== undefined && spec.activeDeadlineSeconds <= 0) {
  throw new Error('activeDeadlineSeconds must be a positive integer');
}

// ❌ Bad: Any types
function addResource(spec: any): any {
  return spec;
}

// ❌ Bad: No validation
function setReplicas(count: number) {
  this.replicas = count; // No validation
}
```

### 3. Testing Requirements

#### Mandatory Checks
```bash
# All must pass before PR submission
pnpm run typecheck     # TypeScript compilation
pnpm run lint          # ESLint rules
pnpm run security:lint # Security linting
pnpm run build         # Build verification
pnpm run format:check  # Code formatting
pnpm run security:audit # Dependency audit
```

#### Test Coverage
- **Unit tests** for new functionality
- **Integration tests** for CLI commands
- **Example validation** with real Helm charts
- **Security tests** for input validation

### 4. Documentation Standards

#### Code Documentation
```typescript
/**
 * Add Azure Application Gateway Ingress Controller (AGIC) Ingress.
 * Creates an Ingress resource with AGIC-specific annotations for AKS deployments.
 *
 * @param spec - AGIC Ingress specification
 * @returns The created Ingress ApiObject
 *
 * @example
 * ```typescript
 * rutter.addAzureAGICIngress({
 *   name: 'app-ingress',
 *   rules: [{
 *     host: 'app.example.com',
 *     paths: [{
 *       path: '/',
 *       pathType: 'Prefix',
 *       backend: { service: { name: 'app-service', port: { number: 80 } } }
 *     }]
 *   }],
 *   sslRedirect: true,
 *   backendProtocol: 'https'
 * });
 * ```
 */
addAzureAGICIngress(spec: AzureAGICIngressSpec) {
  // Implementation with validation
}
```

#### JSDoc Documentation Standards (MANDATORY)

Timonel follows comprehensive JSDoc conventions for all public APIs. **All functions, classes, and interfaces MUST be documented.**

**Required JSDoc Tags:**
- `@param` - For all function parameters
- `@returns` - For all return values
- `@throws` - For potential errors
- `@example` - Practical usage examples
- `@since` - Version when added
- `@interface` - For interface declarations
- `@class` - For class declarations

**Function Documentation:**
```typescript
/**
 * Generate Helm values reference for template interpolation
 * 
 * @param path - Dot-notation path to value (e.g., 'image.tag')
 * @returns Helm template string for value reference
 * @throws {Error} When path is empty or invalid
 * @example
 * ```typescript
 * const imageTag = valuesRef('image.tag');
 * // Returns: "{{ .Values.image.tag }}"
 * ```
 * @since 1.0.0
 */
export function valuesRef(path: string): string
```

**Interface Documentation:**
```typescript
/**
 * Kubernetes Deployment specification
 * 
 * @interface DeploymentSpec
 * @since 1.0.0
 * 
 * @example
 * ```typescript
 * const deployment: DeploymentSpec = {
 *   name: 'web-app',
 *   image: 'nginx:1.21',
 *   replicas: 3,
 *   containerPort: 80,
 *   env: { NODE_ENV: 'production' }
 * };
 * ```
 */
export interface DeploymentSpec {
  /** Deployment name */
  name: string;
  /** Container image */
  image: string;
  /** Number of replicas */
  replicas?: number;
}
```

**Class Documentation:**
```typescript
/**
 * Main class for building Kubernetes manifests and Helm charts
 * 
 * @class Rutter
 * @since 1.0.0
 * 
 * @example
 * ```typescript
 * const rutter = new Rutter({
 *   meta: { name: 'my-app', version: '1.0.0' },
 *   defaultValues: { replicas: 2 }
 * });
 * 
 * rutter.addDeployment({
 *   name: 'web-server',
 *   image: 'nginx:1.21'
 * });
 * ```
 */
export class Rutter
```

**Documentation Coverage:**
- ✅ **helm.ts** - All 10 helper functions documented
- ✅ **HelmChartWriter.ts** - Class + 9 methods + 5 interfaces documented
- ✅ **Rutter.ts** - Class + 50+ interfaces + 15+ methods documented
- ✅ **Complete API surface** - No undocumented public members

**IDE Integration Benefits:**
- **IntelliSense** - Rich auto-completion with examples
- **Hover tooltips** - Instant documentation on hover
- **Parameter hints** - Clear parameter and return types
- **Error prevention** - Understanding expected inputs/outputs

**TypeDoc Generation:**
```bash
# Install TypeDoc globally
npm install -g typedoc

# Generate HTML documentation
typedoc src/index.ts --out docs
```

#### Required Documentation Updates
- **CHANGELOG.md** - Following [Keep a Changelog](https://keepachangelog.com/) format
- **JSDoc comments** - For all public APIs (see standards above)
- **README updates** - For breaking changes or major features
- **Wiki updates** - For new features or significant changes
- **Example updates** - When adding new functionality

## 🔄 Development Workflow

### 1. Branch Strategy

```bash
# Create feature branch from main
git checkout main
git pull origin main
git checkout -b feat/core/add-new-helper

# Work on your changes
# ... make changes ...

# Commit with conventional format
git add .
git commit -m "feat(core): add new Kubernetes helper with validation"

# Push and create PR
git push origin feat/core/add-new-helper
```

### 2. Pull Request Process

#### PR Requirements (ALL MANDATORY)
- [ ] **Conventional commit** messages
- [ ] **All CI checks** pass (Node.js 20 & 22)
- [ ] **Security audit** passes
- [ ] **Code review** completed and approved
- [ ] **All review comments** addressed and resolved
- [ ] **CHANGELOG.md** updated
- [ ] **Documentation** updated (if applicable)
- [ ] **Examples** updated (if applicable)
- [ ] **Breaking changes** documented

#### PR Template Compliance
Use the provided PR template and fill ALL sections:
- Description of changes
- Type of change selection
- Testing checklist
- Documentation checklist
- Security considerations
- Breaking changes (if any)

#### Review Requirements
- **Minimum 1 approval** required
- **All conversations resolved** before merge
- **No unresolved comments** allowed
- **Squash and merge** strategy enforced

### 3. CI/CD Pipeline

#### Automated Checks (MUST PASS)
```yaml
# Node.js Matrix Testing
- Node.js 20.x
- Node.js 22.x

# Quality Gates
- TypeScript compilation
- ESLint (code quality)
- ESLint Security (vulnerability detection)
- Prettier (code formatting)
- Build verification
- Security audit (dependencies)
```

#### Security Pipeline
- **Dependency scanning** with Dependabot
- **CodeQL analysis** for code security
- **Security audit** in CI/CD
- **Provenance-enabled** npm publishing

### 4. Release Process

#### Semantic Release Automation
- **Automatic versioning** based on conventional commits
- **CHANGELOG generation** from commit messages
- **npm publishing** with provenance
- **GitHub releases** with release notes

#### Release Triggers
- `feat:` commits → **MINOR** version bump
- `fix:` commits → **PATCH** version bump
- `feat!:` or `BREAKING CHANGE:` → **MAJOR** version bump
- `chore:`, `docs:`, `ci:` → **No release**

#### Manual Release Steps
```bash
# 1. Ensure main branch is up to date
git checkout main
git pull origin main

# 2. Verify all tests pass
pnpm ci:check

# 3. Create release PR (if needed)
# Semantic release handles the rest automatically
```

## 🛡️ Security Guidelines

### 1. Input Validation
```typescript
// ✅ Good: Comprehensive validation
private validateJobSpec(spec: JobSpec): void {
  if (spec.activeDeadlineSeconds !== undefined && spec.activeDeadlineSeconds <= 0) {
    throw new Error('activeDeadlineSeconds must be a positive integer');
  }
}

// ✅ Good: Environment variable sanitization
private sanitizeEnvVar(name: string, value: string): { name: string; value: string } {
  const nameRegex = /^[A-Za-z_][A-Za-z0-9_]*$/;
  if (!nameRegex.test(name)) {
    throw new Error(`Invalid environment variable name: ${name}`);
  }
  const sanitizedValue = value.replace(/[\cA-\c_\x7F]/g, '');
  return { name, value: sanitizedValue };
}
```

### 2. Path Security
```typescript
// ✅ Good: Path traversal prevention
const resolvedPath = path.resolve(chartTs);
const cwd = path.resolve(process.cwd());

if (!resolvedPath.startsWith(cwd + path.sep) && resolvedPath !== cwd) {
  console.error('Security: Module path must be within current working directory');
  process.exit(1);
}
```

### 3. Dependency Security
- **Regular audits** with `pnpm audit`
- **Dependabot** for automated updates
- **Security advisories** monitoring
- **Minimal dependencies** principle

## 🧪 Testing Guidelines

### 1. Example Testing
```bash
# Test WordPress example
cd examples/wordpress
pnpm install
tl synth . ./dist
helm template wordpress ./dist --dry-run

# Test umbrella example
cd examples/wordpress-umbrella
pnpm install
tl umbrella synth ./dist
helm template wordpress-stack ./dist --dry-run
```

### 2. CLI Testing
```bash
# Test CLI commands
tl init test-chart
tl synth charts/test-chart charts/test-chart-dist
tl validate charts/test-chart
tl package charts/test-chart-dist ./packages
```

### 3. Security Testing
```bash
# Security linting
pnpm run security:lint

# Dependency audit
pnpm run security:audit

# Manual security review
# - Check for hardcoded secrets
# - Validate input sanitization
# - Review path handling
# - Check error messages for information leakage
```

## 📝 Code Style Guidelines

### 1. TypeScript Best Practices
```typescript
// ✅ Good: Explicit interfaces
interface NetworkPolicySpec {
  name: string;
  podSelector?: LabelSelector;
  policyTypes?: Array<'Ingress' | 'Egress'>;
}

// ✅ Good: Proper error handling
if (!spec.name || spec.name.trim() === '') {
  throw new Error('NetworkPolicy name is required');
}

// ✅ Good: Descriptive method names
addDenyAllNetworkPolicy(name = 'deny-all'): ApiObject {
  return this.addNetworkPolicy({
    name,
    podSelector: {},
    policyTypes: ['Ingress', 'Egress'],
  });
}
```

### 2. Comment Standards
```typescript
/**
 * Create a deny-all NetworkPolicy for both ingress and egress traffic.
 * This implements Zero Trust network security by default.
 * 
 * @param name - NetworkPolicy name (default: 'deny-all')
 * @returns The created NetworkPolicy ApiObject
 */
addDenyAllNetworkPolicy(name = 'deny-all') {
  // Implementation follows Kubernetes NetworkPolicy best practices
  return this.addNetworkPolicy({
    name,
    podSelector: {}, // Empty selector matches all pods in namespace
    policyTypes: ['Ingress', 'Egress'], // Deny both directions
  });
}
```

### 3. File Organization
```
src/
├── lib/
│   ├── Rutter.ts           # Main library class
│   ├── helm.ts             # Helm templating helpers
│   └── HelmChartWriter.ts  # Chart generation
├── cli.ts                  # CLI implementation
└── index.ts                # Public API exports
```

## 🚨 Common Pitfalls

### 1. Import Errors in Examples
```typescript
// ❌ Bad: Development import
import { Rutter } from '../../src';

// ✅ Good: Production import
import { Rutter } from 'timonel';
```

### 2. Missing Validation
```typescript
// ❌ Bad: No validation
addJob(spec: JobSpec) {
  // Direct implementation without validation
}

// ✅ Good: Comprehensive validation
addJob(spec: JobSpec) {
  this.validateJobSpec(spec); // Always validate first
  // Then implement
}
```

### 3. Security Oversights
```typescript
// ❌ Bad: No sanitization
env: spec.env ? Object.entries(spec.env) : undefined

// ✅ Good: Proper sanitization
env: spec.env 
  ? Object.entries(spec.env).map(([name, value]) => this.sanitizeEnvVar(name, value))
  : undefined
```

## 🎯 Quality Metrics

### Code Quality Targets
- **TypeScript strict mode**: 100% compliance
- **ESLint**: Zero warnings/errors
- **Security audit**: Zero vulnerabilities
- **Test coverage**: Maintain existing coverage
- **Documentation**: All public APIs documented

### Performance Standards
- **CLI startup**: < 2 seconds
- **Chart generation**: < 5 seconds for typical charts
- **Memory usage**: < 100MB for standard operations
- **Bundle size**: Minimize dependencies

## 🤝 Getting Help

### Resources
- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: Questions and community support
- **Wiki**: Comprehensive documentation
- **Examples**: Real-world usage patterns

### Review Process
1. **Self-review** your code thoroughly
2. **Test locally** with `pnpm ci:check`
3. **Update documentation** as needed
4. **Create PR** with detailed description
5. **Address review comments** promptly
6. **Resolve all conversations** before merge

Remember: **Quality over speed**. Take time to ensure your contribution meets all standards and adds real value to the project.