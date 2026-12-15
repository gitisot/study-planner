const { expect, test } = require('@playwright/test');
const { openPlanner, addCourse, addTask } = require('./planner-page');

test.beforeEach(async ({ page }) => {
  await openPlanner(page);
});

test('starts empty and enables tasks when the first course is added', async ({ page }) => {
  await expect(page.getByText('Henüz ders eklenmedi.')).toBeVisible();
  await expect(page.getByText('Görev eklemek için önce bir ders ekle.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Görev ekle' })).toBeDisabled();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

  await addCourse(page, '  Matematik  ');

  await expect(page.getByRole('button', { name: 'Matematik dersini düzenle' })).toBeVisible();
  await expect(page.getByLabel('Ders', { exact: true })).toHaveValue('Matematik');
  await expect(page.getByRole('button', { name: 'Görev ekle' })).toBeEnabled();
  await expect(page.getByText('Görev eklemek için önce bir ders ekle.')).toBeHidden();
});

test('rejects whitespace and Turkish case-insensitive duplicate course names', async ({ page }) => {
  const input = page.getByLabel('Ders adı', { exact: true });
  await addCourse(page, '   ');
  await expect(page.getByText('Ders adını yaz.')).toBeVisible();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toBeFocused();

  await addCourse(page, 'İstatistik');
  await addCourse(page, 'istatistik');
  await expect(page.getByText('Bu ders zaten ekli.')).toBeVisible();
  await expect(page.locator('#courses').getByRole('listitem')).toHaveCount(1);

  await input.fill('Fizik');
  await expect(page.getByText('Bu ders zaten ekli.')).toBeHidden();
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
});

test('cancels a course edit and later renames the course with its tasks and draft intact', async ({ page }) => {
  await addCourse(page, 'Fizik');
  await addTask(page, 'Deney yap');
  await page.getByLabel('Görev adı', { exact: true }).fill('Rapor yaz');
  await addCourse(page, 'Kimya');
  await expect(page.getByLabel('Ders', { exact: true })).toHaveValue('Fizik');

  const edit = page.getByRole('button', { name: 'Fizik dersini düzenle' });
  const courseInput = page.getByLabel('Ders adını düzenle');
  const courseForm = page.locator('#course-form');
  await edit.click();
  await courseInput.fill('Biyoloji');
  await courseForm.getByRole('button', { name: 'Vazgeç' }).click();
  await expect(edit).toBeFocused();
  await expect(page.getByRole('button', { name: 'Deney yap görevini düzenle (Fizik)' })).toBeVisible();

  await edit.click();
  await courseInput.fill('Biyoloji');
  await courseForm.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByRole('button', { name: 'Biyoloji dersini düzenle' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Deney yap görevini düzenle (Biyoloji)' })).toBeVisible();
  await expect(page.getByLabel('Ders', { exact: true })).toHaveValue('Biyoloji');
  await expect(page.getByLabel('Görev adı', { exact: true })).toHaveValue('Rapor yaz');
});

test('validates task titles and due dates and renders optional details', async ({ page }) => {
  await addCourse(page, 'Türkçe');
  const title = page.getByLabel('Görev adı', { exact: true });
  const dueDate = page.getByLabel('Son tarih', { exact: true });
  const submit = page.getByRole('button', { name: 'Görev ekle' });

  await addTask(page, '  ');
  await expect(page.getByText('Görev adını yaz.')).toBeVisible();
  await expect(title).toBeFocused();

  await title.fill('  Kitap oku  ');
  await dueDate.fill('10000-01-01');
  await submit.click();
  await expect(page.getByText('Geçerli bir son tarih gir.')).toBeVisible();
  await expect(dueDate).toHaveAttribute('aria-invalid', 'true');
  await expect(dueDate).toBeFocused();
  await expect(page.getByText('Henüz görev yok', { exact: true })).toBeVisible();

  await dueDate.fill('2040-02-29');
  await page.getByLabel('Öncelik', { exact: true }).selectOption('high');
  await submit.click();
  await expect(page.getByText('Kitap oku', { exact: true })).toBeVisible();
  await expect(page.getByText('Son tarih: 29 Şub 2040')).toHaveAttribute('datetime', '2040-02-29');
  await expect(page.getByText('Öncelik: Yüksek')).toBeVisible();
  await expect(page.getByText('Geçerli bir son tarih gir.')).toBeHidden();
  await expect(title).toBeFocused();
});

test('moves and edits a completed task while canceling edits keeps its details', async ({ page }) => {
  await addCourse(page, 'Fizik');
  await addCourse(page, 'Kimya');
  await addTask(page, 'Deney yap', { dueDate: '2040-02-29', priority: 'medium' });
  await page.getByRole('checkbox').check();

  const taskForm = page.locator('#task-form');
  const course = page.getByLabel('Ders', { exact: true });
  const title = page.getByLabel('Görev adı', { exact: true });
  const dueDate = page.getByLabel('Son tarih', { exact: true });
  const priority = page.getByLabel('Öncelik', { exact: true });
  const edit = page.getByRole('button', { name: 'Deney yap görevini düzenle (Kimya)' });
  await edit.click();
  await expect(course).toHaveValue('Kimya');
  await expect(dueDate).toHaveValue('2040-02-29');
  await expect(priority).toHaveValue('medium');
  await title.fill('Taslak');
  await taskForm.getByRole('button', { name: 'Vazgeç' }).click();
  await expect(edit).toBeFocused();
  await expect(page.getByText('Öncelik: Orta')).toBeVisible();

  await edit.click();
  await course.selectOption('Fizik');
  await title.fill('Notları incele');
  await dueDate.fill('');
  await priority.selectOption('low');
  await taskForm.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByRole('button', { name: 'Notları incele görevini düzenle (Fizik)' })).toBeFocused();
  await expect(page.getByRole('checkbox')).toBeChecked();
  await expect(page.getByText('Öncelik: Düşük')).toBeVisible();
  await expect(page.locator('#tasks time')).toBeHidden();
  const courseRows = page.locator('#courses').getByRole('listitem');
  await expect(courseRows.filter({ hasText: 'Fizik' })).toContainText('1 görev');
  await expect(courseRows.filter({ hasText: 'Kimya' })).toContainText('0 görev');
});

test('tracks rounded progress, supports undoing completion and updates on deletion', async ({ page }) => {
  await addCourse(page, 'Tarih');
  await addTask(page, 'Ünite bir');
  await addTask(page, 'Ünite iki');
  await addTask(page, 'Ünite üç');
  const first = page.getByRole('checkbox', { name: /Ünite bir/ });
  const second = page.getByRole('checkbox', { name: /Ünite iki/ });
  const progress = page.getByRole('progressbar');

  await first.check();
  await expect(progress).toHaveAttribute('aria-valuenow', '33');
  await expect(page.getByText('%33', { exact: true })).toBeVisible();
  await second.check();
  await expect(progress).toHaveAttribute('aria-valuenow', '67');
  await first.uncheck();
  await expect(progress).toHaveAttribute('aria-valuenow', '33');
  await expect(page.locator('#progress-summary')).toHaveText('1 / 3 görev tamamlandı');

  await page.getByRole('button', { name: 'Ünite iki görevini sil (Tarih)' }).click();
  await expect(second).toHaveCount(0);
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  await expect(page.locator('#progress-summary')).toHaveText('0 / 2 görev tamamlandı');
  await expect(page.getByRole('button', { name: 'Ünite üç görevini sil (Tarih)' })).toBeFocused();
});

test('confirms a cascade delete and preserves tasks from other courses', async ({ page }) => {
  await addCourse(page, 'Fizik');
  await addTask(page, 'Deney yap');
  await addTask(page, 'Rapor yaz');
  await addCourse(page, 'Kimya');
  await addTask(page, 'Kavramları tekrarla');
  const deleteCourse = page.getByRole('button', { name: 'Fizik dersini sil' });

  const messages = [];
  page.once('dialog', async (dialog) => {
    messages.push(dialog.message());
    await dialog.dismiss();
  });
  await deleteCourse.click();
  expect(messages).toEqual(['“Fizik” dersi ve bu derse ait 2 görev silinecek. Devam edilsin mi?']);
  await expect(page.getByRole('checkbox')).toHaveCount(3);

  await page.getByRole('button', { name: 'Deney yap görevini düzenle (Fizik)' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await deleteCourse.click();
  await expect(deleteCourse).toHaveCount(0);
  await expect(page.getByRole('checkbox')).toHaveCount(1);
  await expect(page.getByRole('checkbox', { name: /Kavramları tekrarla/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Görev ekle' })).toBeVisible();
  await expect(page.getByLabel('Ders', { exact: true })).toHaveValue('Kimya');
});

test('deleting the last empty course restores the initial form state without a dialog', async ({ page }) => {
  await addCourse(page, 'Coğrafya');
  const dialogs = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.type());
    await dialog.dismiss();
  });

  await page.getByRole('button', { name: 'Coğrafya dersini sil' }).click();
  expect(dialogs).toEqual([]);
  await expect(page.getByText('Henüz ders eklenmedi.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Görev ekle' })).toBeDisabled();
  await expect(page.getByLabel('Ders adı', { exact: true })).toBeFocused();
});
