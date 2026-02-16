/**
 * 3i BAIRD Operational Hub — Versión estática para GitHub Pages (demo).
 * Carga datos desde data/demo-data.json. Los cambios de estado solo se reflejan en memoria.
 */
const state = {
  data: null,
  selectedTrack: null
};

const loginView = document.querySelector('#login-view');
const dashboardView = document.querySelector('#dashboard-view');
const loginError = document.querySelector('#login-error');
const userPill = document.querySelector('#user-pill');
const logoutBtn = document.querySelector('#logout-btn');
const demoBtn = document.querySelector('#demo-btn');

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
  if (!state.selectedTrack || !state.data) {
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
    select.addEventListener('change', () => {
      const task = state.data.tasks.find(t => t.id === select.dataset.taskId);
      if (task) {
        task.status = select.value;
        renderTrackDetail();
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
  userPill.textContent = `${state.data.currentUser.username} · ${state.data.currentUser.role.toUpperCase()} (demo)`;
}

async function loadHubData() {
  loginError.textContent = '';
  try {
    const response = await fetch('data/demo-data.json');
    if (!response.ok) throw new Error('No se pudo cargar la demo');
    state.data = await response.json();
    if (!state.selectedTrack && state.data.tracks.length) {
      state.selectedTrack = state.data.tracks[0].id;
    }
    renderDashboard();
  } catch (e) {
    loginError.textContent = e.message || 'Error al cargar la demo.';
  }
}

demoBtn.addEventListener('click', () => {
  setView(true);
  loadHubData();
});

logoutBtn.addEventListener('click', () => {
  state.data = null;
  state.selectedTrack = null;
  setView(false);
});

setView(false);
