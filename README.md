# Timonel Documentation

This wiki documents the current Timonel library and CLI behavior.

## Recommended reading order

1. [Quick Start](Quick-Start)
2. [Architecture](Architecture)
3. [API Reference](API-Reference)
4. [Type-Safe Helm Helpers](Helm-Helpers-System)
5. [Best Practices](Best-Practices)

## Documentation map

### Core library

- [API Reference](API-Reference)
- [AWS Resources](AWS-Resources)
- [Environment Variables](Environment-Variables-Configuration)
- [Helm Hooks and Lifecycle](Helm-Hooks-and-Lifecycle)

### Multi-chart applications

- [Umbrella Chart Examples](Examples-Umbrella-Charts)
- [cdk8s-plus Umbrella Guide](How-to-Umbrella-Charts-with-cdk8s-plus-33)
- [WordPress + MySQL Pattern](WP-Complete-Example)

### Policy validation

- [Policy Engine](Policy-Engine)
- [Policy Configuration](Policy-Configuration)
- [Plugin Development](Plugin-Development)
- [Policy Examples](Policy-Examples)

### CLI

- [CLI Reference](CLI-Reference)
- [CLI Simple Chart](Cli-Simple-Chart)
- [CLI Umbrella Chart](Cli-Umbrella-Chart)

### Project maintenance

- [Migration Guide](Migration-Guide)
- [Contributing](Contributing)
- [Release and Versioning](Release-and-Versioning)

## Documentation rules

The wiki follows the same contract as the repository:

- examples favor typed cdk8s/cdk8s-plus constructs;
- public API claims must match generated TypeScript declarations;
- raw YAML APIs are documented as legacy escape hatches;
- generated Helm output is considered product output;
- unsupported external integrations are not presented as built-in Timonel features.

When the wiki and source disagree, the current package declarations and repository source are the
source of truth. Please open an issue if you find a mismatch.
