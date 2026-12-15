const { expect, test } = require('@playwright/test');
const { openPlanner, addCourse, addTask, planKey, themeKey } = require('./planner-page');

async function seedPlan(page, savedPlan) {
  await page.addInitScript(({ key, value }) => {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, value);
    }
  }, { key: planKey, value: savedPlan });
  await openPlanner(page);
}

test('restores plan details and completion after a reload', async ({ page }) => {
  await openPlanner(page);
  await addCourse(page, 'Matematik');
  await addTask(page, 'Problem çöz', { dueDate: '2040-02-29', priority: 'high' });
  await page.getByRole('checkbox').check();

  await page.reload();

  await expect(page.getByRole('button', { name: 'Matematik dersini düzenle' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /Problem çöz/ })).toBeChecked();
  await expect(page.locator('#tasks time')).toHaveAttribute('datetime', '2040-02-29');
  await expect(page.getByText('Öncelik: Yüksek')).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  await expect(page.getByText('%100', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Problem çöz görevini sil (Matematik)' }).click();
  await page.reload();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

test('loads and updates a legacy task without a due date or priority', async ({ page }) => {
  await seedPlan(page, JSON.stringify({
    courses: ['Tarih'],
    tasks: [{ title: 'Özet çıkar', course: 'Tarih', completed: true }],
  }));

  await expect(page.getByRole('checkbox', { name: /Özet çıkar/ })).toBeChecked();
  await expect(page.locator('#tasks .task-meta')).toBeHidden();
  await page.getByRole('button', { name: 'Özet çıkar görevini düzenle (Tarih)' }).click();
  const date = page.getByLabel('Son tarih', { exact: true });
  const priority = page.getByLabel('Öncelik', { exact: true });
  await expect(date).toHaveValue('');
  await expect(priority).toHaveValue('');
  await date.fill('2040-01-05');
  await priority.selectOption('medium');
  await page.getByRole('button', { name: 'Kaydet' }).click();

  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Özet çıkar/ })).toBeChecked();
  await expect(page.locator('#tasks time')).toHaveAttribute('datetime', '2040-01-05');
  await expect(page.getByText('Öncelik: Orta')).toBeVisible();
});

const malformedPlans = [
  { description: 'malformed JSON', value: '{invalid json' },
  {
    description: 'a task linked to an unknown course',
    value: JSON.stringify({
      courses: ['Matematik'],
      tasks: [{ title: 'Konu tekrarı', course: 'Fizik', completed: false }],
    }),
  },
];

for (const { description, value } of malformedPlans) {
  test(`keeps the original stored value when loading ${description}`, async ({ page }) => {
    await seedPlan(page, value);

    await expect(page.getByRole('alert')).toContainText('Kayıtlı plan açılamadı.');
    await expect(page.getByText('Henüz ders eklenmedi.')).toBeVisible();
    await addCourse(page, 'Geometri');
    await addTask(page, 'Alıştırma yap');
    await expect(page.getByRole('checkbox', { name: /Alıştırma yap/ })).toBeVisible();
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await page.evaluate((key) => localStorage.getItem(key), planKey)).toBe(value);
  });
}

test('keeps planning and theme controls usable when local storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage is disabled for this test', 'SecurityError');
      },
    });
  });
  await openPlanner(page);

  await expect(page.getByRole('alert')).toContainText('Kayıtlı plan açılamadı.');
  await addCourse(page, 'Fizik');
  await addTask(page, 'Deney yap');
  await expect(page.getByRole('checkbox', { name: /Deney yap/ })).toBeVisible();
  await page.getByRole('button', { name: 'Karanlık mod' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('shows a write failure and saves in-memory changes on the next successful write', async ({ page }) => {
  await page.addInitScript((key) => {
    const setItem = Storage.prototype.setItem;
    let failNextPlanWrite = true;
    Storage.prototype.setItem = function (entry, value) {
      if (entry === key && failNextPlanWrite) {
        failNextPlanWrite = false;
        throw new DOMException('Storage quota reached for this test', 'QuotaExceededError');
      }
      return setItem.call(this, entry, value);
    };
  }, planKey);
  await openPlanner(page);

  await addCourse(page, 'Kimya');
  await expect(page.getByRole('alert')).toContainText('Plan tarayıcıya kaydedilemedi.');
  expect(await page.evaluate((key) => localStorage.getItem(key), planKey)).toBeNull();

  await addTask(page, 'Deney hazırla');
  await expect(page.getByRole('alert')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Deney hazırla/ })).toBeVisible();
});

test('runs offline and stores only the plan and theme locally while rendering input as text', async ({ context, page }) => {
  const networkRequests = [];
  const pageErrors = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) {
      networkRequests.push(request.url());
    }
  });
  page.on('websocket', (socket) => networkRequests.push(socket.url()));
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await context.setOffline(true);
  await openPlanner(page);

  const course = '<strong>Örnek ders</strong>';
  const title = '<em>Örnek görev</em>';
  await addCourse(page, course);
  await addTask(page, title);
  await page.getByRole('button', { name: 'Karanlık mod' }).click();
  await page.reload();

  await expect(page.locator('#courses').getByText(course, { exact: true })).toBeVisible();
  await expect(page.locator('#tasks').getByText(title, { exact: true })).toBeVisible();
  await expect(page.locator('#courses strong, #tasks em')).toHaveCount(0);
  const storage = await page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
  expect(storage.session).toEqual({});
  expect(Object.keys(storage.local).sort()).toEqual([themeKey, planKey].sort());
  expect(storage.local[themeKey]).toBe('dark');
  expect(JSON.parse(storage.local[planKey])).toEqual({
    courses: [course],
    tasks: [{ title, course, dueDate: '', priority: '', completed: false }],
  });
  expect(await context.cookies()).toEqual([]);
  expect(networkRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});
