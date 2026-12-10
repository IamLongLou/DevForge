const plansElement = document.querySelector('#plans');
const workersElement = document.querySelector('#workers');
const detailsElement = document.querySelector('#details');
const connectionElement = document.querySelector('#connection');
let selectedPlanId = null;
let loading = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function getJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || `HTTP ${response.status}`);
  return value;
}

function renderPlans(plans) {
  plansElement.replaceChildren();
  for (const plan of plans) {
    const item = element('li');
    const button = element('button', undefined, 'plan-button');
    button.type = 'button';
    button.setAttribute('aria-current', String(plan.id === selectedPlanId));
    button.addEventListener('click', () => {
      selectedPlanId = plan.id;
      refresh();
    });
    button.append(element('strong', plan.goal));
    button.append(element('span', `${plan.status} · ${plan.finished_task_count}/${plan.task_count} tasks`, 'muted'));
    item.append(button);
    plansElement.append(item);
  }
  if (!plans.length) plansElement.append(element('li', 'Chưa có kế hoạch nào.', 'muted'));
}

function renderWorkers(workers) {
  workersElement.replaceChildren();
  for (const worker of workers) {
    const label = `${worker.worker_name || worker.worker_id} · ${worker.online ? 'đang hoạt động' : 'ngoại tuyến'}`;
    workersElement.append(element('li', label, 'muted'));
  }
  if (!workers.length) workersElement.append(element('li', 'Chưa có worker nào.', 'muted'));
}

function renderOrchestration(orchestration) {
  detailsElement.replaceChildren();
  const heading = element('h2', orchestration.goal);
  detailsElement.append(heading);
  detailsElement.append(element('p', `Status: ${orchestration.status}`, 'status'));

  if (orchestration.final_summary) {
    const summary = element('section', undefined, 'panel');
    summary.append(element('h3', 'Tổng hợp của manager'));
    summary.append(element('pre', orchestration.final_summary));
    detailsElement.append(summary);
  }

  const tasksSection = element('section');
  tasksSection.append(element('h3', 'Task'));
  for (const task of orchestration.tasks) {
    const taskElement = element('article', undefined, 'task');
    taskElement.append(element('h4', task.title));
    taskElement.append(element('p', `${task.status}${task.assigned_to ? ` · ${task.assigned_to}` : ''}`, 'status'));
    if (task.latest_update) taskElement.append(element('p', task.latest_update));
    if (task.result) {
      taskElement.append(element('p', task.result.summary));
      if (task.result.files.length) taskElement.append(element('p', `Files: ${task.result.files.join(', ')}`, 'muted'));
    }
    tasksSection.append(taskElement);
  }
  detailsElement.append(tasksSection);

  const questions = orchestration.questions.filter((question) => ['pending', 'waiting_user'].includes(question.status));
  const questionSection = element('section');
  questionSection.append(element('h3', 'Câu hỏi cần xử lý'));
  if (!questions.length) questionSection.append(element('p', 'Không có.', 'muted'));
  for (const question of questions) {
    const questionElement = element('article', undefined, 'task');
    questionElement.append(element('strong', `${question.worker_id} asks about ${question.task_title}`));
    questionElement.append(element('p', question.prompt_to_user || question.question));
    questionElement.append(element('span', question.status, 'status'));
    questionSection.append(questionElement);
  }
  detailsElement.append(questionSection);

  const events = orchestration.tasks.flatMap((task) => task.events.map((event) => ({ ...event, taskTitle: task.title })));
  events.sort((left, right) => left.id - right.id);
  const eventsSection = element('details');
  eventsSection.append(element('summary', `Hoạt động (${events.length})`));
  for (const event of events.slice(-100).reverse()) {
    eventsSection.append(element('p', `${event.type} · ${event.actor} · ${event.taskTitle}: ${event.message}`, 'muted'));
  }
  detailsElement.append(eventsSection);
}

async function refresh() {
  if (loading) return;
  loading = true;
  try {
    const [plans, workers] = await Promise.all([
      getJson('/api/orchestrations'),
      getJson('/api/workers'),
    ]);
    if (!selectedPlanId && plans.length) selectedPlanId = plans[0].id;
    if (selectedPlanId && !plans.some((plan) => plan.id === selectedPlanId)) selectedPlanId = plans[0]?.id ?? null;
    renderPlans(plans);
    renderWorkers(workers);
    if (selectedPlanId) renderOrchestration(await getJson(`/api/orchestrations/${encodeURIComponent(selectedPlanId)}`));
    else detailsElement.replaceChildren(element('p', 'Chọn một kế hoạch để xem chi tiết.', 'muted'));
    connectionElement.textContent = `Cập nhật lúc ${new Date().toLocaleTimeString()}`;
    connectionElement.className = 'muted';
  } catch (error) {
    connectionElement.textContent = `Lỗi dashboard: ${error.message}`;
    connectionElement.className = 'error';
  } finally {
    loading = false;
  }
}

document.querySelector('#refresh').addEventListener('click', refresh);
refresh();
setInterval(refresh, 5000);