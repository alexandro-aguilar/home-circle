# HomeCircle development workflow

## Repository layout

- `HomeCircleCore/` contains the HomeCircle backend and deployable infrastructure.
- `HomeCircleCoreBenchmark/` contains the benchmark checkout. Its source, tests, dependencies, and Terraform configuration belong to that project.
- Run project commands from the relevant directory. Use the closest `AGENTS.md` for project-specific guidance.

## Git isolation

- Use a dedicated Git worktree and an `agent/<task-slug>` branch per task. Reuse a task worktree already provisioned by the user or the agent runtime.
- Start from the user-specified base or the current integration branch tip when no base is specified. For example, run `git worktree add -b agent/<task-slug> <worktree-path> main` from the main checkout, then do all task work and checks from the new worktree.
- Keep the shared checkout, other agents' worktrees, and unrelated changes out of the task. If worktree creation is blocked, report the blocker before editing the shared checkout.
- Review the task diff and report the branch, worktree, and check results at handoff. Push, open a PR, or merge when authorized.

## Implementation and validation

- Read the closest implementation and its tests before editing. Use the existing module boundaries, dependency injection, middleware, error responses, and test patterns. See the architecture notes in the relevant project’s `CLAUDE.md`.
- For every new HTTP endpoint, follow the [endpoint skill](skills/develop-endpoint/SKILL.md), add Jest unit tests, and add the operation to the OpenAPI contract in the project’s `docs/04-api/openapi/` directory in the same change. Update the contract and affected tests when changing an existing endpoint's public behavior.
- For TypeScript changes, run `yarn lint` and `yarn test --ci --runInBand`.
- For Terraform changes, run `terraform -chdir=terraform fmt -check -recursive`, `(cd terraform && tflint --recursive)`, and `yarn infra:validate`. Run both sets of checks when both areas change, and run checks in each affected project.
- Fix failures caused by the task and report any failed or blocked checks. On PRs that add endpoints, verify that the unit tests cover the new behavior and that the OpenAPI operation matches the implementation.
