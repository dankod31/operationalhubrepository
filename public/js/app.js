const state = {
  data: null,
  selectedTrack: null,
  user: null
};

const loginView = document.querySelector('#login-view');
const dashboardView = document.querySelector('#dashboard-view');
const loginForm = document.querySelector('#login-form');
const loginError = document.querySelector('#login-error');
const userPill = document.querySelector('#user-pill');
const logoutBtn = document.querySelector('#logout-btn');

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function setView(authenticated) {
  loginView.classList.toggle('hidden', authenticated);
  dashboardView.classList.toggle('hidden', !authenticated);
}

function renderOverall(progress) {
  const ring = document.querySelector('#overall-ring');
  const value = document.querySelector('#overall-value');
  value.textContent = `${progress}%`;
  ring.style.background = `conic-gradient(var(--teal) ${progress * 3.6}deg, #132748 0deg)`;
}

function renderModels(models) {
  const list = document.querySelector('#models-list');
  list.innerHTML = models.map(model => `
    <div class="model-status">
      <div>
        <strong>${model.name}</strong>
        <div class="task-meta">Updated ${model.lastUpdated}</div>
      </div>
      <span class="badge ${model.status}">${model.status}</span>
    </div>
  `).join('');
}

function renderTracks(tracks) {
  const grid = document.querySelector('#tracks-grid');
  grid.innerHTML = tracks.map(track => `
    <article class="track-card">
      <h4>${track.name}</h4>
      <p class="task-meta">${track.completion}% complete</p>
      <div class="progress-bar"><div class="progress-fill" style="width:${track.completion}%"></div></div>
      <button class="secondary" data-track-id="${track.id}" style="margin-top:12px;">View Details</button>
    </article>
  `).join('');

  grid.querySelectorAll('[data-track-id]').forEach(button => {
    button.addEventListener('click', () => {
      state.selectedTrack = button.dataset.trackId;
      renderTrackDetail();
    });
  });
}

function renderWorkProducts(items) {
  const list = document.querySelector('#work-products');
  list.innerHTML = items.map(item => `
    <li>
      <a href="${item.link}">${item.title}</a>
      <span class="task-meta"> • ${item.type} • Updated ${item.updatedAt}</span>
    </li>
  `).join('');
}

function taskCard(task) {
  const canEdit = state.data.permissions.includes('write') && task.editable;
  const options = ['Not Started', 'In Progress', 'Completed'].map(status => {
    const selected = task.status === status ? 'selected' : '';
    return `<option value="${status}" ${selected}>${status}</option>`;
  }).join('');

  return `
    <div class="task-card">
      <strong>${task.id} · ${task.title}</strong>
      <div class="task-meta">Owner: ${task.owner}</div>
      <div class="task-meta">${task.description}</div>
      <div class="task-meta">Started: ${task.dateStarted || '-'}</div>
      <div class="task-meta">Completed: ${task.dateCompleted || '-'}</div>
      ${canEdit ? `<select data-task-id="${task.id}" class="task-status-select">${options}</select>` : `<div class="task-meta">Status: ${task.status}</div>`}
    </div>
  `;
}

function renderTrackDetail() {
  const container = document.querySelector('#track-detail');
  if (!state.selectedTrack) {
    container.classList.add('hidden');
    return;
  }

  const track = state.data.tracks.find(item => item.id === state.selectedTrack);
  const tasks = state.data.tasks.filter(task => task.trackId === state.selectedTrack);
  const groups = ['Not Started', 'In Progress', 'Completed'];

  container.classList.remove('hidden');
  container.innerHTML = `
    <h3>${track.name} Track Overview</h3>
    <p>${track.purpose}</p>
    <p class="task-meta">Current milestone: ${track.currentMilestone}</p>
    <p class="task-meta">Target completion: ${track.targetCompletion}</p>
    ${track.lead ? `<p class="task-meta">Track lead: ${track.lead}</p>` : ''}
    <div class="progress-bar" style="margin: 10px 0 14px;"><div class="progress-fill" style="width:${track.completion}%"></div></div>
    <div class="task-board">
      ${groups.map(group => `
        <section class="task-col">
          <h4>${group}</h4>
          ${tasks.filter(task => task.status === group).map(task => taskCard(task)).join('') || '<p class="task-meta">No tasks</p>'}
        </section>
      `).join('')}
    </div>
  `;

  container.querySelectorAll('.task-status-select').forEach(select => {
    select.addEventListener('change', async () => {
      try {
        await request('/api/tasks/update', {
          method: 'POST',
          body: JSON.stringify({ taskId: select.dataset.taskId, status: select.value })
        });
        await loadHubData();
      } catch (error) {
        alert(error.message);
      }
    });
  });
}

function renderDashboard() {
  renderOverall(state.data.overallProgress);
  renderModels(state.data.models);
  renderTracks(state.data.tracks);
  renderWorkProducts(state.data.workProducts);
  renderTrackDetail();
  userPill.textContent = `${state.data.currentUser.username} · ${state.data.currentUser.role.toUpperCase()}`;
}

async function loadHubData() {
  state.data = await request('/api/hub');
  if (!state.selectedTrack) {
    state.selectedTrack = state.data.tracks[0].id;
  }
  renderDashboard();
}

async function initialize() {
  try {
    const session = await request('/api/session');
    if (session.authenticated) {
      setView(true);
      await loadHubData();
    } else {
      setView(false);
    }
  } catch (error) {
    setView(false);
  }
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginError.textContent = '';
  const username = document.querySelector('#username').value.trim();
  const password = document.querySelector('#password').value;

  try {
    await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    setView(true);
    await loadHubData();
    loginForm.reset();
  } catch (error) {
    loginError.textContent = error.message;
  }
});

logoutBtn.addEventListener('click', async () => {
  await request('/api/auth/logout', { method: 'POST' });
  state.data = null;
  state.selectedTrack = null;
  setView(false);
});

initialize();
