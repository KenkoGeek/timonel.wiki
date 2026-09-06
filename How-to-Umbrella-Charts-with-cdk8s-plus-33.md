# How-to: Umbrella Charts with cdk8s-plus-33

This guide builds an umbrella chart while keeping every Kubernetes workload as a native
`cdk8s-plus-33` construct.

## Prerequisites

```bash
pnpm add timonel cdk8s cdk8s-plus-33 constructs
```

Use a Timonel-supported Node.js version:

```text
^22.22.2 || ^24.15.0 || >=26.0.0
```

## 1. Create a reusable service chart factory

```typescript
import * as kplus from 'cdk8s-plus-33';
import { Rutter } from 'timonel';

interface ServiceOptions {
  name: string;
  image: string;
  port: number;
  minReplicas?: number;
  maxReplicas?: number;
}

export function createService(options: ServiceOptions): Rutter {
  const chart = new Rutter({
    meta: {
      name: options.name,
      version: '1.0.0',
    },
  });

  const deployment = new kplus.Deployment(
    chart.getChart(),
    'Application',
    {
      metadata: { name: options.name },
      containers: [
        {
          name: options.name,
          image: options.image,
          portNumber: options.port,
          resources: {
            cpu: { request: kplus.Cpu.millis(100) },
          },
        },
      ],
    },
  );

  deployment.exposeViaService({
    name: options.name,
  });

  if (options.maxReplicas) {
    new kplus.HorizontalPodAutoscaler(chart.getChart(), 'Autoscaler', {
      target: deployment,
      minReplicas: options.minReplicas ?? 1,
      maxReplicas: options.maxReplicas,
    });
  }

  return chart;
}
```

No raw Kubernetes YAML is necessary.

## 2. Create the subcharts

```typescript
const frontend = createService({
  name: 'frontend',
  image: 'ghcr.io/example/frontend:1.0.0',
  port: 8080,
  minReplicas: 2,
  maxReplicas: 10,
});

const backend = createService({
  name: 'backend',
  image: 'ghcr.io/example/backend:1.0.0',
  port: 3000,
  minReplicas: 2,
  maxReplicas: 10,
});
```

Each `Rutter` owns a normal cdk8s chart and can be tested by itself.

## 3. Add subchart-specific configuration

```typescript
new kplus.ConfigMap(frontend.getChart(), 'RuntimeConfig', {
  metadata: { name: 'frontend-runtime' },
  data: {
    API_BASE_URL: 'http://backend:3000',
  },
});

new kplus.ConfigMap(backend.getChart(), 'RuntimeConfig', {
  metadata: { name: 'backend-runtime' },
  data: {
    LOG_LEVEL: 'info',
  },
});
```

When a standard typed construct exists, keep using it instead of switching the subchart to object
manifests.

## 4. Build the umbrella

```typescript
import { UmbrellaRutter } from 'timonel';

const umbrella = new UmbrellaRutter({
  meta: {
    name: 'commerce',
    version: '1.0.0',
    description: 'Frontend and backend',
  },
  subcharts: [
    {
      name: 'frontend',
      version: '1.0.0',
      rutter: frontend,
    },
    {
      name: 'backend',
      version: '1.0.0',
      rutter: backend,
    },
  ],
});

await umbrella.write('./dist/commerce');
```

## 5. Add a CRD only where needed

Suppose the backend needs a third-party `ServiceMonitor` and you do not have a generated typed CRD
library available. Keep the fallback isolated:

```typescript
backend.addManifest(
  {
    apiVersion: 'monitoring.coreos.com/v1',
    kind: 'ServiceMonitor',
    metadata: {
      name: 'backend',
    },
    spec: {
      selector: {
        matchLabels: {
          app: 'backend',
        },
      },
      endpoints: [{ port: 'http' }],
    },
  },
  'ServiceMonitor',
);
```

The rest of the subchart remains typed.

## 6. Parent values

```typescript
const umbrella = new UmbrellaRutter({
  meta: {
    name: 'commerce',
    version: '1.0.0',
  },
  subcharts,
  defaultValues: {
    frontend: {
      enabled: true,
    },
    backend: {
      enabled: true,
    },
  },
});
```

Keep parent values for dependency-level controls and genuinely shared settings. Subchart-specific
application values should normally live with the subchart.

## 7. Conditional dependency

```typescript
{
  name: 'observability',
  version: '1.0.0',
  rutter: observability,
  condition: 'observability.enabled',
}
```

Then define `observability.enabled` in the parent values.

## 8. Validate output

```bash
helm lint ./dist/commerce
helm template commerce ./dist/commerce
```

Also lint subcharts independently during development:

```bash
helm lint ./dist/commerce/charts/frontend
helm lint ./dist/commerce/charts/backend
```

## 9. When to use CLI umbrella mode

Use CLI scaffolding if you want Timonel to create and maintain the project layout:

```bash
pnpm exec tl umbrella init commerce
```

Use `UmbrellaRutter` directly when you already have TypeScript application structure or want the
least amount of generated code.

## 10. Production checklist

- use immutable application images;
- define requests/limits appropriate to each workload;
- keep credentials in Kubernetes Secrets/external secret delivery;
- validate network and RBAC policy separately;
- test parent and subchart upgrades;
- render real production values before release;
- use typed constructs rather than expanding raw manifest usage over time.
