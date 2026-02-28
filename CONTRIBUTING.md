# Contributing to OpenInvoice

Thanks for contributing.

## Branching

- Create a feature branch from `main`
- Use a clear name: `feat/...`, `fix/...`, `docs/...`, `chore/...`

## Commit Style

Use conventional style when possible:

- `feat: ...`
- `fix: ...`
- `docs: ...`
- `refactor: ...`
- `test: ...`

## Pull Requests

Before opening PR:

1. Ensure app builds:

```bash
npm run build
```

2. Verify key flows manually:

- customer create/edit
- invoice draft/issue/pay
- pdf preview/download
- mobile layout

3. Include in PR description:

- what changed
- why it changed
- screenshots (if UI changes)
- any migration or env impacts

## Coding Guidelines

- Keep changes scoped and minimal
- Prefer feature modules (`frontend/src/features/*`)
- Keep business logic in backend services
- Avoid adding dependencies unless justified

## Areas Needing Contributions

- Authentication
- Google sign-in
- MinIO integration
- Real email provider integration
- E-invoice creation
- Tests
- Documentation and examples

## Reporting Bugs

Open an issue with:

- reproducible steps
- expected vs actual behavior
- environment (browser, OS, device)
- logs/screenshots if available
