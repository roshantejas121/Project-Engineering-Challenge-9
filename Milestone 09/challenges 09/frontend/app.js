const BACKEND_URL = (window.APP_CONFIG?.BACKEND_URL || 'http://localhost:3000').replace(/\/$/, '');

const elements = {
  form: document.querySelector('#session-form'),
  formKicker: document.querySelector('#form-kicker'),
  formTitle: document.querySelector('#form-title'),
  sessionId: document.querySelector('#session-id'),
  topic: document.querySelector('#topic'),
  duration: document.querySelector('#duration_minutes'),
  focus: document.querySelector('#focus_score'),
  date: document.querySelector('#studied_on'),
  notes: document.querySelector('#notes'),
  saveButton: document.querySelector('#save-button'),
  cancelButton: document.querySelector('#cancel-button'),
  formMessage: document.querySelector('#form-message'),
  list: document.querySelector('#session-list'),
  tableWrap: document.querySelector('#table-wrap'),
  loadingState: document.querySelector('#loading-state'),
  errorState: document.querySelector('#error-state'),
  emptyState: document.querySelector('#empty-state'),
  count: document.querySelector('#session-count'),
  totalMinutes: document.querySelector('#total-minutes'),
  averageFocus: document.querySelector('#average-focus'),
  latestTopic: document.querySelector('#latest-topic'),
  refreshButton: document.querySelector('#refresh-button')
};

let sessions = [];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function setFormMessage(message = '', isError = false) {
  elements.formMessage.textContent = message;
  elements.formMessage.classList.toggle('error', isError);
}

function setLoading(isLoading) {
  elements.loadingState.classList.toggle('hidden', !isLoading);
  elements.refreshButton.disabled = isLoading;
}

function showError(message) {
  elements.errorState.textContent = message;
  elements.errorState.classList.remove('hidden');
}

function clearError() {
  elements.errorState.classList.add('hidden');
  elements.errorState.textContent = '';
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T00:00:00`));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[character]));
}

function renderSummary() {
  const total = sessions.reduce((sum, session) => sum + session.duration_minutes, 0);
  const average = sessions.length
    ? (sessions.reduce((sum, session) => sum + session.focus_score, 0) / sessions.length).toFixed(1)
    : '—';
  elements.count.textContent = sessions.length;
  elements.totalMinutes.textContent = total;
  elements.averageFocus.textContent = average === '—' ? average : `${average}/5`;
  elements.latestTopic.textContent = sessions[0]?.topic || 'Nothing yet';
}

function renderSessions() {
  renderSummary();
  elements.list.replaceChildren();
  elements.tableWrap.classList.toggle('hidden', sessions.length === 0);
  elements.emptyState.classList.toggle('hidden', sessions.length !== 0);

  sessions.forEach((session) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><div class="topic-cell"><span>${escapeHtml(session.topic)}</span>${session.notes ? `<span class="topic-notes">${escapeHtml(session.notes)}</span>` : ''}</div></td>
      <td>${session.duration_minutes} min</td>
      <td><span class="focus-badge">${session.focus_score}/5</span></td>
      <td>${formatDate(session.studied_on)}</td>
      <td><div class="action-group"><button class="row-action" data-action="edit" data-id="${session.id}" type="button">Edit</button><button class="row-action delete" data-action="delete" data-id="${session.id}" type="button">Delete</button></div></td>
    `;
    elements.list.appendChild(row);
  });
}

async function request(path, options = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'The request could not be completed.');
  }
  return response.status === 204 ? null : response.json();
}

async function loadSessions() {
  setLoading(true);
  clearError();
  try {
    sessions = await request('/sessions');
    renderSessions();
  } catch (error) {
    showError(`Could not load your history. ${error.message} Check that the backend is running.`);
    elements.tableWrap.classList.add('hidden');
    elements.emptyState.classList.add('hidden');
  } finally {
    setLoading(false);
  }
}

function resetForm() {
  elements.form.reset();
  elements.sessionId.value = '';
  elements.date.value = today();
  elements.formKicker.textContent = 'New entry';
  elements.formTitle.textContent = 'Log a session';
  elements.saveButton.innerHTML = 'Save session <span>↗</span>';
  elements.cancelButton.classList.add('hidden');
  setFormMessage('');
}

function startEditing(session) {
  elements.sessionId.value = session.id;
  elements.topic.value = session.topic;
  elements.duration.value = session.duration_minutes;
  elements.focus.value = session.focus_score;
  elements.date.value = session.studied_on;
  elements.notes.value = session.notes;
  elements.formKicker.textContent = 'Editing entry';
  elements.formTitle.textContent = 'Update session';
  elements.saveButton.innerHTML = 'Save changes <span>↗</span>';
  elements.cancelButton.classList.remove('hidden');
  setFormMessage('');
  elements.topic.focus();
}

function formPayload() {
  return {
    topic: elements.topic.value,
    duration_minutes: Number(elements.duration.value),
    focus_score: Number(elements.focus.value),
    studied_on: elements.date.value,
    notes: elements.notes.value
  };
}

elements.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormMessage('Saving...');
  elements.saveButton.disabled = true;
  const id = elements.sessionId.value;
  try {
    await request(id ? `/sessions/${id}` : '/sessions', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(formPayload())
    });
    resetForm();
    setFormMessage(id ? 'Session updated.' : 'Session saved.');
    await loadSessions();
  } catch (error) {
    setFormMessage(error.message, true);
  } finally {
    elements.saveButton.disabled = false;
  }
});

elements.cancelButton.addEventListener('click', resetForm);
elements.refreshButton.addEventListener('click', loadSessions);

elements.list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const session = sessions.find((item) => item.id === id);
  if (!session) return;

  if (button.dataset.action === 'edit') {
    startEditing(session);
    return;
  }

  if (button.dataset.action === 'delete' && window.confirm(`Delete the session “${session.topic}”?`)) {
    button.disabled = true;
    try {
      await request(`/sessions/${id}`, { method: 'DELETE' });
      if (Number(elements.sessionId.value) === id) resetForm();
      await loadSessions();
    } catch (error) {
      showError(`Could not delete this session. ${error.message}`);
      button.disabled = false;
    }
  }
});

elements.date.value = today();
loadSessions();
