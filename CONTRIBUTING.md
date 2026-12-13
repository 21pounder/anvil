# Contributing to Anvil

We welcome focused changes that improve Anvil's reliability and developer experience.

- Fix bugs in the CLI, terminal UI, agent loop, or session handling.
- Improve Windows, macOS, or Linux compatibility.
- Improve model streaming, tool-call handling, or context management. Include measurements for performance claims.
- Improve LSP, MCP, or provider compatibility.
- Improve documentation, examples, or regression coverage.

Discuss major UI changes and core features in an issue before implementing them. If you want to work on an existing issue, leave a comment so contributors can coordinate.

## Providers and language servers

Try Anvil's custom gateway configuration for OpenAI-compatible providers. For missing or incorrect model metadata, check [models.dev](https://github.com/anomalyco/models.dev). Open an Anvil issue when a provider needs different request, streaming, or tool-call behavior.

Configure language servers in `~/.anvil/lsp.json` or `.anvil/lsp.json`. For a configuration example or compatibility fix, include the server version, startup command, and the language features you verified. See the [README](./v2/README.md) for configuration paths.

## Development

Use Node.js 22 or newer with npm. Start from `main` and run development commands from `v2/`.

```bash
git clone https://github.com/21pounder/anvil.git
cd anvil
git switch main
git switch -c fix/example
cd v2
npm ci
npm run dev
```

Connecting to a live model requires a provider API key. The Vitest suite can run without one.

| Area | Location |
| --- | --- |
| CLI and terminal UI | `src/index.ts`, `src/cli/`, `src/tui/` |
| Agent execution and sessions | `src/agent/`, `src/session/` |
| Model requests and accounts | `src/client/`, `src/config/` |
| Tools and integrations | `src/tools/`, `src/permissions/`, `src/lsp/`, `src/mcp/` |
| Benchmarks | `evals/` |

### Verification

For code changes, run these commands from `v2/`.

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Add or update a regression test when behavior changes. Pass a test file path after `npm test --` for a focused run. For interactive changes, also test the affected flow in a terminal. For benchmark results, record the model, task set, run count, and comparison conditions.

## Pull requests

- Target `main` and keep each PR focused on one change.
- Briefly explain the problem, the change, and how you verified it. Link a relevant issue if one exists. Use `Fixes #123` when the PR resolves it.
- Include before-and-after screenshots or a short recording for visible UI changes.
- Use a title in the form `type(scope): summary`. The scope is optional. Examples include `fix(tui): restore cursor after interrupt` and `docs: clarify LSP setup`.

## Issues

Search [existing issues](https://github.com/21pounder/anvil/issues) first. For a bug, provide the Anvil and Node.js versions, OS and terminal, minimal reproduction steps, and expected and actual behavior. For a feature request, describe the workflow and where you get stuck. Remove credentials and private data from any output you share.

Follow the [code of conduct](./v2/CODE_OF_CONDUCT.md). Report vulnerabilities privately using the [security policy](./SECURITY.md).
