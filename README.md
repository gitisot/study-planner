# Study Planner

[![CI](https://github.com/gitisot/study-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/gitisot/study-planner/actions/workflows/ci.yml)

[Türkçe kullanım kılavuzu](README.tr.md)

Study Planner is a Turkish-language web app for organizing courses and tracking study tasks. It uses HTML, CSS, and JavaScript and runs without an internet connection or installation.

## Getting started

1. Open the `study-planner` folder and double-click `index.html` to open it in your browser.
2. Enter a course name in **Dersler** (Courses) and select **Ders ekle** (Add course).
3. In **Görevler** (Tasks), choose a course and enter a task name. You can also set **Son tarih** (Due date) and **Öncelik** (Priority). Select **Görev ekle** (Add task).

## Managing your plan

- Select **Düzenle** (Edit) next to a course or task. Select **Kaydet** (Save) to apply your changes or **Vazgeç** (Cancel) to discard them.
- You can change a task's course, name, due date, or priority. Available priorities are low, medium, and high.
- Renaming a course keeps its tasks attached. Select **Sil** (Delete) to remove a task or a course. If a course has tasks, the app shows how many it will remove and asks for confirmation.
- Check a task's box to mark it complete. Uncheck it to mark it incomplete. The progress ring and percentage show the share of completed tasks across all courses. Both animate for about one second when the percentage changes. If your browser detects a reduced-motion preference, such as a device accessibility setting, the values update immediately.

## Saved data

The app saves your plan in your browser when local storage is available. When you open `index.html` directly, support for saving data for local files depends on your browser and its settings. To find a saved plan, open the same copy of `index.html` using the same browser and profile. Clearing site data may erase the plan.

Tasks saved in an earlier version keep their original details and completion status. You can add a due date or priority by editing a task.

## Project files

- `index.html` contains the page, forms, and list templates.
- `styles.css` defines the appearance and adapts the layout to narrower screens.
- `script.js` handles editing, saving, and progress updates.

## Development

Install Node.js 24 and run the following commands from the repository root to test the app in Chromium.

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

On Linux, use `npx playwright install --with-deps --only-shell chromium` to install browser system dependencies as well.

See the [contribution guide](CONTRIBUTING.md) for submitting issues and pull requests.

## Security

Report vulnerabilities privately through GitHub. See the [security policy](SECURITY.md) for reporting instructions.

## License

Study Planner is available under the [MIT License](LICENSE). The separately installed Playwright npm packages use Apache-2.0, and the browser tools retain their own license notices.
