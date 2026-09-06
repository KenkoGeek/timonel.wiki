# Best Practices

The most important Timonel rule is simple: keep Kubernetes resources typed for as long as possible.

## 1. Prefer cdk8s-plus constructs

```typescript
import * as kplus from 'cdk8s-plus-33';
import { Rutter } from 'timonel';

const chart = new Rutter({
  meta: { name: 'payments', version: '1.0.0' },
});

const deployment = new kplus.Deployment(chart.getChart(), 'Api', {
  metadata: { name: 'payments-api' },
  containers: [
    {
      name: 'api',
      image: 'ghcr.io/example/payments:1.4.0',
      portNumber: 8080,
    },
  ],
});

deployment.exposeViaService();
```

Do not rebuild Deployment, Service, ConfigMap, HPA, Secret, or other supported Kubernetes models by
hand when cdk8s-plus already exposes an appropriate construct.

## 2. Use object manifests only as a focused fallback

For a CRD without an upstream construct:

```typescript
chart.addManifest(
  {
    apiVersion: 'example.io/v1',
    kind: 'Widget',
    metadata: { name: 'payments' },
    spec: { mode: 'safe' },
  },
  'Widget',
);
```

Keep the fallback small. If the same custom schema is used repeatedly, consider a focused typed
abstraction instead of copying untyped objects throughout the codebase.

## 3. Avoid raw YAML in new code

These APIs are compatibility paths:

```text
addManifest(yamlString, id)
addTemplateManifest(yamlString, id)
```

The raw-string overload and `addTemplateManifest()` are deprecated. Existing consumers can migrate
gradually, but new examples should not promote them.

## 4. Use ValuesRef for `.Values`

```typescript
interface Values {
  image: { tag: string };
  replicas: number;
}

const v = valuesRef<Values>();

v.image.tag.quote();
v.replicas.gt(1);
```

Do not hand-write `.Values.foo.bar` when the same expression is directly supported by ValuesRef.

If a key collides with a ValuesRef method or Helm helper, use `at()`:

```typescript
v.settings.at('default');
v.at('release').name;
```

## 5. Respect the boundary between Kubernetes typing and Helm typing

cdk8s-plus types Kubernetes resources. ValuesRef types Helm references. They solve different
problems.

If a third-party typed construct requires a concrete value, do not use `as any` to force a Helm
proxy into it. Prefer one of these options:

1. use a supported construct/token mechanism if available;
2. model only the templated resource through a focused object-form fallback;
3. create a reusable typed Timonel abstraction if the pattern repeats.

## 6. Validate rendered output

A TypeScript build is not enough for a Helm feature. Validate the chart that users will consume:

```bash
helm lint ./dist/my-chart
helm template test ./dist/my-chart
```

For environment files:

```bash
helm template test ./dist/my-chart \
  -f ./dist/my-chart/values-production.yaml
```

When testing Timonel itself, assertions should cover synthesized templates rather than only checking
that a JavaScript object was created.

## 7. Keep construct IDs stable

Logical construct IDs become template filenames where practical. Choose IDs that remain meaningful
across refactors:

```typescript
new kplus.ConfigMap(chart.getChart(), 'ApplicationConfig', {
  metadata: { name: 'payments-config' },
});
```

A stable ID produces easier-to-review chart diffs than generated or index-based names.

## 8. Keep values schemas explicit

```typescript
interface AppValues {
  environment: 'development' | 'staging' | 'production';
  image: {
    repository: string;
    tag: string;
  };
  autoscaling: {
    enabled: boolean;
    minReplicas: number;
    maxReplicas: number;
  };
}
```

Avoid `Record<string, any>` for public values contracts. The benefit of ValuesRef depends on the
quality of the generic type you supply.

## 9. Do not put secrets into generated values by default

A Helm values file is not a secret store. Prefer Kubernetes Secret references, an external secret
controller, or your platform's secret delivery mechanism.

Timonel's environment-variable loader can generate `secretKeyRef` entries, but it does not fetch
secrets from Vault, AWS Secrets Manager, or another provider by itself.

## 10. Use precise image versions

Avoid mutable tags such as `latest` in production examples. Timonel's security utilities can reject
known unsafe tags when you explicitly validate them.

Prefer semantic versions, immutable hashes, or another deployment-specific immutable identifier.

## 11. Keep policy plugins deterministic

Policy plugins should:

- return violations rather than terminating the process;
- avoid changing the manifest under validation;
- use bounded timeouts for external work;
- avoid logging secrets or full sensitive manifests;
- document whether plugin failures are blocking or gracefully degraded.

## 12. Treat the CLI as convenience, not the API contract

Use `pnpm exec tl` for reproducible local CLI execution. The library API remains the canonical way
to build charts programmatically.

A scaffold is a starting point. You can replace compatibility-oriented generated manifests with
native cdk8s-plus resources as the application evolves.

## 13. Test supported Node versions

Timonel currently supports:

```text
^22.22.2 || ^24.15.0 || >=26.0.0
```

Repository CI exercises Node 22.22.2, 24.15.0, and 26. Compatibility-sensitive contributions should
not be validated on only one local Node version.

## 14. Follow SemVer and deprecation

- compatible fixes are patch changes;
- backward-compatible public capabilities are minor changes;
- incompatible removals belong in a major release.

Deprecate public APIs before removing them when consumers may already depend on the old behavior.

## 15. Keep release credentials out of the repository

Timonel publishes through npm Trusted Publishing/OIDC. The repository should not reintroduce a
long-lived npm token into the publishing workflow.

See [Release and Versioning](Release-and-Versioning).
