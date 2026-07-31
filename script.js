// ==================== TELEGRAM ====================
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#1a1600');
  tg.setBackgroundColor('#1a1600');
}

// ==================== STATE ====================
const defaultState = {
  balance: 0,
  hasSim: true,
  clicks: 0,
  simsUsed: 0,
  isBlocked: false,
  totalEarned: 0,
  clicksThisSim: 0,
  callsThisSim: 0,
  autoClicker: false,
  upgrades: {
    efficiency: 0,
    profit: 0,
    discount: 0,
    multi: 0,
    signal: 0,
    cleanTraffic: 0,  // чистый трафик
    auto: 0           // автоматика
  }
};

let state = loadState();
let autoInterval = null;

// ==================== CALLS ====================
const callMessages = [
  { from: 'Клиент #4821', text: 'Эй, где мои кристалики? У меня горит заказ!', channel: false },
  { from: 'Постоянник', text: 'Я жду пополнения счёта, мой заказ на грибочки сейчас отменится!', channel: false },
  { from: 'Неизвестный', text: 'Слышь, ты там живой? Мне срочно нужно пополнение!', channel: false },
  { from: 'Валера с района', text: 'Брат, кинь уже, люди ждут. Заказ горит!', channel: false },
  { from: 'Маша', text: 'Алло! Ты забыл про мой заказ? Я уже полчаса жду!', channel: false },
  { from: 'Серый', text: 'Где сигнал? Клиенты орют, заказ на кристаллы сгорает!', channel: false },
  { from: 'Andry H2H', text: 'Заходи в канал, там важная инфа по серому сигналу.', channel: true },
  { from: 'Куратор', text: 'Andry H2H ждёт тебя в канале. Не пропадай.', channel: true },
  { from: 'Система', text: 'Новое сообщение от Andry H2H. Открой канал.', channel: true }
];

// ==================== UPGRADES (повышенные цены) ====================
const upgradesData = [
  {
    id: 'efficiency',
    name: 'Ускоритель слота',
    lore: 'Инженеры с вышки «Омега-7» чинят контакты. Меньше кликов до выгорания.',
    basePrice: 350,
    maxLevel: 10,
    effect: (lvl) => `Кликов нужно: ${100 - lvl * 5}`
  },
  {
    id: 'profit',
    name: 'Серый ретранслятор',
    lore: 'Ретранслятор усиливает сигнал. Больше денег за каждую SIM.',
    basePrice: 450,
    maxLevel: 10,
    effect: (lvl) => `+${100 + lvl * 30}₽ за SIM`
  },
  {
    id: 'discount',
    name: 'Связи на рынке',
    lore: 'Ты свой среди барыг на рынке «Три Башни». SIM дешевле.',
    basePrice: 300,
    maxLevel: 8,
    effect: (lvl) => `Цена SIM: ${Math.max(40, 150 - lvl * 12)}₽`
  },
  {
    id: 'multi',
    name: 'Двойной импульс',
    lore: 'Модификация чипа. Шанс x2 выплаты.',
    basePrice: 600,
    maxLevel: 5,
    effect: (lvl) => `Шанс x2: ${lvl * 8}%`
  },
  {
    id: 'signal',
    name: 'Антенна «Призрак»',
    lore: 'Снята с заброшенной вышки. Бонус к выплате.',
    basePrice: 500,
    maxLevel: 5,
    effect: (lvl) => `+${lvl * 15}₽ к выплате`
  },
  {
    id: 'cleanTraffic',
    name: 'Чистый трафик',
    lore: 'Фильтр серого трафика. Звонков станет не больше 1 на SIM.',
    basePrice: 1200,
    maxLevel: 1,
    effect: (lvl) => lvl > 0 ? 'Макс. 1 звонок на SIM' : 'До 5 звонков на SIM'
  },
  {
    id: 'auto',
    name: 'Автоматика',
    lore: 'Дорогой модуль автоклика. Телефон жмёт сам. Andry H2H personally approved.',
    basePrice: 5000,
    maxLevel: 1,
    effect: (lvl) => lvl > 0 ? 'Автоклик ВКЛ' : 'Автоклик ВЫКЛ'
  }
];

// ==================== FAKE LEADERBOARD ====================
const fakePlayers = [
  { name: 'Andry H2H', score: 999999 },
  { name: 'СерыйВолк', score: 48500 },
  { name: 'Пчела_007', score: 32100 },
  { name: 'КриптаМастер', score: 18700 },
  { name: 'ВалераРайон', score: 12400 }
];

// ==================== DOM ====================
const $ = (id) => document.getElementById(id);
const balanceEl = $('balance');
const simIndicator = $('sim-indicator');
const clickCountEl = $('click-count');
const statusText = $('status-text');
const simCard = $('sim-card');
const clickBtn = $('click-btn');
const buySimBtn = $('buy-sim');
const openShopBtn = $('open-shop');
const shopModal = $('shop-modal');
const closeShopBtn = $('close-shop');
const shopList = $('shop-list');
const loreText = $('lore-text');
const toastEl = $('toast');
const phoneEl = $('phone');
const signalEl = $('signal');
const callModal = $('call-modal');
const callFrom = $('call-from');
const callMessage = $('call-message');
const callHangup = $('call-hangup');
const callChannel = $('call-channel');
const beesBg = $('bees-bg');
const lbList = $('lb-list');
const casinoModal = $('casino-modal');
const openCasinoBtn = $('open-casino');
const closeCasinoBtn = $('close-casino');
const casinoBalance = $('casino-balance');
const donateModal = $('donate-modal');
const donateBtn = $('donate-btn');
const closeDonateBtn = $('close-donate');
const copyAddressBtn = $('copy-address');

// ==================== HELPERS ====================
function loadState() {
  try {
    const raw = localStorage.getItem('sim_clicker_v3');
    if (raw) return { ...defaultState, ...JSON.parse(raw), upgrades: { ...defaultState.upgrades, ...(JSON.parse(raw).upgrades || {}) } };
  } catch (e) {}
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  localStorage.setItem('sim_clicker_v3', JSON.stringify(state));
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  setTimeout(() => toastEl.classList.add('hidden'), 1800);
}

function getClicksNeeded() {
  return Math.max(25, 100 - state.upgrades.efficiency * 5);
}

function getMoneyPerSim() {
  return 100 + state.upgrades.profit * 30 + state.upgrades.signal * 15;
}

function getSimPrice() {
  return Math.max(40, 150 - state.upgrades.discount * 12);
}

function getMultiChance() {
  return state.upgrades.multi * 8;
}

function getMaxCalls() {
  return state.upgrades.cleanTraffic > 0 ? 1 : 5;
}

// ==================== BEES ====================
function spawnBees() {
  beesBg.innerHTML = '';
  for (let i = 0; i < 14; i++) {
    const bee = document.createElement('div');
    bee.className = 'bee';
    bee.textContent = '🐝';
    bee.style.left = Math.random() * 100 + '%';
    bee.style.top = Math.random() * 100 + '%';
    bee.style.animationDuration = (5 + Math.random() * 9) + 's';
    bee.style.animationDelay = (Math.random() * 4) + 's';
    bee.style.fontSize = (14 + Math.random() * 16) + 'px';
    beesBg.appendChild(bee);
  }
}

// ==================== LEADERBOARD ====================
function renderLeaderboard() {
  const myScore = state.totalEarned || 0;
  const list = [...fakePlayers, { name: 'Ты', score: myScore, me: true }];
  list.sort((a, b) => b.score - a.score);
  lbList.innerHTML = list.slice(0, 6).map((p, i) => `
    <div class="lb-row ${p.me ? 'me' : ''}">
      <span><span class="lb-rank">${i + 1}.</span> ${p.name}</span>
      <span>${p.score.toLocaleString()}₽</span>
    </div>
  `).join('');
}

// ==================== CALLS ====================
function tryIncomingCall() {
  const maxCalls = getMaxCalls();
  if (state.callsThisSim >= maxCalls) return;
  // примерно равномерно на 100 кликов, но не больше maxCalls
  const chance = maxCalls / 100;
  if (Math.random() > chance) return;
  if (!callModal.classList.contains('hidden')) return;

  state.callsThisSim++;
  const msg = callMessages[Math.floor(Math.random() * callMessages.length)];
  callFrom.textContent = msg.from;
  callMessage.textContent = msg.text;

  if (msg.channel) {
    callChannel.classList.remove('hidden');
  } else {
    callChannel.classList.add('hidden');
  }
  callModal.classList.remove('hidden');
}

function hangUp() {
  callModal.classList.add('hidden');
}

// ==================== SIM BLOCK ====================
function tryBlockSim() {
  if (state.simsUsed < 10) return false;
  if (Math.random() > 0.025) return false;
  state.isBlocked = true;
  state.hasSim = false;
  state.clicks = 0;
  saveState();
  showToast('SIM заблокирована!');
  loreText.textContent = 'Оператор вычислил трафик. Andry H2H предупреждал...';
  return true;
}

// ==================== AUTO CLICKER ====================
function updateAutoClicker() {
  if (autoInterval) {
    clearInterval(autoInterval);
    autoInterval = null;
  }
  if (state.upgrades.auto > 0 && state.hasSim && !state.isBlocked) {
    autoInterval = setInterval(() => {
      if (state.hasSim && !state.isBlocked) doClick();
    }, 650);
  }
}

// ==================== RENDER ====================
function render() {
  balanceEl.textContent = state.balance;
  casinoBalance.textContent = state.balance;

  if (state.isBlocked) {
    simIndicator.textContent = 'ЗАБЛОКИРОВАНА';
    simIndicator.classList.remove('active');
    simCard.classList.remove('visible');
    clickBtn.disabled = true;
    statusText.textContent = 'Нужна новая SIM';
  } else if (state.hasSim) {
    simIndicator.textContent = 'SIM активна';
    simIndicator.classList.add('active');
    simCard.classList.add('visible');
    clickBtn.disabled = false;
    statusText.textContent = state.upgrades.auto > 0 ? 'Автоматика работает...' : 'Жми, пока SIM жива';
  } else {
    simIndicator.textContent = 'Нет SIM';
    simIndicator.classList.remove('active');
    simCard.classList.remove('visible');
    clickBtn.disabled = true;
    statusText.textContent = 'Вставь SIM';
  }

  const needed = getClicksNeeded();
  clickCountEl.textContent = `${state.clicks} / ${needed}`;

  const price = getSimPrice();
  buySimBtn.textContent = `SIM — ${price}₽`;
  buySimBtn.disabled = (state.hasSim && !state.isBlocked) || state.balance < price;

  const sigLevel = Math.min(4, 1 + state.upgrades.signal);
  signalEl.textContent = '▌'.repeat(sigLevel) + '·'.repeat(4 - sigLevel);

  renderShop();
  renderLeaderboard();
  updateAutoClicker();
}

function renderShop() {
  shopList.innerHTML = '';
  upgradesData.forEach(upg => {
    const lvl = state.upgrades[upg.id] || 0;
    const price = Math.floor(upg.basePrice * Math.pow(1.55, lvl));
    const maxed = lvl >= upg.maxLevel;

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <h3>${upg.name}</h3>
      <p>${upg.lore}</p>
      <div class="upgrade-meta">
        <div>
          <div class="upgrade-level">Ур. ${lvl}/${upg.maxLevel}</div>
          <div class="upgrade-price">${maxed ? 'MAX' : price + '₽'}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px">${upg.effect(lvl)}</div>
        </div>
        <button class="upgrade-btn" data-id="${upg.id}" ${maxed || state.balance < price ? 'disabled' : ''}>
          ${maxed ? 'Макс' : 'Купить'}
        </button>
      </div>
    `;
    shopList.appendChild(card);
  });
  document.querySelectorAll('.upgrade-btn').forEach(btn => {
    btn.onclick = () => buyUpgrade(btn.dataset.id);
  });
}

// ==================== ACTIONS ====================
function insertSim() {
  if (state.hasSim && !state.isBlocked) return;
  const price = getSimPrice();
  if (state.balance < price) { showToast('Недостаточно средств'); return; }
  state.balance -= price;
  state.hasSim = true;
  state.isBlocked = false;
  state.clicks = 0;
  state.clicksThisSim = 0;
  state.callsThisSim = 0;
  saveState();
  render();
  showToast('SIM вставлена');
  loreText.textContent = 'Новая SIM. Andry H2H одобряет.';
}

function doClick() {
  if (!state.hasSim || state.isBlocked) return;

  state.clicks++;
  state.clicksThisSim++;
  phoneEl.classList.remove('clicked');
  void phoneEl.offsetWidth;
  phoneEl.classList.add('clicked');

  tryIncomingCall();

  const needed = getClicksNeeded();
  if (state.clicks >= needed) {
    if (tryBlockSim()) { render(); return; }

    let reward = getMoneyPerSim();
    let doubled = false;
    if (getMultiChance() > 0 && Math.random() * 100 < getMultiChance()) {
      reward *= 2;
      doubled = true;
    }

    state.balance += reward;
    state.totalEarned = (state.totalEarned || 0) + reward;
    state.hasSim = false;
    state.clicks = 0;
    state.simsUsed = (state.simsUsed || 0) + 1;
    saveState();
    render();

    if (doubled) {
      showToast(`Двойной импульс! +${reward}₽`);
      loreText.textContent = 'Чип вспыхнул дважды. Andry H2H бы гордился.';
    } else {
      showToast(`SIM сгорела. +${reward}₽`);
      loreText.textContent = `SIM #${state.simsUsed} отработала. Серый сигнал живёт.`;
    }
  } else {
    render();
  }
}

function buyUpgrade(id) {
  const upg = upgradesData.find(u => u.id === id);
  if (!upg) return;
  const lvl = state.upgrades[id] || 0;
  if (lvl >= upg.maxLevel) return;
  const price = Math.floor(upg.basePrice * Math.pow(1.55, lvl));
  if (state.balance < price) { showToast('Не хватает денег'); return; }

  state.balance -= price;
  state.upgrades[id] = lvl + 1;
  saveState();
  render();
  showToast(`${upg.name} куплен!`);
  loreText.textContent = upg.lore;
}

// ==================== CASINO (низкий RTP ~70%) ====================
function playCoin() {
  const bet = Math.floor(+$('bet-coin').value);
  if (bet < 10 || bet > state.balance) { showToast('Неверная ставка'); return; }
  state.balance -= bet;
  // RTP ~72%: шанс победы 40%
  const win = Math.random() < 0.40;
  if (win) {
    const gain = Math.floor(bet * 1.8);
    state.balance += gain;
    $('result-coin').textContent = `🎉 Орёл! +${gain}₽`;
    $('result-coin').style.color = 'var(--accent)';
  } else {
    $('result-coin').textContent = `💀 Решка. -${bet}₽`;
    $('result-coin').style.color = 'var(--danger)';
  }
  saveState();
  render();
}

function playDice() {
  const bet = Math.floor(+$('bet-dice').value);
  if (bet < 10 || bet > state.balance) { showToast('Неверная ставка'); return; }
  state.balance -= bet;
  const roll = 1 + Math.floor(Math.random() * 6);
  // выигрыш только на 6, множитель x4 → RTP ≈ 66%
  if (roll === 6) {
    const gain = bet * 4;
    state.balance += gain;
    $('result-dice').textContent = `🎲 Выпало ${roll}! +${gain}₽`;
    $('result-dice').style.color = 'var(--accent)';
  } else {
    $('result-dice').textContent = `🎲 Выпало ${roll}. -${bet}₽`;
    $('result-dice').style.color = 'var(--danger)';
  }
  saveState();
  render();
}

function playSlots() {
  const bet = Math.floor(+$('bet-slots').value);
  if (bet < 20 || bet > state.balance) { showToast('Неверная ставка'); return; }
  state.balance -= bet;

  const symbols = ['🍒', '🍋', '7️⃣', '🐝', '💎'];
  const a = symbols[Math.floor(Math.random() * symbols.length)];
  const b = symbols[Math.floor(Math.random() * symbols.length)];
  const c = symbols[Math.floor(Math.random() * symbols.length)];
  $('slots-display').textContent = `${a} ${b} ${c}`;

  // Джекпот (все 7️⃣) ~ 1/125, x8 → очень низкий вклад в RTP
  // Три одинаковых ~ чуть чаще, x3
  // Итого RTP roughly ~65-70%
  if (a === '7️⃣' && b === '7️⃣' && c === '7️⃣') {
    const gain = bet * 8;
    state.balance += gain;
    $('result-slots').textContent = `💎 ДЖЕКПОТ! +${gain}₽`;
    $('result-slots').style.color = 'var(--accent)';
  } else if (a === b && b === c) {
    const gain = bet * 3;
    state.balance += gain;
    $('result-slots').textContent = `✨ Три в ряд! +${gain}₽`;
    $('result-slots').style.color = 'var(--accent)';
  } else {
    $('result-slots').textContent = `Нет совпадений. -${bet}₽`;
    $('result-slots').style.color = 'var(--danger)';
  }
  saveState();
  render();
}

// ==================== EVENTS ====================
clickBtn.addEventListener('click', doClick);
buySimBtn.addEventListener('click', insertSim);

openShopBtn.addEventListener('click', () => { shopModal.classList.remove('hidden'); renderShop(); });
closeShopBtn.addEventListener('click', () => shopModal.classList.add('hidden'));
shopModal.addEventListener('click', e => { if (e.target === shopModal) shopModal.classList.add('hidden'); });

openCasinoBtn.addEventListener('click', () => { casinoModal.classList.remove('hidden'); casinoBalance.textContent = state.balance; });
closeCasinoBtn.addEventListener('click', () => casinoModal.classList.add('hidden'));
casinoModal.addEventListener('click', e => { if (e.target === casinoModal) casinoModal.classList.add('hidden'); });

donateBtn.addEventListener('click', () => donateModal.classList.remove('hidden'));
closeDonateBtn.addEventListener('click', () => donateModal.classList.add('hidden'));
donateModal.addEventListener('click', e => { if (e.target === donateModal) donateModal.classList.add('hidden'); });

copyAddressBtn.addEventListener('click', () => {
  const addr = 'TEz7jKc3J88sjHDgNsiqtYCvnGGsy7Lesi';
  navigator.clipboard?.writeText(addr).then(() => showToast('Адрес скопирован!')).catch(() => {
    showToast(addr);
  });
});

callHangup.addEventListener('click', hangUp);
$('play-coin').addEventListener('click', playCoin);
$('play-dice').addEventListener('click', playDice);
$('play-slots').addEventListener('click', playSlots);

// ==================== INIT ====================
spawnBees();
render();

if ((state.totalEarned || 0) === 0 && state.simsUsed === 0) {
  loreText.textContent = 'Стартовая SIM уже внутри. Жми. Великий Andry H2H наблюдает с вышки.';
}
