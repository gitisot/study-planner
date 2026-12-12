const storageKey = 'study-planner.v1';

const courseForm = document.querySelector('#course-form');
const courseName = document.querySelector('#course-name');
const courseError = document.querySelector('#course-error');
const courses = document.querySelector('#courses');
const coursesEmpty = document.querySelector('#courses-empty');

const taskForm = document.querySelector('#task-form');
const taskFields = document.querySelector('#task-fields');
const taskCourse = document.querySelector('#task-course');
const taskName = document.querySelector('#task-name');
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

const plan = loadPlan();

renderCourses();
renderCourseChoices();
plan.tasks.forEach(appendTask);
renderProgress();

courseName.addEventListener('input', () => setFieldError(courseName, courseError, ''));
taskName.addEventListener('input', () => setFieldError(taskName, taskError, ''));

courseForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = courseName.value.trim();

  if (!name) {
    setFieldError(courseName, courseError, 'Ders adını yaz.');
    return;
  }

  if (plan.courses.some((course) => course.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) {
    setFieldError(courseName, courseError, 'Bu ders zaten ekli.');
    return;
  }

  plan.courses.push(name);
  savePlan();
  renderCourses();
  renderCourseChoices(name);
  courseForm.reset();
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

  const task = { title, course: taskCourse.value, completed: false };
  plan.tasks.push(task);
  savePlan();
  appendTask(task);
  renderCourses();
  renderProgress();
  taskName.value = '';
  taskName.focus();
  announcement.textContent = `${title} görevi eklendi.`;
});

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
    showStorageMessage('Kayıtlı plan açılamadı. Sayfa boş bir planla açıldı.');
  }

  return { courses: [], tasks: [] };
}

function savePlan() {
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

function renderCourses() {
  const counts = new Map();

  for (const task of plan.tasks) {
    counts.set(task.course, (counts.get(task.course) ?? 0) + 1);
  }

  const items = plan.courses.map((course) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    const count = document.createElement('span');

    item.className = 'course-item';
    name.className = 'course-name';
    name.textContent = course;
    count.className = 'course-count';
    count.textContent = `${counts.get(course) ?? 0} görev`;

    item.append(name, count);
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
  taskCourse.value = selectedCourse ?? '';
  taskFields.disabled = !hasCourses;
  tasksEmptyHint.hidden = hasCourses;
}

function appendTask(task) {
  const item = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = item.querySelector('input');
  const deleteButton = item.querySelector('button');

  item.querySelector('.task-title').textContent = task.title;
  item.querySelector('.task-course').textContent = task.course;
  checkbox.checked = task.completed;
  deleteButton.setAttribute('aria-label', `Sil: ${task.title} (${task.course})`);

  checkbox.addEventListener('change', () => {
    task.completed = checkbox.checked;
    savePlan();
    renderProgress();
    announcement.textContent = `Genel ilerleme ${progressPercent.textContent}.`;
  });

  deleteButton.addEventListener('click', () => {
    const nextItem = item.nextElementSibling ?? item.previousElementSibling;
    const nextFocus = nextItem?.querySelector('button') ?? taskName;

    plan.tasks.splice(plan.tasks.indexOf(task), 1);
    savePlan();
    item.remove();
    renderCourses();
    renderProgress();
    nextFocus.focus();
    announcement.textContent = `${task.title} görevi silindi.`;
  });

  tasks.append(item);
}

function renderProgress() {
  const total = plan.tasks.length;
  const completed = plan.tasks.filter((task) => task.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  taskCount.textContent = total;
  completedCount.textContent = completed;
  progressPercent.textContent = `%${percent}`;
  progressRing.style.setProperty('--progress', `${percent}%`);
  progressRing.setAttribute('aria-valuenow', percent);
  tasks.hidden = total === 0;
  tasksEmpty.hidden = total > 0;
}
