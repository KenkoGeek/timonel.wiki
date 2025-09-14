# Helm Helpers Utilities (`utils/helmHelpers.ts`)

The `utils/helmHelpers.ts` file provides a set of utilities for generating and managing Helm chart helper templates. These helpers are essential for creating reusable and maintainable Helm charts.

## Interface `HelperDefinition`

This interface defines the structure for a Helm helper template.

- `name: string;`
    The name of the helper, which will be used to define and include the template in other Helm files.

- `template: string;`
    The content of the helper template.

## Standard Helpers (`STANDARD_HELPERS`)

A collection of `HelperDefinition` objects that provide standard Helm chart helpers, following best practices.

- `chart.name`: Generates the chart name, allowing for an override from `values.yaml`.
- `chart.fullname`: Generates the full release name, combining the release and chart names.
- `chart.chart`: Generates a string representing the chart name and version.
- `chart.labels`: Generates a standard set of labels for Kubernetes resources, including chart information and managed-by labels.
- `chart.selectorLabels`: Generates a standard set of selector labels for Kubernetes resources.

## AWS-Specific Helpers (`AWS_HELPERS`)

A collection of `HelperDefinition` objects for AWS-specific configurations.

- `aws.region`: Retrieves the AWS region from `values.yaml`, defaulting to `us-east-1`.
- `aws.accountId`: Retrieves the AWS account ID from `values.yaml`.
- `aws.irsaRoleArn`: Constructs the ARN for an IAM Role for Service Accounts (IRSA).
- `aws.ecrRepository`: Constructs the URL for an ECR repository.

## Functions

- `formatHelpers(helpers: HelperDefinition[]): string`
    Takes an array of `HelperDefinition` objects and formats them into a string that can be used as the content of a `_helpers.tpl` file.

- `getDefaultHelpers(cloudProvider?: 'aws'): HelperDefinition[]`
    Returns a combined array of `STANDARD_HELPERS` and, if the `cloudProvider` is `'aws'`, the `AWS_HELPERS`.

- `generateHelpersTemplate(cloudProvider?: 'aws', customHelpers?: HelperDefinition[]): string`
    Generates the complete content for a `_helpers.tpl` file by combining the default helpers for the specified `cloudProvider` with any provided `customHelpers`.
