# QUYPTICK

Daily British mini cryptic crossword.

[Private playtest](https://quyptick-editorial-preview-mci-26.markymid.chatgpt.site) · [Release dashboard](docs/RELEASE.md) · [Audit](docs/audit.md) · [Benchmark and costs](docs/research.md) · [Setter and release instructions](docs/OPERATIONS.md)

- `app/` contains the game and historical puzzles. Pushing changes here to main triggers the [Pages workflow](.github/workflows/deploy-pages.yml).
- `cryptic-setter/v2/` contains the editorial workbench, playtest content, offline compiler and release checks. Authorised daily publication is separate from preview generation.
- The legacy TypeScript setter remains available for development. Assembly proposals go to local staging.

Split out of the `SUM---LOK` repo with its full commit history.
