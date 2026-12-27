# HomeCircle

[HomeCircleCore](HomeCircleCore/README.md) contains the deployable backend. [HomeCircleCoreBenchmark](HomeCircleCoreBenchmark/README.md) contains the benchmark checkout. Both projects use Node.js 24 and Yarn 4 and have their own lockfile, environment template, and Terraform configuration.

From the repository root, install dependencies and run tests for either project.

```sh
yarn --cwd HomeCircleCore install --immutable
yarn --cwd HomeCircleCore test --ci --runInBand
yarn --cwd HomeCircleCoreBenchmark install --immutable
yarn --cwd HomeCircleCoreBenchmark test --ci --runInBand
```

Run the projects’ default Docker Compose stacks one at a time. They share local ports and container names.

GitHub Actions validates changes to both projects. Development and release deployments use HomeCircleCore.

See [AGENTS.md](AGENTS.md) for the shared development workflow.
