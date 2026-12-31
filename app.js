const STORAGE_KEY = 'dartzaehler-data-v1';
const DEFAULT_DATA = {
  theme: 'dark',
  players: ['Adrian', 'Ute', 'Michael'],
  mode: 'x01',
  statsMode: 'x01',
  historyMode: 'all',
  score: 501,
  setsToWin: 1,
  legsToWin: 1,
  doubleOut: true,
  games: [],
  activeTab: 'home',
  dateFilter: 'all',
  randomOrder: false
};

const icons = {
  home: '<svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/></svg>',
  players: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"/></svg>',
  stats: '<svg viewBox="0 0 24 24"><path d="M4 20v-6h4v6zm6 0V9h4v11zm6 0V4h4v16z"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 12H2m20 0h-2M12 4V2m0 20v-2M5.6 5.6 4.2 4.2m15.6 15.6-1.4-1.4m0-12.8 1.4-1.4M4.2 19.8l1.4-1.4"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6"/></svg>'
};

let data = loadData();
let view = 'app';
let game = null;
let multiplier = 1;
let toastTimer;
let pendingAppUpdate = false;
let refreshingForUpdate = false;
const root = document.querySelector('#app');

function loadData() {
  try {
    return { ...DEFAULT_DATA, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_DATA };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function applyTheme() {
  document.documentElement.dataset.theme = data.theme;
  document.querySelector('meta[name="theme-color"]').content = data.theme === 'dark' ? '#1d1d1f' : '#ffffff';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function header(title, action = '') {
  return `<header class="topbar"><h1>${title}</h1><div class="top-actions">${action}</div></header>`;
}

function nav() {
  const items = [['home', 'Start'], ['players', 'Spieler'], ['stats', 'Statistiken'], ['history', 'Alle Spiele'], ['settings', 'Einstellungen']];
  return `<nav class="bottom-nav" aria-label="Hauptnavigation">${items.map(([id, label]) => `<button class="nav-item ${data.activeTab === id ? 'active' : ''}" data-tab="${id}" aria-label="${label}">${icons[id]}<span>${label}</span></button>`).join('')}</nav>`;
}

function render() {
  applyTheme();
  if (pendingAppUpdate && !game) {
    refreshingForUpdate = true;
    location.reload();
    return;
  }
  if (view === 'game' && game) {
    renderGame();
    return;
  }
  const views = { home: renderHome, players: renderPlayers, stats: renderStats, history: renderHistory, settings: renderSettings };
  root.innerHTML = `${views[data.activeTab]()}${nav()}${renderModal()}`;
}

function renderHome() {
  const selected = data.players;
  const roster = selected.map((name, index) => `<div class="player-row selected"><span class="row-icon dart">↗</span><span class="player-name">${escapeHtml(name)}</span><button class="text-button" data-action="remove-home-player" data-index="${index}" aria-label="${escapeHtml(name)} entfernen">×</button></div>`).join('');
  return `${header('Dart Zähler', `<button class="icon-button" data-action="share" aria-label="Teilen">↥</button>`)}
    <main class="main-content">
      <div class="segmented" aria-label="Spielart"><button data-mode="x01" class="${data.mode === 'x01' ? 'active' : ''}" type="button">X01</button><button data-mode="cricket" class="${data.mode === 'cricket' ? 'active' : ''}" type="button">Cricket</button></div>
      ${data.mode === 'x01' ? `<div class="setup-strip">
        <label class="setup-cell"><div class="setup-label">Punkte</div><select id="score-select" aria-label="Startpunkte">${[301, 501, 701, 901].map((n) => `<option ${data.score === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="setup-cell"><div class="setup-label">Check-Out</div><div class="setup-value">${data.doubleOut ? 'Double Out' : 'Straight Out'}</div></div>
        <label class="setup-cell"><div class="setup-label">Sätze</div><select id="sets-to-win" aria-label="Sätze bis zum Matchsieg">${[1, 2, 3, 4, 5, 7, 9].map((n) => `<option value="${n}" ${data.setsToWin === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="setup-cell"><div class="setup-label">Satz/Leg</div><div class="setup-value">First to</div></div>
        <div class="setup-cell"><div class="setup-label">Check-In</div><div class="setup-value">Straight In</div></div>
        <label class="setup-cell"><div class="setup-label">Legs</div><select id="legs-to-win" aria-label="Legs bis zum Satzsieg">${[1, 2, 3, 4, 5, 7, 9].map((n) => `<option value="${n}" ${data.legsToWin === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>` : '<p class="mode-hint">20 bis 15 und Bull schließen. Wer alle Felder geschlossen und die meisten Punkte hat, gewinnt.</p>'}
      <div class="player-picker">
        <div class="player-picker-head"><span>Spieler</span><div class="inline-actions"><button class="small-action" data-action="random-order">⇄ Zufällig</button><button class="small-action" data-action="add-player">＋ Hinzufügen</button></div></div>
        <div class="player-list">${roster || '<p class="empty-state">Füge Spieler hinzu, um zu starten.</p>'}</div>
      </div>
      <button class="start-button" data-action="start-game">START</button>
    </main>`;
}

function renderPlayers() {
  const rows = data.players.map((name, index) => `<div class="simple-row"><span class="row-icon dart">↗</span><span class="player-name">${escapeHtml(name)}</span><button class="text-button" data-action="rename-player" data-index="${index}" aria-label="${escapeHtml(name)} bearbeiten">Bearbeiten</button><button class="text-button" data-action="delete-player" data-index="${index}" aria-label="${escapeHtml(name)} löschen">${icons.trash}</button></div>`).join('');
  return `${header('Spieler', `<button class="icon-button" data-action="add-player" aria-label="Spieler hinzufügen">＋</button>`)}<main class="main-content list-page">${rows || '<p class="empty-state">Noch keine Spieler.</p>'}</main>`;
}

function filteredGames() {
  const cutoff = { today: 1, week: 7, month: 30 }[data.dateFilter];
  const since = cutoff ? Date.now() - cutoff * 86400000 : 0;
  return data.games.filter((item) => (item.mode || 'x01') === data.statsMode && item.date >= since);
}

function renderStats() {
  const games = filteredGames();
  const rows = data.players.map((name, index) => {
    const mine = games.filter((item) => item.players.includes(name));
    const won = mine.filter((item) => item.winner === name).length;
    const legs = mine.reduce((sum, item) => sum + (item.legs?.[name] || 0), 0);
    const legsWon = mine.reduce((sum, item) => sum + (item.winner === name ? 1 : 0), 0);
    return `<tr><td>${index + 1}. ${escapeHtml(name)}</td><td>${mine.length}</td><td>${won}</td><td>${mine.length ? (won / mine.length * 100).toFixed(2) : '0.00'}%</td><td>${legs}</td><td>${legsWon}</td></tr>`;
  }).join('');
  return `${header('Statistiken', `<button class="icon-button" data-action="filter-info" aria-label="Zeitraum">☰</button>`)}<main class="main-content">
    <div class="stats-filters"><div class="segmented"><button data-stats-mode="x01" class="${data.statsMode === 'x01' ? 'active' : ''}">X01</button><button data-stats-mode="cricket" class="${data.statsMode === 'cricket' ? 'active' : ''}">Cricket</button></div><div class="segmented">${[['today', 'Heute'], ['week', '7 Tage'], ['month', '30 Tage'], ['all', 'Ganze Zeit']].map(([key, text]) => `<button data-filter="${key}" class="${data.dateFilter === key ? 'active' : ''}">${text}</button>`).join('')}</div></div>
    <h2 class="section-title">Spiele</h2><div class="stats-table-wrap"><table class="stats-table"><thead><tr><th>Spieler</th><th>Spiele</th><th>Siege</th><th>Siege %</th><th>Legs</th><th>Legs won</th></tr></thead><tbody>${rows || `<tr><td colspan="6">Noch keine Spiele</td></tr>`}</tbody></table></div>
    <h2 class="section-title">Legs</h2><div class="stats-table-wrap"><table class="stats-table"><thead><tr><th>Spieler</th><th>Legs</th><th>Legs won</th><th>Siege %</th></tr></thead><tbody>${data.players.map((name, index) => { const mine = games.filter((item) => item.players.includes(name)); const wins = mine.filter((item) => item.winner === name).length; return `<tr><td>${index + 1}. ${escapeHtml(name)}</td><td>${mine.length}</td><td>${wins}</td><td>${mine.length ? (wins / mine.length * 100).toFixed(1) : '0.0'}%</td></tr>`; }).join('')}</tbody></table></div>
  </main>`;
}

function renderHistory() {
  const games = [...data.games].filter((item) => data.historyMode === 'all' || (item.mode || 'x01') === data.historyMode).reverse();
  const cards = games.map((item) => `<article class="game-card"><div class="game-card-head"><span>${new Date(item.date).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</span><span class="result">${escapeHtml(item.winner ? `${item.winner} gewinnt` : 'Abgebrochen')}</span></div><div class="game-meta">${item.mode === 'cricket' ? 'Cricket' : `X01 (${item.startScore}, ${item.doubleOut ? 'Double Out' : 'Straight Out'})`}</div>${item.players.map((name, index) => `<div class="game-result-row"><span>${index + 1}. ${escapeHtml(name)}</span><span class="muted">${item.winner === name ? 'Sieger' : ''}</span><strong>${item.finalScores?.[name] ?? '–'}</strong></div>`).join('')}</article>`).join('');
  return `${header('Alle Spiele', `<button class="icon-button" data-action="clear-history" aria-label="Verlauf löschen">${icons.trash}</button>`)}<main class="main-content"><div class="segmented history-filter"><button data-history-mode="all" class="${data.historyMode === 'all' ? 'active' : ''}">Alle Spiele</button><button data-history-mode="x01" class="${data.historyMode === 'x01' ? 'active' : ''}">X01</button><button data-history-mode="cricket" class="${data.historyMode === 'cricket' ? 'active' : ''}">Cricket</button></div>${cards || '<p class="empty-state">Deine gespielten Partien erscheinen hier.</p>'}</main>`;
}

function renderSettings() {
  return `${header('Einstellungen')}<main class="main-content">
    <label class="setting-row"><span>Farbschema</span><select id="theme-select"><option value="dark" ${data.theme === 'dark' ? 'selected' : ''}>Dunkel</option><option value="light" ${data.theme === 'light' ? 'selected' : ''}>Hell</option></select></label>
    <label class="setting-row"><span>Double Out</span><input id="double-out" type="checkbox" ${data.doubleOut ? 'checked' : ''}></label>
    <label class="setting-row"><span>Startpunkte</span><select id="settings-score">${[301, 501, 701, 901].map((n) => `<option ${data.score === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="setting-row"><span>Sätze bis Matchsieg</span><select id="settings-sets">${[1, 2, 3, 4, 5, 7, 9].map((n) => `<option value="${n}" ${data.setsToWin === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="setting-row"><span>Legs bis Satzsieg</span><select id="settings-legs">${[1, 2, 3, 4, 5, 7, 9].map((n) => `<option value="${n}" ${data.legsToWin === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="settings-actions"><button class="subtle-button" data-action="export-data">Daten exportieren</button><button class="subtle-button danger-button" data-action="reset-data">Alle Daten löschen</button></div>
  </main>`;
}

function newGame() {
  if (data.players.length < 1) return toast('Füge zuerst mindestens einen Spieler hinzu.');
  const players = [...data.players];
  if (data.randomOrder) players.sort(() => Math.random() - 0.5);
  game = {
    mode: data.mode,
    players,
    scores: Object.fromEntries(players.map((name) => [name, data.mode === 'x01' ? Number(data.score) : 0])),
    marks: Object.fromEntries(players.map((name) => [name, Object.fromEntries(['20', '19', '18', '17', '16', '15', 'B'].map((target) => [target, 0]))])),
    current: 0,
    darts: [],
    visits: [],
    lastDarts: Object.fromEntries(players.map((name) => [name, []])),
    setWins: Object.fromEntries(players.map((name) => [name, 0])),
    legWins: Object.fromEntries(players.map((name) => [name, 0])),
    totalLegWins: Object.fromEntries(players.map((name) => [name, 0])),
    setsToWin: Number(data.setsToWin) || 1,
    legsToWin: Number(data.legsToWin) || 1,
    startScore: Number(data.score)
  };
  view = 'game';
  multiplier = 1;
  render();
}

function getCheckoutRoute(score, dartsAvailable = 3) {
  if (!Number.isInteger(score) || score <= 0 || score > 170 || dartsAvailable < 1) return null;

  const singleThrows = Array.from({ length: 20 }, (_, index) => ({ score: index + 1, label: `S${index + 1}` })).reverse();
  const doubleThrows = Array.from({ length: 20 }, (_, index) => ({ score: (index + 1) * 2, label: `D${index + 1}` })).reverse();
  const tripleThrows = Array.from({ length: 20 }, (_, index) => ({ score: (index + 1) * 3, label: `T${index + 1}` })).reverse();
  const bullThrows = [{ score: 25, label: '25' }, { score: 50, label: 'Bull' }];
  const finishes = data.doubleOut ? [...doubleThrows, { score: 50, label: 'Bull' }] : [...singleThrows, ...doubleThrows, ...tripleThrows, ...bullThrows];
  const setupThrows = score <= 50
    ? [...singleThrows, ...tripleThrows, ...doubleThrows, ...bullThrows]
    : [...tripleThrows, ...singleThrows, ...doubleThrows, ...bullThrows];

  function findRoute(remaining, dartsLeft, route, minimumFinish) {
    if (dartsLeft === 1) {
      const finish = finishes.find((dart) => dart.score === remaining && dart.score >= minimumFinish);
      return finish ? [...route, finish.label] : null;
    }
    for (const dart of setupThrows) {
      if (dart.score >= remaining) continue;
      const result = findRoute(remaining - dart.score, dartsLeft - 1, [...route, dart.label], minimumFinish);
      if (result) return result;
    }
    return null;
  }

  for (let darts = 1; darts <= Math.min(3, dartsAvailable); darts++) {
    const preferredRoute = findRoute(score, darts, [], data.doubleOut ? 20 : 0);
    if (preferredRoute) return preferredRoute;
    if (data.doubleOut) {
      const fallbackRoute = findRoute(score, darts, [], 0);
      if (fallbackRoute) return fallbackRoute;
    }
  }
  return null;
}

function getPlayerStats(name) {
  const completedVisits = game.visits.filter((visit) => visit.player === name);
  const activeVisit = game.players[game.current] === name ? game.darts : [];
  const dartsThrown = completedVisits.reduce((sum, visit) => sum + (visit.darts?.length || 0), 0)
    + activeVisit.length;
  const pointsScored = completedVisits.reduce((sum, visit) => sum + visit.points, 0)
    + activeVisit.reduce((sum, dart) => sum + dart.points, 0);
  return { dartsThrown, average: dartsThrown ? (pointsScored * 3 / dartsThrown).toFixed(2) : '0.00' };
}

function renderGame() {
  const currentName = game.players[game.current];
  const cards = game.players.map((name, index) => {
    const isActive = index === game.current;
    const currentVisit = isActive ? game.darts.map((dart) => dart.label) : [];
    const recent = (currentVisit.length ? currentVisit : game.lastDarts[name]).slice(-3);
    const boxes = [0, 1, 2].map((i) => `<span class="dart-box">${recent[i] || ''}</span>`).join('');
    const stats = getPlayerStats(name);
    const visitScore = isActive ? game.darts.reduce((sum, dart) => sum + dart.points, 0) : 0;
    const dartsAvailable = isActive ? 3 - game.darts.length : 3;
    const checkout = game.mode === 'x01' ? getCheckoutRoute(game.scores[name], dartsAvailable) : null;
    const marks = game.mode === 'cricket' ? `<div class="score-details cricket-marks">${['20', '19', '18', '17', '16', '15', 'B'].map((target) => `${target} ${'●'.repeat(Math.min(3, game.marks[name][target]))}${'○'.repeat(Math.max(0, 3 - game.marks[name][target]))}`).join('　')}</div>` : '';
    return `<article class="score-card ${isActive ? 'active' : ''}"><div class="score-left"><strong>${game.scores[name]}</strong><span>${escapeHtml(name)}</span></div><div class="score-right"><div class="score-play"><div class="dart-boxes">${boxes}</div><div class="visit-score">${visitScore}</div>${checkout ? `<div class="checkout-route" aria-label="Checkout-Vorschlag">${checkout.join(' ')}</div>` : ''}</div><div class="player-stats"><div>Sätze: ${game.setWins[name]} Legs: ${game.legWins[name]}</div><div><span class="stat-dart">↗</span> ${stats.dartsThrown}</div><div>Ø ${stats.average}</div></div>${marks}</div></article>`;
  }).join('');
  const cricket = game.mode === 'cricket';
  const numbers = cricket ? [20, 19, 18, 17, 16, 15, 25] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25];
  const keypad = numbers.map((number) => `<button data-number="${number}">${cricket && number === 25 ? 'BULL' : number}</button>`).join('');
  root.innerHTML = `<main class="game-screen"><div class="game-top"><button data-action="exit-game" aria-label="Zurück">${icons.back}</button><span>${cricket ? 'CRICKET' : game.startScore}</span><button data-action="finish-game" aria-label="Spiel beenden">✓</button></div><div class="game-subtitle">${cricket ? '20 bis 15 und Bull · 3 Treffer zum Schließen' : `${game.startScore}, ${data.doubleOut ? 'Double Out' : 'Straight Out'}, First to ${game.setsToWin} Sätze, ${game.legsToWin} Legs`}</div><div class="turn-banner">${escapeHtml(currentName)} ist dran</div><section class="scoreboard">${cards}</section></main><section class="score-pad"><div class="visit-total">${multiplier === 1 ? (game.darts.length ? `Aufnahme ${game.darts.reduce((sum, dart) => sum + dart.points, 0)} · ${game.darts.length}/3` : 'Punkte werfen') : `×${multiplier} ausgewählt`}${game.darts.length ? '<button class="end-visit" data-action="end-visit">Aufnahme beenden</button>' : ''}</div><div class="key-grid ${cricket ? 'cricket-grid' : ''}">${keypad}${cricket ? '' : '<button class="zero-key" data-number="0">0</button>'}<button class="multiplier" data-multiplier="2">DOUBLE</button><button class="multiplier triple" data-multiplier="3">TRIPLE</button><button class="undo-key" data-action="undo" aria-label="Rückgängig"><span>↶</span></button></div></section>${renderModal()}`;
}

function throwDart(number) {
  if (game.mode === 'cricket') return throwCricket(number);
  const name = game.players[game.current];
  const points = number * multiplier;
  const next = game.scores[name] - points;
  const isDouble = multiplier === 2 || number === 25 && multiplier === 2;
  const bust = next < 0 || data.doubleOut && next === 1 || data.doubleOut && next === 0 && !isDouble;
  game.darts.push({ number, multiplier, points: bust ? 0 : points, label: number === 0 ? '0' : `${multiplier === 1 ? '' : multiplier === 2 ? 'D' : 'T'}${number}`, previousScore: game.scores[name], bust });
  multiplier = 1;
  if (bust) {
    const visitDarts = [...game.darts];
    game.scores[name] = visitDarts[0].previousScore;
    game.visits.push({ player: name, points: 0, darts: visitDarts, bust: true });
    game.lastDarts[name] = visitDarts.map((dart) => dart.label);
    game.darts = [];
    advancePlayer();
    return toast(`${name}: Bust`);
  }
  game.scores[name] = next;
  if (next === 0) return completeLeg(name);
  if (game.darts.length >= 3) endVisit();
  else render();
}

function throwCricket(number) {
  const name = game.players[game.current];
  const target = number === 25 ? 'B' : String(number);
  const value = number === 25 ? 25 : number;
  const previousMarks = game.marks[name][target];
  const previousScore = game.scores[name];
  const opponentOpen = game.players.some((player) => player !== name && game.marks[player][target] < 3);
  const closingMarks = Math.min(3 - previousMarks, multiplier);
  const scoringMarks = Math.max(0, multiplier - closingMarks);
  const points = opponentOpen ? scoringMarks * value : 0;
  game.marks[name][target] += closingMarks;
  game.scores[name] += points;
  game.darts.push({ number, multiplier, points, label: `${multiplier === 1 ? '' : multiplier === 2 ? 'D' : 'T'}${target}`, previousScore, target, previousMarks });
  multiplier = 1;
  const closedAll = ['20', '19', '18', '17', '16', '15', 'B'].every((item) => game.marks[name][item] >= 3);
  const leads = game.players.every((player) => player === name || game.scores[name] >= game.scores[player]);
  if (closedAll && leads) return completeLeg(name);
  if (game.darts.length >= 3) endVisit();
  else render();
}

function endVisit() {
  const name = game.players[game.current];
  game.visits.push({ player: name, points: game.darts.reduce((sum, dart) => sum + dart.points, 0), darts: [...game.darts], bust: false });
  game.lastDarts[name] = game.darts.map((dart) => dart.label);
  game.darts = [];
  advancePlayer();
}

function completeLeg(winner) {
  const previousState = {
    scores: { ...game.scores },
    marks: Object.fromEntries(game.players.map((name) => [name, { ...game.marks[name] }])),
    setWins: { ...game.setWins },
    legWins: { ...game.legWins },
    totalLegWins: { ...game.totalLegWins }
  };
  const darts = [...game.darts];
  game.visits.push({ player: winner, points: darts.reduce((sum, dart) => sum + dart.points, 0), darts, completedLeg: true, previousState });
  game.lastDarts[winner] = darts.map((dart) => dart.label);
  game.darts = [];
  game.legWins[winner] += 1;
  game.totalLegWins[winner] += 1;

  const wonSet = game.legWins[winner] >= game.legsToWin;
  if (wonSet) {
    game.setWins[winner] += 1;
    game.legWins = Object.fromEntries(game.players.map((name) => [name, 0]));
  }
  if (game.setWins[winner] >= game.setsToWin) return finishGame(winner);

  game.scores = Object.fromEntries(game.players.map((name) => [name, game.mode === 'x01' ? game.startScore : 0]));
  game.marks = Object.fromEntries(game.players.map((name) => [name, Object.fromEntries(['20', '19', '18', '17', '16', '15', 'B'].map((target) => [target, 0]))]));
  game.current = game.players.indexOf(winner);
  multiplier = 1;
  render();
  toast(`${winner} gewinnt ${wonSet ? 'den Satz' : 'das Leg'}. Nächstes Leg startet.`);
}

function advancePlayer() {
  game.current = (game.current + 1) % game.players.length;
  render();
}

function undo() {
  if (game.darts.length) {
    const dart = game.darts.pop();
    const name = game.players[game.current];
    game.scores[name] = dart.previousScore;
    if (game.mode === 'cricket' && dart.target) game.marks[name][dart.target] = dart.previousMarks;
    render();
    return;
  }
  const visit = game.visits.pop();
  if (!visit) return;
  game.current = game.players.indexOf(visit.player);
  if (visit.completedLeg) {
    game.scores = visit.previousState.scores;
    game.marks = visit.previousState.marks;
    for (const dart of [...visit.darts].reverse()) {
      game.scores[visit.player] = dart.previousScore;
      if (game.mode === 'cricket' && dart.target) game.marks[visit.player][dart.target] = dart.previousMarks;
    }
    game.setWins = visit.previousState.setWins;
    game.legWins = visit.previousState.legWins;
    game.totalLegWins = visit.previousState.totalLegWins;
  } else if (visit.darts?.length) {
    for (const dart of [...visit.darts].reverse()) {
      game.scores[visit.player] = dart.previousScore;
      if (game.mode === 'cricket' && dart.target) game.marks[visit.player][dart.target] = dart.previousMarks;
    }
  } else {
    game.scores[visit.player] += visit.points;
  }
  game.lastDarts[visit.player] = [...game.visits].reverse().find((previousVisit) => previousVisit.player === visit.player)?.darts?.map((dart) => dart.label) || [];
  render();
}

function finishGame(winner) {
  const record = { date: Date.now(), mode: game.mode, startScore: game.startScore, doubleOut: data.doubleOut, setsToWin: game.setsToWin, legsToWin: game.legsToWin, sets: { ...game.setWins }, legs: { ...game.totalLegWins }, players: game.players, winner, finalScores: { ...game.scores } };
  data.games.push(record);
  saveData();
  game = null;
  view = 'app';
  data.activeTab = 'history';
  render();
  toast(`${winner} gewinnt!`);
}

let modal = null;
function renderModal() {
  if (!modal) return '';
  return `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true"><h2>${escapeHtml(modal.title)}</h2><p>${escapeHtml(modal.message)}</p><div class="modal-actions"><button data-action="cancel-modal">Abbrechen</button><button class="confirm" data-action="confirm-modal">${escapeHtml(modal.confirmText || 'Bestätigen')}</button></div></div></div>`;
}

function confirmAction(title, message, action, confirmText) {
  modal = { title, message, action, confirmText };
  render();
}

function toast(message) {
  clearTimeout(toastTimer);
  document.querySelector('.toast')?.remove();
  const element = document.createElement('div');
  element.className = 'toast';
  element.setAttribute('role', 'status');
  element.textContent = message;
  document.body.append(element);
  toastTimer = setTimeout(() => element.remove(), 2200);
}

function addPlayer() {
  const name = prompt('Name des Spielers');
  if (!name?.trim()) return;
  const cleanName = name.trim().slice(0, 30);
  if (data.players.some((player) => player.toLowerCase() === cleanName.toLowerCase())) return toast('Dieser Spieler existiert bereits.');
  data.players.push(cleanName);
  saveData();
  render();
}

root.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (tab) { data.activeTab = tab.dataset.tab; saveData(); render(); return; }
  const filter = event.target.closest('[data-filter]');
  if (filter) { data.dateFilter = filter.dataset.filter; saveData(); render(); return; }
  const mode = event.target.closest('[data-mode]');
  if (mode) { data.mode = mode.dataset.mode; saveData(); render(); return; }
  const statsMode = event.target.closest('[data-stats-mode]');
  if (statsMode) { data.statsMode = statsMode.dataset.statsMode; saveData(); render(); return; }
  const historyMode = event.target.closest('[data-history-mode]');
  if (historyMode) { data.historyMode = historyMode.dataset.historyMode; saveData(); render(); return; }
  const numberKey = event.target.closest('[data-number]');
  if (numberKey) { throwDart(Number(numberKey.dataset.number)); return; }
  const multiplierKey = event.target.closest('[data-multiplier]');
  if (multiplierKey) { multiplier = Number(multiplierKey.dataset.multiplier); render(); return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action === 'add-player') addPlayer();
  if (action === 'start-game') newGame();
  if (action === 'undo') undo();
  if (action === 'end-visit' && game?.darts.length) endVisit();
  if (action === 'cancel-modal') { modal = null; render(); }
  if (action === 'confirm-modal') { const run = modal?.action; modal = null; run?.(); }
  if (action === 'exit-game') confirmAction('Spiel verlassen?', 'Das aktuelle Spiel wird nicht gespeichert.', () => { game = null; view = 'app'; data.activeTab = 'home'; render(); }, 'Verlassen');
  if (action === 'finish-game') confirmAction('Spiel beenden?', 'Die Partie wird ohne Sieger im Verlauf gespeichert.', () => { data.games.push({ date: Date.now(), mode: game.mode, startScore: game.startScore, doubleOut: data.doubleOut, players: game.players, winner: '', finalScores: { ...game.scores } }); saveData(); game = null; view = 'app'; data.activeTab = 'history'; render(); }, 'Beenden');
  if (action === 'clear-history') confirmAction('Verlauf löschen?', 'Alle gespeicherten Spiele werden entfernt.', () => { data.games = []; saveData(); render(); }, 'Löschen');
  if (action === 'reset-data') confirmAction('Alle Daten löschen?', 'Spieler, Statistiken und Einstellungen werden zurückgesetzt.', () => { data = { ...DEFAULT_DATA, players: [] }; saveData(); render(); }, 'Zurücksetzen');
  if (action === 'delete-player') { const index = Number(event.target.closest('[data-index]').dataset.index); confirmAction('Spieler löschen?', `${data.players[index]} wird aus der Liste entfernt.`, () => { data.players.splice(index, 1); saveData(); render(); }, 'Löschen'); }
  if (action === 'remove-home-player') { const index = Number(event.target.closest('[data-index]').dataset.index); data.players.splice(index, 1); saveData(); render(); }
  if (action === 'rename-player') { const index = Number(event.target.closest('[data-index]').dataset.index); const name = prompt('Spielername', data.players[index]); if (name?.trim()) { data.players[index] = name.trim().slice(0, 30); saveData(); render(); } }
  if (action === 'random-order') { data.randomOrder = !data.randomOrder; toast(data.randomOrder ? 'Zufällige Reihenfolge aktiviert' : 'Zufällige Reihenfolge deaktiviert'); }
  if (action === 'cricket-info') { data.mode = 'cricket'; saveData(); render(); }
  if (action === 'filter-info') toast('Zeitraum über die Auswahl unten ändern.');
  if (action === 'share') { if (navigator.share) navigator.share({ title: 'Dart Zähler', url: location.href }).catch(() => {}); else toast('Im Browser-Menü „Teilen“ wählen.'); }
  if (action === 'export-data') { const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = 'dartzaehler-daten.json'; link.click(); URL.revokeObjectURL(link.href); }
});

root.addEventListener('change', (event) => {
  if (event.target.id === 'score-select' || event.target.id === 'settings-score') { data.score = Number(event.target.value); saveData(); render(); }
  if (event.target.id === 'sets-to-win' || event.target.id === 'settings-sets') { data.setsToWin = Number(event.target.value); saveData(); render(); }
  if (event.target.id === 'legs-to-win' || event.target.id === 'settings-legs') { data.legsToWin = Number(event.target.value); saveData(); render(); }
  if (event.target.id === 'theme-select') { data.theme = event.target.value; saveData(); render(); }
  if (event.target.id === 'double-out') { data.doubleOut = event.target.checked; saveData(); render(); }
});

document.addEventListener('keydown', (event) => {
  if (view !== 'game' || !game) return;
  if (/^[0-9]$/.test(event.key)) throwDart(Number(event.key));
  if (event.key === 'Backspace') undo();
});

if ('serviceWorker' in navigator) {
  let hasController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    if (refreshingForUpdate) return;
    if (game) {
      pendingAppUpdate = true;
      toast('Update bereit. Nach der Partie wird neu geladen.');
      return;
    }
    refreshingForUpdate = true;
    location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      const checkForUpdate = () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      };
      window.addEventListener('focus', checkForUpdate);
      document.addEventListener('visibilitychange', checkForUpdate);
      checkForUpdate();
    } catch {}
  });
}
render();