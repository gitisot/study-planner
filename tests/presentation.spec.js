const { expect, test } = require('@playwright/test');
const { openPlanner, addCourse, addTask } = require('./planner-page');

test('toggles the theme with accessible state and restores it after reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openPlanner(page);
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: 'Karanlık mod' });
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAttribute('title', 'Karanlık moda geç');

  await toggle.press('Space');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAttribute('title', 'Açık moda geç');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');

  await toggle.click();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

for (const reducedMotion of ['reduce', 'no-preference']) {
  test(`updates progress for the ${reducedMotion} motion preference`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await openPlanner(page);
    await addCourse(page, 'Biyoloji');
    await addTask(page, 'Notları oku');

    const immediatePercent = await page.getByRole('checkbox').evaluate((checkbox) => {
      checkbox.click();
      return document.querySelector('#progress-percent').textContent;
    });
    expect(immediatePercent).toBe(reducedMotion === 'reduce' ? '%100' : '%0');
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    await expect(page.getByRole('progressbar')).toHaveCSS('--progress', '100%');
    await expect(page.getByText('%100', { exact: true })).toBeVisible();
  });
}

test('keeps stacked panels and long entries within a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openPlanner(page);
  const course = 'UzunDers'.repeat(7);
  const title = 'Çalışma'.repeat(20);
  await addCourse(page, course);
  await addTask(page, title);

  const courses = page.getByRole('region', { name: 'Dersler' });
  const tasks = page.getByRole('region', { name: 'Görevler' });
  await expect(courses.getByText(course, { exact: true })).toBeVisible();
  await expect(tasks.getByText(title, { exact: true })).toBeVisible();
  const courseBounds = await courses.boundingBox();
  const taskBounds = await tasks.boundingBox();
  expect(taskBounds.y).toBeGreaterThanOrEqual(courseBounds.y + courseBounds.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole('checkbox').check();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
});
