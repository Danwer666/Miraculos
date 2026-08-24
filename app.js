/* =========================================================
   MIRACULOUS LADYBUG TRACKER - Lógica Principal (JS Vanilla)
   ========================================================= */

// --- Estado Global de la App ---
const STORAGE_KEY = 'miraculous_watched_v1';
const THEME_KEY = 'miraculous_theme_v1';

let watchedEpisodes = new Set();
let currentSeasonFilter = 'all';
let currentStatusFilter = 'all'; // 'all', 'pending', 'watched'
let searchQuery = '';

// DOM Elements
const episodesListEl = document.getElementById('episodes-list');
const progressBarFillEl = document.getElementById('progress-bar-fill');
const progressCountEl = document.getElementById('progress-count');
const progressPercentEl = document.getElementById('progress-percent');
const searchInputEl = document.getElementById('search-input');
const quoteBoxEl = document.getElementById('quote-box');
const filterTabsContainer = document.getElementById('season-tabs');
const statusTabsContainer = document.getElementById('status-tabs');
const toastEl = document.getElementById('toast');

// Modal Elements
const syncModal = document.getElementById('sync-modal');
const syncTextarea = document.getElementById('sync-textarea');
const openSyncBtn = document.getElementById('open-sync-btn');
const closeSyncBtn = document.getElementById('close-sync-btn');
const importSyncBtn = document.getElementById('import-sync-btn');
const copySyncBtn = document.getElementById('copy-sync-btn');

// --- Inicialización ---
document.addEventListener('DOMContentLoaded', () => {
  loadWatchedData();
  loadThemeData();
  initRandomQuote();
  renderSeasonTabs();
  renderEpisodes();
  updateProgressStats();
  setupEventListeners();
});

// --- Carga de datos guardados ---
function loadWatchedData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      watchedEpisodes = new Set(parsed);
    }
  } catch (e) {
    console.error("Error al cargar localStorage:", e);
    watchedEpisodes = new Set();
  }
}

function saveWatchedData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(watchedEpisodes)));
    updateProgressStats();
  } catch (e) {
    console.error("Error al guardar localStorage:", e);
  }
}

// --- Gestión de Temas ---
function loadThemeData() {
  let savedTheme = localStorage.getItem(THEME_KEY) || 'ladybug';
  if (savedTheme === 'rosa') savedTheme = 'ladybug';
  setTheme(savedTheme);
}

function setTheme(themeName) {
  document.body.className = '';
  if (themeName === 'catnoir') {
    document.body.classList.add('theme-catnoir');
  }
  localStorage.setItem(THEME_KEY, themeName);

  // Actualizar botones de tema activa
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === themeName);
  });
}

// --- Frase Aleatoria ---
function initRandomQuote() {
  if (!MIRACULOUS_QUOTES || MIRACULOUS_QUOTES.length === 0) return;
  const randomIndex = Math.floor(Math.random() * MIRACULOUS_QUOTES.length);
  quoteBoxEl.textContent = MIRACULOUS_QUOTES[randomIndex];
}

// --- Renderizado de pestañas de Temporadas ---
function renderSeasonTabs() {
  const seasons = ['all', '1', '2', '3', '4', '5', '6', 'Especiales'];
  filterTabsContainer.innerHTML = '';

  seasons.forEach(s => {
    const btn = document.createElement('button');
    btn.className = `tab-btn ${currentSeasonFilter === s ? 'active' : ''}`;

    let label = 'Todas';
    if (s === 'Especiales') label = '⭐ Especiales';
    else if (s !== 'all') label = `Temp ${s}`;

    btn.innerHTML = label;
    btn.onclick = () => {
      currentSeasonFilter = s;
      document.querySelectorAll('#season-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderEpisodes();
    };
    filterTabsContainer.appendChild(btn);
  });
}

// --- Renderizado de Lista de Episodios ---
function renderEpisodes() {
  episodesListEl.innerHTML = '';

  // Filtrado de la lista
  const filtered = EPISODES_DATA.filter(ep => {
    // Filtro por Temporada
    if (currentSeasonFilter !== 'all') {
      if (currentSeasonFilter === 'Especiales' && ep.season !== 'Especiales') return false;
      if (currentSeasonFilter !== 'Especiales' && String(ep.season) !== currentSeasonFilter) return false;
    }

    // Filtro por Estado (Vistos / Pendientes)
    const isWatched = watchedEpisodes.has(ep.id);
    if (currentStatusFilter === 'watched' && !isWatched) return false;
    if (currentStatusFilter === 'pending' && isWatched) return false;

    // Búsqueda por texto
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = ep.title.toLowerCase().includes(q);
      const matchVillain = ep.villain ? ep.villain.toLowerCase().includes(q) : false;
      const matchDesc = ep.desc ? ep.desc.toLowerCase().includes(q) : false;
      const matchEpNum = `ep ${ep.epNum}`.includes(q) || `episodio ${ep.epNum}`.includes(q);
      if (!matchTitle && !matchVillain && !matchDesc && !matchEpNum) return false;
    }

    return true;
  });

  if (filtered.length === 0) {
    episodesListEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🐞✨</div>
        <p style="font-weight: 600; font-size: 1.1rem; margin-bottom: 4px;">No se encontraron episodios</p>
        <p style="font-size: 0.88rem;">Intenta cambiar el filtro o la búsqueda.</p>
      </div>
    `;
    return;
  }

  // Agrupar por Temporadas si estamos en vista 'all'
  let lastSeasonHeader = null;

  filtered.forEach(ep => {
    if (currentSeasonFilter === 'all' && searchQuery.trim() === '') {
      const seasonTitle = ep.season === 'Especiales' ? '⭐ Especiales de Miraculous' : `✨ Temporada ${ep.season}`;
      if (lastSeasonHeader !== ep.season) {
        lastSeasonHeader = ep.season;
        const divider = document.createElement('div');
        divider.className = 'season-divider';
        divider.textContent = seasonTitle;
        episodesListEl.appendChild(divider);
      }
    }

    const card = document.createElement('div');
    const isChecked = watchedEpisodes.has(ep.id);
    card.className = `episode-card ${isChecked ? 'checked' : ''}`;
    card.dataset.id = ep.id;

    card.innerHTML = `
      <div class="episode-checkbox">
        <span class="checkbox-icon">✓</span>
      </div>
      <div class="episode-info">
        <div class="episode-header">
          <span class="episode-number">${ep.season === 'Especiales' ? 'Especial' : `T${ep.season} · E${ep.epNum}`}</span>
        </div>
        <div class="episode-title">${ep.title}</div>
        <div class="episode-desc">${ep.desc}</div>
      </div>
    `;

    // Click handler para marcar/desmarcar
    card.onclick = (e) => toggleEpisode(ep.id, card, e);

    episodesListEl.appendChild(card);
  });
}

// --- Toggle Estado del Episodio ---
function toggleEpisode(id, cardEl, clickEvent) {
  const wasChecked = watchedEpisodes.has(id);

  if (wasChecked) {
    watchedEpisodes.delete(id);
    cardEl.classList.remove('checked');
  } else {
    watchedEpisodes.add(id);
    cardEl.classList.add('checked');
    triggerSparkles(clickEvent.clientX, clickEvent.clientY);
  }

  saveWatchedData();

  // Si estamos filtrando por vistos/pendientes, volver a renderizar suavemente
  if (currentStatusFilter !== 'all') {
    setTimeout(() => renderEpisodes(), 250);
  }
}

// --- Partículas Coquetas al Tachar (Efecto Chispa/Corazones) ---
function triggerSparkles(x, y) {
  const isCatNoir = document.body.classList.contains('theme-catnoir');
  const icons = isCatNoir ? ['🐾', '💚', '✨', '🐾', '🌟'] : ['🐞', '❤️', '✨', '🌸', '💖'];

  for (let i = 0; i < 6; i++) {
    const p = document.createElement('div');
    p.className = 'sparkle-particle';
    p.textContent = icons[Math.floor(Math.random() * icons.length)];

    // Posición aleatoria alrededor del clic
    const offsetX = (Math.random() - 0.5) * 60;
    const offsetY = (Math.random() - 0.5) * 40;
    p.style.left = `${x + offsetX}px`;
    p.style.top = `${y + offsetY}px`;

    document.body.appendChild(p);
    setTimeout(() => p.remove(), 800);
  }
}

// --- Iconos Kwami ---
function getKwamiIcon(kwami) {
  const map = {
    'Tiki': '🐞',
    'Plaga': '🐾',
    'Trixx': '🦊',
    'Pollen': '🐝',
    'Wayzz': '🐢',
    'Nooroo': '🦋',
    'Duusu': '🦚',
    'Sass': '🐍',
    'Roaar': '🐯',
    'Fluff': '🐰',
    'Kaalki': '🐴',
    'Longg': '🐉',
    'Mullo': '🐭',
    'Daizzi': '🐷',
    'Xuppu': '🐒',
    'Barkk': '🐶',
    'Ziggy': '🐐',
    'Orikko': '🐓',
    'Stompp': '🐂',
    'Eagle': '🦅',
    'Gimmi': '☯️'
  };
  return map[kwami] || '✨';
}

// --- Estadísticas y Barra de Progreso ---
function updateProgressStats() {
  const total = EPISODES_DATA.length;
  const watchedCount = watchedEpisodes.size;
  const percentage = total > 0 ? Math.round((watchedCount / total) * 100) : 0;

  progressCountEl.textContent = `${watchedCount} / ${total}`;
  progressPercentEl.textContent = `${percentage}% completado`;
  progressBarFillEl.style.width = `${percentage}%`;

  if (percentage === 100 && total > 0) {
    showToast("🎉 ¡Felicidades! Han completado TODOS los episodios de Miraculous 🐞🐾");
  }
}

// --- Event Listeners & Controles ---
function setupEventListeners() {
  // Buscador
  searchInputEl.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderEpisodes();
  });

  // Pestañas de Estado (Todos, Pendientes, Vistos)
  statusTabsContainer.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      statusTabsContainer.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentStatusFilter = btn.dataset.status;
      renderEpisodes();
    });
  });

  // Botones de Tema
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.theme));
  });

  // Acciones Rápidas (Marcar/Desmarcar Temporada)
  document.getElementById('mark-season-btn').addEventListener('click', () => {
    let affected = 0;
    EPISODES_DATA.forEach(ep => {
      if (currentSeasonFilter === 'all' ||
        (currentSeasonFilter === 'Especiales' && ep.season === 'Especiales') ||
        String(ep.season) === currentSeasonFilter) {
        if (!watchedEpisodes.has(ep.id)) {
          watchedEpisodes.add(ep.id);
          affected++;
        }
      }
    });
    saveWatchedData();
    renderEpisodes();
    showToast(`✨ Se marcaron ${affected} episodios como vistos`);
  });

  document.getElementById('unmark-season-btn').addEventListener('click', () => {
    let affected = 0;
    EPISODES_DATA.forEach(ep => {
      if (currentSeasonFilter === 'all' ||
        (currentSeasonFilter === 'Especiales' && ep.season === 'Especiales') ||
        String(ep.season) === currentSeasonFilter) {
        if (watchedEpisodes.has(ep.id)) {
          watchedEpisodes.delete(ep.id);
          affected++;
        }
      }
    });
    saveWatchedData();
    renderEpisodes();
    showToast(`🧹 Se desmarcaron ${affected} episodios`);
  });

  // Modal Sincronización (Exportar/Importar)
  openSyncBtn.addEventListener('click', () => {
    const exportCode = btoa(JSON.stringify(Array.from(watchedEpisodes)));
    syncTextarea.value = exportCode;
    syncModal.classList.add('active');
  });

  closeSyncBtn.addEventListener('click', () => {
    syncModal.classList.remove('active');
  });

  copySyncBtn.addEventListener('click', () => {
    syncTextarea.select();
    navigator.clipboard.writeText(syncTextarea.value);
    showToast("📋 ¡Código copiado!");
  });

  importSyncBtn.addEventListener('click', () => {
    const code = syncTextarea.value.trim();
    if (!code) return;
    try {
      const jsonStr = atob(code);
      const arr = JSON.parse(jsonStr);
      if (Array.isArray(arr)) {
        watchedEpisodes = new Set(arr);
        saveWatchedData();
        renderEpisodes();
        syncModal.classList.remove('active');
        showToast("💖 ¡Progreso sincronizado!");
      } else {
        throw new Error("Formato inválido");
      }
    } catch (e) {
      alert("El código no es válido.");
    }
  });
}

// --- Toast Messenger ---
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
  }, 3500);
}
