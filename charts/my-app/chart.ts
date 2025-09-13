import { Rutter } from 'timonel';
import { valuesRef, helm } from 'timonel/lib/helm';

// Define chart metadata and default/env values
const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '0.1.0',
    description: 'Example Helm chart generated with timonel + cdk8s',
    appVersion: '1.0.0',
  },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 1,
    service: { port: 80 },
    ingress: { enabled: false, host: 'example.com', className: 'nginx' },
  },
  envValues: {
    dev: { replicas: 1 },
    prod: { replicas: 3 },
  },
});

// Use Helm placeholders in strings passed to cdk8s constructs
rutter.addDeployment({
  name: 'my-app-deployment',
  image: String(valuesRef('image.repository')) + ':' + String(valuesRef('image.tag')),
  replicas: valuesRef('replicas'),
  containerPort: 80,
  env: {
    APP_NAME: 'my-app',
    RELEASE: helm.releaseName,
  },
});

rutter.addService({
  name: 'my-app-service',
  ports: [{ port: valuesRef('service.port'), targetPort: 80 }],
  type: 'ClusterIP',
  selector: { app: 'my-app' },
});

// Optional ingress with advanced path routing and TLS support
// Helm conditionals can be embedded as comments; template users can wrap templates with if blocks
// Here we just generate an ingress; for real conditional generation you could split assets yourself.
rutter.addIngress({
  name: 'my-app-ingress',
  ingressClassName: String(valuesRef('ingress.className')),
  rules: [{
    host: String(valuesRef('ingress.host')),
    paths: [{
      path: '/',
      pathType: 'Prefix',
      backend: {
        service: {
          name: 'my-app',
          port: { number: valuesRef('service.port') },
        },
      },
    }],
  }],
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
