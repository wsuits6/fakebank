/**
 * NorthBridge Bank — Online Banking Portal
 * app.js
 */

const API_URL = 'https://jsonplaceholder.typicode.com/posts';

const CATEGORIES = [
  'Transfer', 'Purchase', 'Deposit', 'Withdrawal',
  'Subscription', 'Refund', 'Payment', 'ATM'
];

const STATUSES = ['completed', 'completed', 'completed', 'pending', 'failed'];

const DESCRIPTIONS = [
  'Amazon.com Purchase', 'Starbucks Coffee', 'Netflix Subscription', 'Uber Ride',
  'Whole Foods Market', 'Apple App Store', 'Venmo Transfer', 'Spotify Premium',
  'Shell Gas Station', 'Target Purchase', 'Payroll Deposit', 'Rent Payment',
  'Electric Bill', 'Internet Service', 'Gym Membership', 'Restaurant Charge',
  'ATM Withdrawal', 'Zelle Transfer', 'Insurance Premium', 'Pharmacy Purchase',
  'Delta Airlines', 'Hotel Marriott', 'Costco Wholesale', 'Home Depot',
  'Direct Deposit - Employer', 'Interest Credit', 'Wire Transfer', 'Check Deposit'
];

const session = {
  loggedIn: false,
  username: null,
};

// ── Utilities ──────────────────────────────────────────────────

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fakeMoney(id) {
  const isCredit = id % 3 === 0;
  const amount = (Math.random() * 900 + 10).toFixed(2);
  return {
    text:     isCredit ? `+$${amount}` : `-$${amount}`,
    cssClass: isCredit ? 'credit' : 'debit',
  };
}

function fakeDate(id) {
  const daysAgo = id * 2;
  const d = new Date();
  d.setDate(d.getDate() - (daysAgo % 90));
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function show(id) { document.getElementById(id).classList.remove('hidden'); }
function hide(id) { document.getElementById(id).classList.add('hidden'); }

// ── Page Navigation ────────────────────────────────────────────

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + pageId).classList.add('active');
  window.scrollTo(0, 0);
}

// ── Password Toggle ────────────────────────────────────────────

function togglePassword() {
  const input = document.getElementById('password');
  input.type = input.type === 'password' ? 'text' : 'password';
}

// ── Login ──────────────────────────────────────────────────────

function handleLogin() {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();

  const btn = document.getElementById('btn-login');

  if (!username || !password) {
    showLoginError('Please enter your username and password.');
    return;
  }

  // Simulate loading state
  btn.disabled = true;
  btn.textContent = 'Signing in…';

  setTimeout(() => {
    session.loggedIn = true;
    session.username = username;

    // Derive initials for avatar
    const parts = username.split(/[\s._@-]/);
    const initials = parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : username.slice(0, 2).toUpperCase();

    document.getElementById('topbar-avatar').textContent = initials;
    document.getElementById('topbar-user').textContent = username;
    document.getElementById('greeting-name').textContent = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);

    btn.disabled = false;
    btn.textContent = 'Sign In Securely';

    showPage('dashboard');
    loadTransactions();
  }, 900);
}

function showLoginError(msg) {
  let err = document.getElementById('login-error');
  if (!err) {
    err = document.createElement('div');
    err.id = 'login-error';
    err.style.cssText = 'background:#fdf0ee;border:1px solid rgba(192,57,43,.25);border-radius:6px;padding:10px 14px;font-size:.875rem;color:#c0392b;font-weight:500;';
    const card = document.querySelector('.login-card');
    const btn = document.getElementById('btn-login');
    card.insertBefore(err, btn);
  }
  err.textContent = msg;
}

// ── Logout ─────────────────────────────────────────────────────

function handleLogout() {
  session.loggedIn = false;
  session.username = null;
  clearTransactions();
  showPage('landing');
}

// ── Load Transactions ──────────────────────────────────────────

async function loadTransactions() {
  const btn = document.getElementById('btn-load');
  btn.disabled = true;
  btn.textContent = 'Loading…';

  hide('tx-container');
  hide('tx-empty');

  const statusEl = document.getElementById('tx-status');
  statusEl.className = 'tx-status';
  statusEl.textContent = 'Fetching recent transactions…';
  show('tx-status');

  const logEl = document.getElementById('log-content');
  const badgeEl = document.getElementById('log-status-badge');
  show('network-log');

  badgeEl.className = 'log-badge pending';
  badgeEl.textContent = 'PENDING';

  logEl.innerHTML =
    renderLogLine('label', '► GET ' + API_URL) +
    renderLogLine('key', 'Authorization', 'Bearer nb_sess_••••••••••••••••') +
    renderLogLine('key', 'Accept',        'application/json') +
    renderLogLine('key', 'X-Account-ID',  'acct_4242xxxx8819');

  let rawData, response;

  try {
    response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }

    rawData = await response.json();

    badgeEl.className = 'log-badge ok';
    badgeEl.textContent = `${response.status} OK`;

    logEl.innerHTML +=
      renderLogLine('label', '◄ RESPONSE') +
      renderLogLine('key', 'Status',       `${response.status} ${response.statusText}`) +
      renderLogLine('key', 'Content-Type', response.headers.get('content-type')) +
      renderLogLine('key', 'Records',      `${rawData.length} transactions`) +
      renderLogLine('ok',  '✓ Transactions loaded successfully');

    statusEl.textContent = `Showing ${Math.min(rawData.length, 20)} of ${rawData.length} transactions`;
    renderTransactions(rawData.slice(0, 20));

  } catch (err) {
    badgeEl.className = 'log-badge err';
    badgeEl.textContent = 'ERROR';
    logEl.innerHTML += renderLogLine('err', `✗ ${err.message}`);
    statusEl.textContent = `Unable to load transactions. Please try again.`;
    show('tx-empty');
  }

  btn.disabled = false;
  btn.textContent = 'Load Transactions';
}

// ── Render Log Line ────────────────────────────────────────────

function renderLogLine(type, key, value) {
  if (type === 'key') {
    return `<span class="log-line"><span class="log-key">${key.padEnd(18)}</span><span class="log-val">${value}</span></span>`;
  }
  if (type === 'label') return `<span class="log-line log-label">${key}</span>`;
  if (type === 'ok')    return `<span class="log-line log-ok">${key}</span>`;
  if (type === 'err')   return `<span class="log-line log-err">${key}</span>`;
  return '';
}

// ── Render Transactions ────────────────────────────────────────

function renderTransactions(data) {
  const tbody = document.getElementById('tx-body');
  tbody.innerHTML = '';

  data.forEach((item) => {
    const money    = fakeMoney(item.id);
    const date     = fakeDate(item.id);
    const category = randomPick(CATEGORIES);
    const status   = randomPick(STATUSES);
    const desc     = randomPick(DESCRIPTIONS);

    const badgeClass = { completed: 'badge-completed', pending: 'badge-pending', failed: 'badge-failed' }[status] || 'badge-completed';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="tx-date">${date}</td>
      <td class="tx-desc" title="${desc}">${desc}</td>
      <td class="tx-category">${category}</td>
      <td class="tx-amount ${money.cssClass}">${money.text}</td>
      <td><span class="tx-status-badge ${badgeClass}">${status.charAt(0).toUpperCase() + status.slice(1)}</span></td>
    `;
    tbody.appendChild(tr);
  });

  show('tx-container');
  hide('tx-empty');
}

// ── Clear Transactions ─────────────────────────────────────────

function clearTransactions() {
  hide('tx-container');
  hide('tx-status');
  hide('network-log');
  show('tx-empty');
  document.getElementById('tx-body').innerHTML = '';
  document.getElementById('log-content').innerHTML = '';
}

// ── Keyboard Shortcuts ─────────────────────────────────────────

document.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    const loginPage = document.getElementById('page-login');
    if (loginPage && loginPage.classList.contains('active')) {
      handleLogin();
    }
  }
});

// ── Init ───────────────────────────────────────────────────────

(function init() {
  // Intentionally minimal console output — nothing to see here
  console.log('%cNorthBridge Bank Online Banking', 'color:#003087;font-weight:bold;font-size:14px');
  console.log('%cSecure session initialized.', 'color:#6b7585;font-size:12px');
})();
