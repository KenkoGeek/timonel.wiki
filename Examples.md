# Examples

These examples follow Timonel's typed-first resource model.

## Typed Deployment, Service, HPA, and ConfigMap

```typescript
import * as kplus from 'cdk8s-plus-33';
import { Rutter } from 'timonel';

const chart = new Rutter({
  meta: {
    name: 'catalog',
    version: '1.0.0',
  },
});

const deployment = new kplus.Deployment(chart.getChart(), 'Catalog', {
  metadata: { name: 'catalog' },
  containers: [
    {
      name: 'catalog',
      image: 'ghcr.io/example/catalog:1.0.0',
      portNumber: 8080,
      resources: {
        cpu: { request: kplus.Cpu.millis(100) },
      },
    },
  ],
});

deployment.exposeViaService();

new kplus.HorizontalPodAutoscaler(chart.getChart(), 'CatalogHpa', {
  target: deployment,
  minReplicas: 2,
  maxReplicas: 10,
});

new kplus.ConfigMap(chart.getChart(), 'CatalogConfig', {
  metadata: { name: 'catalog-config' },
  data: {
    LOG_LEVEL: 'info',
  },
});

await chart.write('./dist/catalog');
```

## Environment-specific values files

```typescript
const chart = new Rutter({
  meta: { name: 'catalog', version: '1.0.0' },
  defaultValues: {
    environment: 'development',
    replicas: 1,
  },
  envValues: {
    staging: {
      environment: 'staging',
      replicas: 2,
    },
    production: {
      environment: 'production',
      replicas: 4,
    },
  },
});
```

This writes:

```text
values.yaml
values-staging.yaml
values-production.yaml
```

## Typed Helm values

```typescript
import { valuesRef } from 'timonel';

interface Values {
  image: {
    repository: string;
    tag: string;
  };
  feature: {
    enabled: boolean;
  };
}

const v = valuesRef<Values>();

const imageTag = v.image.tag.quote();
const enabled = v.feature.enabled.eq(true);
```

Use these proxies inside structures serialized by Timonel. See
[Type-Safe Helm Helpers](Helm-Helpers-System) for ranges, `with`, conditions, and reserved keys.

## Custom resource fallback

```typescript
chart.addManifest(
  {
    apiVersion: 'monitoring.coreos.com/v1',
    kind: 'ServiceMonitor',
    metadata: {
      name: 'catalog',
    },
    spec: {
      selector: {
        matchLabels: {
          app: 'catalog',
        },
      },
      endpoints: [{ port: 'http' }],
    },
  },
  'CatalogServiceMonitor',
);
```

This is an appropriate object-form fallback when you deliberately do not use a generated/imported
typed CRD library.

## Existing cdk8s App

```typescript
import { App } from 'cdk8s';
import * as kplus from 'cdk8s-plus-33';
import { Rutter } from 'timonel';

const app = new App();
const chart = new Rutter({
  scope: app,
  meta: { name: 'shared-tree', version: '1.0.0' },
});

new kplus.ConfigMap(chart.getChart(), 'Config', {
  metadata: { name: 'shared-tree' },
});

await chart.write('./dist/shared-tree');
```

## Policy validation

```typescript
import { PolicyEngine, Rutter } from 'timonel';

const policyEngine = new PolicyEngine({
  timeout: 5000,
  parallel: true,
});

await policyEngine.use(myPolicyPlugin);

const chart = new Rutter({
  meta: { name: 'validated', version: '1.0.0' },
  policyEngine,
});
```

If the plugin reports blocking violations, `await chart.write(...)` fails before the chart is
written.

## Umbrella chart

```typescript
import * as kplus from 'cdk8s-plus-33';
import { Rutter, UmbrellaRutter } from 'timonel';

function serviceChart(name: string): Rutter {
  const chart = new Rutter({
    meta: { name, version: '1.0.0' },
  });

  new kplus.ConfigMap(chart.getChart(), 'Config', {
    metadata: { name: `${name}-config` },
  });

  return chart;
}

const umbrella = new UmbrellaRutter({
  meta: {
    name: 'commerce',
    version: '1.0.0',
  },
  subcharts: [
    { name: 'catalog', version: '1.0.0', rutter: serviceChart('catalog') },
    { name: 'orders', version: '1.0.0', rutter: serviceChart('orders') },
  ],
});

await umbrella.write('./dist/commerce');
```

See [Umbrella Chart Examples](Examples-Umbrella-Charts) for the generated layout.

## Validate every example as Helm

```bash
helm lint ./dist/catalog
helm template catalog ./dist/catalog
```

Timonel's product output is the generated Helm chart, so rendering validation should be part of the
workflow rather than an afterthought.
