const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const plannerUrl = pathToFileURL(resolve(__dirname, '..', 'index.html')).href;
const planKey = 'study-planner.v1';
const themeKey = 'study-planner.theme';

async function openPlanner(page) {
  await page.goto(plannerUrl);
}

async function addCourse(page, name) {
  await page.getByLabel('Ders adı', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Ders ekle' }).click();
}

async function addTask(page, title, { dueDate, priority } = {}) {
  await page.getByLabel('Görev adı', { exact: true }).fill(title);
  if (dueDate) {
    await page.getByLabel('Son tarih', { exact: true }).fill(dueDate);
  }
  if (priority) {
    await page.getByLabel('Öncelik', { exact: true }).selectOption(priority);
  }
  await page.getByRole('button', { name: 'Görev ekle' }).click();
}

module.exports = { openPlanner, addCourse, addTask, planKey, themeKey };
