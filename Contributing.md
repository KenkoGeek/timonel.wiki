# Contributing

Quick guide for contributing to Timonel. For detailed development guidelines, see the **[Developer Guide](Developer-Guide)**.

## 🚀 Quick Start

```bash
# 1. Fork and clone
git clone https://github.com/YOUR_USERNAME/timonel.git
cd timonel

# 2. Setup development environment
corepack enable
corepack prepare pnpm@latest --activate
pnpm install
pnpm dlx husky init

# 3. Verify setup
pnpm ci:check
```

## 📋 Contribution Checklist

### Before You Start

- [ ] Check existing [issues](https://github.com/KenkoGeek/timonel/issues) and [discussions](https://github.com/KenkoGeek/timonel/discussions)
- [ ] Read the **[Developer Guide](Developer-Guide)** for detailed rules
- [ ] Understand our [Code of Conduct](https://github.com/KenkoGeek/timonel/blob/main/CODE_OF_CONDUCT)

### Development Process

- [ ] Create feature branch: `feat/scope/description`
- [ ] Use **conventional commits**: `type(scope): description`
- [ ] Follow **strict quality standards**
- [ ] Add/update tests and documentation
- [ ] Ensure all CI checks pass

### Pull Request Requirements

- [ ] Fill out PR template completely
- [ ] All CI checks pass (Node.js 20 & 22)
- [ ] Code review approved
- [ ] All review comments resolved
- [ ] CHANGELOG.md updated
- [ ] Documentation updated (if needed)

## 🎯 Types of Contributions

### 🐛 Bug Fixes

1. Create issue describing the bug
2. Create branch: `fix/scope/bug-description`
3. Fix with proper validation and tests
4. Update CHANGELOG.md

### ✨ New Features

1. Discuss in GitHub Discussions first
2. Create branch: `feat/scope/feature-description`
3. Implement with comprehensive validation
4. Add documentation and examples
5. Update CHANGELOG.md

### 📚 Documentation

1. Create branch: `docs/scope/improvement`
2. Update relevant documentation
3. Ensure examples work correctly
4. Update CHANGELOG.md

### 🔧 Maintenance

1. Create branch: `chore/scope/task-description`
2. Make improvements (deps, CI, etc.)
3. Ensure no breaking changes
4. Update CHANGELOG.md if user-facing

## 🛡️ Quality Standards

### Mandatory Requirements

- **Conventional Commits** with valid scopes
- **TypeScript strict mode** compliance
- **ESLint security** rules passing
- **Input validation** for all user inputs
- **Comprehensive error handling**
- **Security best practices**

### Code Quality

```bash
# All must pass
pnpm run typecheck     # TypeScript compilation
pnpm run lint          # Code quality
pnpm run security:lint # Security checks
pnpm run build         # Build verification
pnpm run format:check  # Code formatting
pnpm run security:audit # Dependency security
```

## 📝 Commit Message Format

**Required Format:** `type(scope): description`

### Valid Types

- `feat` - New features
- `fix` - Bug fixes
- `docs` - Documentation
- `chore` - Maintenance
- `ci` - CI/CD changes

### Valid Scopes (MANDATORY)

- `core` - Core library
- `cli` - Command-line interface
- `helm` - Helm chart generation
- `aws` - AWS features
- `network` - NetworkPolicy features
- `umbrella` - Umbrella charts
- `examples` - Examples
- `docs` - Documentation
- `ci` - CI/CD
- `deps` - Dependencies
- `release` - Release process

### Examples

```bash
✅ feat(core): add Job and CronJob helpers for batch workloads
✅ fix(cli): enable TypeScript execution with ts-node
✅ docs(examples): update WordPress example with new features
✅ chore(deps): bump cdk8s from 2.70.11 to 2.70.12
```

## 🔄 Development Workflow

### 1. Create Feature Branch

```bash
git checkout main
git pull origin main
git checkout -b feat/core/add-new-helper
```

### 2. Make Changes

- Follow TypeScript best practices
- Add comprehensive validation
- Include security considerations
- Write clear, documented code

### 3. Test Thoroughly

```bash
# Run all quality checks
pnpm ci:check

# Test examples
cd examples/wordpress
pnpm install
tl synth . ./dist
helm template wordpress ./dist --dry-run
```

### 4. Commit and Push

```bash
git add .
git commit -m "feat(core): add new helper with comprehensive validation"
git push origin feat/core/add-new-helper
```

### 5. Create Pull Request

- Use the PR template
- Fill all required sections
- Link related issues
- Request review

## 🚨 Important Rules

### Security First

- **Never commit secrets** or credentials
- **Validate all inputs** to prevent injection attacks
- **Sanitize user data** before processing
- **Follow path security** best practices

### Code Quality

- **No `any` types** - use proper TypeScript interfaces
- **Comprehensive error handling** with meaningful messages
- **Input validation** for all public APIs
- **JSDoc documentation** for all public methods

### Testing

- **Test examples** with real Helm commands
- **Validate generated YAML** is correct
- **Security testing** for input validation
- **CI must pass** on Node.js 20 & 22

### Documentation

- **Update CHANGELOG.md** for all user-facing changes
- **Add JSDoc comments** for new public APIs
- **Update examples** when adding features
- **Wiki updates** for significant changes

## 🤝 Review Process

### What Reviewers Look For

1. **Code quality** and TypeScript compliance
2. **Security considerations** and input validation
3. **Test coverage** and example updates
4. **Documentation completeness**
5. **Breaking change** impact
6. **Performance implications**

### Getting Your PR Merged

1. **Address all feedback** promptly and thoroughly
2. **Resolve all conversations** - don't leave any unresolved
3. **Update documentation** as requested
4. **Ensure CI passes** on all checks
5. **Squash commits** if requested

## 🎯 Contribution Areas

### High Priority

- **Security improvements** and vulnerability fixes
- **Performance optimizations** for CLI and chart generation
- **Multi-cloud support** (GCP features)
- **Documentation improvements** and examples
- **Bug fixes** with comprehensive tests

### Medium Priority

- **New Kubernetes resources** with proper validation
- **CLI enhancements** and developer experience
- **Testing improvements** and coverage
- **Developer tooling** and automation

### Low Priority

- **Code refactoring** without functional changes
- **Dependency updates** (handled by Dependabot)
- **Minor documentation** fixes

## 📞 Getting Help

### Before Contributing

- Read the **[Developer Guide](Developer-Guide)** thoroughly
- Check existing **[Issues](https://github.com/KenkoGeek/timonel/issues)**
- Browse **[Discussions](https://github.com/KenkoGeek/timonel/discussions)**
- Review **[Examples](https://github.com/KenkoGeek/timonel/tree/main/examples)**

### During Development

- **GitHub Discussions** for design questions
- **GitHub Issues** for bug reports
- **PR comments** for code-specific questions
- **Wiki** for comprehensive documentation

### Community Guidelines

- Be respectful and constructive
- Provide detailed information in issues
- Follow up on your contributions
- Help others when possible

## 🏆 Recognition

Contributors who follow our guidelines and make valuable contributions will be:

- **Acknowledged** in release notes
- **Listed** as contributors
- **Invited** to become maintainers (for significant contributions)

Thank you for contributing to Timonel! 🚀
