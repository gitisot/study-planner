# Contributing to Study Planner

## Report an issue

- Search existing issues before opening a new one.
- For a bug, include the steps to reproduce it, what you expected, what happened, and your browser and operating system. Say whether you opened `index.html` directly or served the files locally.
- For a feature request, describe the problem you are trying to solve and who would benefit. Open an issue before starting a broad redesign or adding a runtime dependency.
- Use sample study plans in reports, tests, and screenshots. Remove personal data and credentials from anything you share. Contact a maintainer privately about security or privacy issues.

## Set up and test locally

Fork the repository, clone your fork, and create a branch from `main`. Open `index.html` in your browser to try the app. Install Node.js 24 for the automated tests.

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

On Linux, use `npx playwright install --with-deps --only-shell chromium` to install browser system dependencies as well. For a headed run, install the full Chromium bundle with `npx playwright install chromium`, then run `npm test -- --headed`.

## Submit a pull request

1. Keep each pull request focused on one change. Follow the existing HTML, CSS, and JavaScript conventions and keep visible interface text in Turkish.
2. Preserve offline use and compatibility with existing saved plans. Use synthetic test data and add or update a Playwright test for behavior changes when possible.
3. Run `npm test` and try the affected workflow in the browser. For UI changes, also check a narrow viewport and both themes.
4. Open the pull request against `main`. Explain the motivation, summarize the change and verification, link the related issue, and include screenshots for visible changes. Address review feedback and check that CI passes.

Keep discussion respectful and focused on the work. Submit only material you have permission to share and identify any third-party assets or code with their source and license. Ask the repository owner about reuse rights if the repository has no license.
