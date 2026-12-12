const storageKey = 'study-planner.v1';
const priorityLabels = new Map([['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Yüksek']]);
const dateFormatter = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: 'UTC' });
const progressDuration = 1000;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const courseForm = document.querySelector('#course-form');
const courseFields = document.querySelector('#course-fields');
const courseName = document.querySelector('#course-name');
const courseNameLabel = document.querySelector('#course-name-label');
const courseSubmit = document.querySelector('#course-submit');
const courseCancel = document.querySelector('#course-cancel');
const courseError = document.querySelector('#course-error');
const courses = document.querySelector('#courses');
const coursesEmpty = document.querySelector('#courses-empty');
const courseTemplate = document.querySelector('#course-template');

const taskForm = document.querySelector('#task-form');
const taskFormLabel = document.querySelector('#task-form-label');
const taskFields = document.querySelector('#task-fields');
const taskCourse = document.querySelector('#task-course');
const taskName = document.querySelector('#task-name');
const taskDueDate = document.querySelector('#task-due-date');
const taskPriority = document.querySelector('#task-priority');
const taskSubmit = document.querySelector('#task-submit');
const taskCancel = document.querySelector('#task-cancel');
const taskError = document.querySelector('#task-error');
const tasks = document.querySelector('#tasks');
const tasksEmpty = document.querySelector('#tasks-empty');
const tasksEmptyHint = document.querySelector('#tasks-empty-hint');
const taskTemplate = document.querySelector('#task-template');

const taskCount = document.querySelector('#task-count');
const completedCount = document.querySelector('#completed-count');
const progressRing = document.querySelector('#progress-ring');
const progressPercent = document.querySelector('#progress-percent');
const announcement = document.querySelector('#announcement');
const storageMessage = document.querySelector('#storage-message');

let canSavePlan = true;
const plan = loadPlan();
let editingCourse = null;
let editingTask = null;
let displayedProgress = 0;
let targetProgress = 0;
let progressFrame = null;

courseName.addEventListener('input', () => setFieldError(courseName, courseError, ''));
taskName.addEventListener('input', clearTaskError);
taskDueDate.addEventListener('input', clearTaskError);
taskDueDate.addEventListener('change', clearTaskError);

courseCancel.addEventListener('click', () => {
  const index = plan.courses.indexOf(editingCourse);
  showCourseForm();
  courses.children[index]?.querySelector('.edit-button').focus();
});

taskCancel.addEventListener('click', () => {
  const index = plan.tasks.indexOf(editingTask);
  showTaskForm();
  tasks.children[index]?.querySelector('.edit-button').focus();
});

courseForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = courseName.value.trim();

  if (!name) {
    setFieldError(courseName, courseError, 'Ders adını yaz.');
    return;
  }

  const normalizedName = name.toLocaleLowerCase('tr');
  const isDuplicate = plan.courses.some((course) =>
    course !== editingCourse && course.toLocaleLowerCase('tr') === normalizedName
  );

  if (isDuplicate) {
    setFieldError(courseName, courseError, 'Bu ders zaten ekli.');
    return;
  }

  if (editingCourse !== null) {
    renameCourse(editingCourse, name);
    return;
  }

  const hasTaskDraft = editingTask || taskName.value || taskDueDate.value || taskPriority.value;
  const selectedCourse = hasTaskDraft && taskCourse.value ? taskCourse.value : name;
  plan.courses.push(name);
  savePlan();
  renderCourses();
  renderCourseChoices(selectedCourse);
  showCourseForm();
  announcement.textContent = `${name} dersi eklendi.`;
});

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = taskName.value.trim();

  if (!plan.courses.includes(taskCourse.value)) {
    return;
  }

  if (!title) {
    setFieldError(taskName, taskError, 'Görev adını yaz.');
    return;
  }

  const dueDate = taskDueDate.value;
  if (taskDueDate.validity.badInput || (dueDate && !isValidDueDate(dueDate))) {
    setFieldError(taskDueDate, taskError, 'Geçerli bir son tarih gir.');
    return;
  }

  const details = { title, course: taskCourse.value, dueDate, priority: taskPriority.value };

  if (editingTask !== null) {
    const index = plan.tasks.indexOf(editingTask);
    const item = tasks.children[index];
    Object.assign(editingTask, details);
    savePlan();
    renderTaskDetails(item, editingTask);
    renderCourses();
    showTaskForm();
    item.querySelector('.edit-button').focus();
    announcement.textContent = `${title} görevi güncellendi.`;
    return;
  }

  const task = { ...details, completed: false };
  plan.tasks.push(task);
  savePlan();
  appendTask(task);
  renderCourses();
  renderProgress();
  showTaskForm();
  taskName.focus();
  announcement.textContent = `${title} görevi eklendi.`;
});

renderCourses();
renderCourseChoices();
renderTasks();
renderProgress(false);
courseFields.disabled = false;

function loadPlan() {
  try {
    const savedPlan = localStorage.getItem(storageKey);

    if (savedPlan !== null) {
      const data = JSON.parse(savedPlan);
      const validCourses = Array.isArray(data?.courses) && data.courses.every((course) => typeof course === 'string');
      const validTasks = validCourses && Array.isArray(data.tasks) && data.tasks.every((task) =>
        typeof task?.title === 'string' && typeof task.completed === 'boolean' && data.courses.includes(task.course)
      );

      if (!validCourses || !validTasks) {
        throw new Error('Geçersiz plan kaydı');
      }

      return data;
    }
  } catch {
    canSavePlan = false;
    showStorageMessage('Kayıtlı plan açılamadı. Bu oturumdaki değişiklikler kaydedilmeyecek.');
  }

  return { courses: [], tasks: [] };
}

function savePlan() {
  if (!canSavePlan) {
    return;
  }

  try {
    localStorage.setItem(storageKey, JSON.stringify(plan));
    storageMessage.hidden = true;
  } catch {
    showStorageMessage('Plan tarayıcıya kaydedilemedi. Sayfayı kapatırsan son değişikliklerin kaybolabilir.');
  }
}

function showStorageMessage(message) {
  storageMessage.textContent = message;
  storageMessage.hidden = false;
}

function setFieldError(field, errorElement, message) {
  errorElement.textContent = message;
  errorElement.hidden = !message;

  if (message) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  } else {
    field.removeAttribute('aria-invalid');
  }
}

function clearTaskError() {
  setFieldError(taskName, taskError, '');
  taskDueDate.removeAttribute('aria-invalid');
}

function showCourseForm(course = null) {
  editingCourse = course;
  const isEditing = course !== null;
  courseName.value = course ?? '';
  courseNameLabel.textContent = isEditing ? 'Ders adını düzenle' : 'Ders adı';
  courseSubmit.textContent = isEditing ? 'Kaydet' : 'Ders ekle';
  courseCancel.hidden = !isEditing;
  courseForm.classList.toggle('is-editing', isEditing);
  setFieldError(courseName, courseError, '');
}

function showTaskForm(task = null) {
  editingTask = task;
  const isEditing = task !== null;
  taskName.value = task?.title ?? '';
  taskDueDate.value = isValidDueDate(task?.dueDate) ? task.dueDate : '';
  taskPriority.value = priorityLabels.has(task?.priority) ? task.priority : '';
  taskFormLabel.textContent = isEditing ? 'Görevi düzenle' : 'Yeni görev';
  taskSubmit.textContent = isEditing ? 'Kaydet' : 'Görev ekle';
  taskCancel.hidden = !isEditing;
  clearTaskError();

  if (isEditing) {
    taskCourse.value = task.course;
    taskName.focus();
  }
}

function renameCourse(course, name) {
  const index = plan.courses.indexOf(course);
  const selectedCourse = taskCourse.value === course ? name : taskCourse.value;
  plan.courses[index] = name;

  for (const task of plan.tasks) {
    if (task.course === course) {
      task.course = name;
    }
  }

  savePlan();
  renderCourses();
  renderCourseChoices(selectedCourse);
  renderTasks();
  showCourseForm();
  courses.children[index].querySelector('.edit-button').focus();
  announcement.textContent = `${name} dersi güncellendi.`;
}

function deleteCourse(course, taskTotal) {
  if (taskTotal > 0 && !window.confirm(`“${course}” dersi ve bu derse ait ${taskTotal} görev silinecek. Devam edilsin mi?`)) {
    return;
  }

  const index = plan.courses.indexOf(course);
  const selectedCourse = taskCourse.value;
  plan.courses.splice(index, 1);
  plan.tasks = plan.tasks.filter((task) => task.course !== course);

  if (editingCourse === course) {
    showCourseForm();
  }

  if (editingTask?.course === course) {
    showTaskForm();
  }

  savePlan();
  renderCourses();
  renderCourseChoices(selectedCourse === course ? editingTask?.course : selectedCourse);
  renderTasks();
  renderProgress();
  const nextItem = courses.children[index] ?? courses.children[index - 1];
  const nextFocus = nextItem?.querySelector('.edit-button') ?? courseName;
  nextFocus.focus();
  announcement.textContent = `${course} dersi silindi.`;
}

function renderCourses() {
  const counts = new Map();

  for (const task of plan.tasks) {
    counts.set(task.course, (counts.get(task.course) ?? 0) + 1);
  }

  const items = plan.courses.map((course) => {
    const item = courseTemplate.content.firstElementChild.cloneNode(true);
    const editButton = item.querySelector('.edit-button');
    const deleteButton = item.querySelector('.delete-button');
    const taskTotal = counts.get(course) ?? 0;

    item.querySelector('.course-name').textContent = course;
    item.querySelector('.course-count').textContent = `${taskTotal} görev`;
    editButton.setAttribute('aria-label', `${course} dersini düzenle`);
    deleteButton.setAttribute('aria-label', `${course} dersini sil`);

    editButton.addEventListener('click', () => {
      showCourseForm(course);
      courseName.focus();
    });
    deleteButton.addEventListener('click', () => deleteCourse(course, taskTotal));
    return item;
  });

  courses.replaceChildren(...items);
  courses.hidden = items.length === 0;
  coursesEmpty.hidden = items.length > 0;
}

function renderCourseChoices(selectedCourse = plan.courses[0]) {
  const hasCourses = plan.courses.length > 0;
  const options = hasCourses
    ? plan.courses.map((course) => new Option(course, course))
    : [new Option('Ders seç', '')];

  taskCourse.replaceChildren(...options);
  taskCourse.value = plan.courses.includes(selectedCourse) ? selectedCourse : (plan.courses[0] ?? '');
  taskFields.disabled = !hasCourses;
  tasksEmptyHint.hidden = hasCourses;
}

function renderTasks() {
  tasks.replaceChildren();
  plan.tasks.forEach(appendTask);
}

function appendTask(task) {
  const item = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = item.querySelector('input[type="checkbox"]');
  const editButton = item.querySelector('.edit-button');
  const deleteButton = item.querySelector('.delete-button');

  checkbox.checked = task.completed;
  renderTaskDetails(item, task);

  checkbox.addEventListener('change', () => {
    task.completed = checkbox.checked;
    savePlan();
    const percent = renderProgress();
    announcement.textContent = `Genel ilerleme yüzde ${percent}.`;
  });
  editButton.addEventListener('click', () => showTaskForm(task));

  deleteButton.addEventListener('click', () => {
    const nextItem = item.nextElementSibling ?? item.previousElementSibling;
    const nextFocus = nextItem?.querySelector('.delete-button') ?? taskName;

    plan.tasks.splice(plan.tasks.indexOf(task), 1);
    if (editingTask === task) {
      showTaskForm();
    }

    savePlan();
    item.remove();
    renderCourses();
    renderProgress();
    nextFocus.focus();
    announcement.textContent = `${task.title} görevi silindi.`;
  });

  tasks.append(item);
}

function isValidDueDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function renderTaskDetails(item, task) {
  const dueDate = item.querySelector('.task-due-date');
  const priority = item.querySelector('.task-priority');
  const hasDueDate = isValidDueDate(task.dueDate);
  const priorityLabel = priorityLabels.get(task.priority);

  item.querySelector('.task-title').textContent = task.title;
  item.querySelector('.task-course').textContent = task.course;
  item.querySelector('.edit-button').setAttribute('aria-label', `${task.title} görevini düzenle (${task.course})`);
  item.querySelector('.delete-button').setAttribute('aria-label', `${task.title} görevini sil (${task.course})`);

  dueDate.hidden = !hasDueDate;
  dueDate.dateTime = hasDueDate ? task.dueDate : '';
  dueDate.textContent = hasDueDate ? `Son tarih: ${dateFormatter.format(new Date(task.dueDate))}` : '';
  priority.hidden = !priorityLabel;
  priority.dataset.priority = priorityLabel ? task.priority : '';
  priority.textContent = priorityLabel ? `Öncelik: ${priorityLabel}` : '';
  item.querySelector('.task-meta').hidden = !hasDueDate && !priorityLabel;
}

function renderProgress(animate = true) {
  const total = plan.tasks.length;
  const completed = plan.tasks.filter((task) => task.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  taskCount.textContent = total;
  completedCount.textContent = completed;
  progressRing.setAttribute('aria-valuenow', percent);
  tasks.hidden = total === 0;
  tasksEmpty.hidden = total > 0;

  if (percent !== targetProgress) {
    updateProgressIndicator(percent, animate);
  }

  return percent;
}

function updateProgressIndicator(percent, animate) {
  targetProgress = percent;

  if (progressFrame !== null) {
    cancelAnimationFrame(progressFrame);
    progressFrame = null;
  }

  if (!animate || reducedMotion.matches || displayedProgress === percent) {
    paintProgress(percent);
    return;
  }

  const start = displayedProgress;
  const startTime = performance.now();

  function step(timestamp) {
    const elapsed = Math.max(0, Math.min((timestamp - startTime) / progressDuration, 1));
    const eased = elapsed * elapsed * (3 - 2 * elapsed);
    paintProgress(start + (percent - start) * eased);
    progressFrame = elapsed < 1 ? requestAnimationFrame(step) : null;
  }

  progressFrame = requestAnimationFrame(step);
}

function paintProgress(percent) {
  displayedProgress = percent;
  progressPercent.textContent = `%${Math.round(percent)}`;
  progressRing.style.setProperty('--progress', `${percent}%`);
}
