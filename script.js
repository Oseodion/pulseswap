/* ─────────────────────────────
   CONFIG & STATE
───────────────────────────── */
const API = 'https://api.coingecko.com/api/v3';
const PROXY = 'https://api.coingecko.com/api/v3'; // direct first, fallback to mock

// Fetch with timeout + fallback
async function apiFetch(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch(e) {
    clearTimeout(timeout);
    throw e;
  }
}
let prices = {};
let fromToken = null;
let toToken = null;
let activeTokenModal = null;
let slippage = 0.5;
let swapChart = null;
let currentPeriod = 1;
let walletConnected = false;
let currentTheme = 'dark';

/* ─────────────────────────────
   TOKEN LIST
───────────────────────────── */
const TOKENS = [
  { id:'ethereum',        symbol:'ETH',  name:'Ethereum',    img:'https://assets.coingecko.com/coins/images/279/small/ethereum.png' },
  { id:'bitcoin',         symbol:'BTC',  name:'Bitcoin',     img:'https://assets.coingecko.com/coins/images/1/small/bitcoin.png' },
  { id:'solana',          symbol:'SOL',  name:'Solana',      img:'https://assets.coingecko.com/coins/images/4128/small/solana.png' },
  { id:'usd-coin',        symbol:'USDC', name:'USD Coin',    img:'https://assets.coingecko.com/coins/images/6319/small/usdc.png' },
  { id:'dai',             symbol:'DAI',  name:'Dai',         img:'https://assets.coingecko.com/coins/images/9956/small/Badge_Dai.png' },
  { id:'tether',          symbol:'USDT', name:'Tether',      img:'https://assets.coingecko.com/coins/images/325/small/Tether.png' },
  { id:'binancecoin',     symbol:'BNB',  name:'BNB',         img:'https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png' },
  { id:'avalanche-2',     symbol:'AVAX', name:'Avalanche',   img:'https://assets.coingecko.com/coins/images/12559/small/coin-round-red.png' },
  { id:'chainlink',       symbol:'LINK', name:'Chainlink',   img:'https://assets.coingecko.com/coins/images/877/small/chainlink-new-logo.png' },
  { id:'uniswap',         symbol:'UNI',  name:'Uniswap',     img:'https://assets.coingecko.com/coins/images/12504/small/uniswap-uni.png' },
  { id:'matic-network',   symbol:'MATIC',name:'Polygon',     img:'https://assets.coingecko.com/coins/images/4713/small/matic-token-icon.png' },
  { id:'aave',            symbol:'AAVE', name:'Aave',        img:'https://assets.coingecko.com/coins/images/12645/small/aave-token-round.png' },
  { id:'wrapped-bitcoin', symbol:'WBTC', name:'Wrapped BTC', img:'https://assets.coingecko.com/coins/images/7598/small/wrapped_bitcoin_wbtc.png' },
  { id:'the-sandbox',     symbol:'SAND', name:'The Sandbox', img:'https://assets.coingecko.com/coins/images/12129/small/sandbox_logo.jpg' },
];

/* ─────────────────────────────
   POOL DATA
───────────────────────────── */
const POOLS = [
  { pair:'ETH / USDC',   id1:'ethereum',      id2:'usd-coin',    fee:'0.3%',  tvl:1840000000, apy:18.4, vol24h:284000000 },
  { pair:'BTC / ETH',    id1:'bitcoin',       id2:'ethereum',    fee:'0.3%',  tvl:920000000,  apy:12.1, vol24h:142000000 },
  { pair:'SOL / USDC',   id1:'solana',        id2:'usd-coin',    fee:'0.05%', tvl:480000000,  apy:24.7, vol24h:98000000  },
  { pair:'ETH / DAI',    id1:'ethereum',      id2:'dai',         fee:'0.05%', tvl:310000000,  apy:14.2, vol24h:72000000  },
  { pair:'BNB / USDT',   id1:'binancecoin',   id2:'tether',      fee:'0.3%',  tvl:290000000,  apy:16.8, vol24h:64000000  },
  { pair:'AVAX / USDC',  id1:'avalanche-2',   id2:'usd-coin',    fee:'0.3%',  tvl:210000000,  apy:28.3, vol24h:48000000  },
  { pair:'LINK / ETH',   id1:'chainlink',     id2:'ethereum',    fee:'0.3%',  tvl:180000000,  apy:21.5, vol24h:38000000  },
  { pair:'UNI / ETH',    id1:'uniswap',       id2:'ethereum',    fee:'0.3%',  tvl:140000000,  apy:19.2, vol24h:29000000  },
  { pair:'MATIC / USDC', id1:'matic-network', id2:'usd-coin',    fee:'0.05%', tvl:120000000,  apy:32.1, vol24h:24000000  },
  { pair:'AAVE / ETH',   id1:'aave',          id2:'ethereum',    fee:'0.3%',  tvl:95000000,   apy:22.8, vol24h:18000000  },
];

/* ─────────────────────────────
   WALLET BALANCES
───────────────────────────── */
let BALANCES = {
  ETH:5.8182, BTC:0.0521, SOL:120.5, USDC:3250, USDT:980,
  BNB:8.14, AVAX:32.5, LINK:85.0, UNI:150.0, MATIC:2000,
  AAVE:12.0, WBTC:0.05, DAI:1840, SAND:500,
};

/* ─────────────────────────────
   STAKE DATA
───────────────────────────── */
let STAKES = [
  { id:'ethereum',      symbol:'ETH',  name:'Ethereum',  apy:4.2,  lockDays:0,  protocol:'Lido',    stakedAmount:0, rewardsAccrued:0, rewardRate:4.2/100/365/24/3600,  startTime:null, img:'https://assets.coingecko.com/coins/images/279/small/ethereum.png' },
  { id:'solana',        symbol:'SOL',  name:'Solana',    apy:6.8,  lockDays:0,  protocol:'Native',  stakedAmount:0, rewardsAccrued:0, rewardRate:6.8/100/365/24/3600,  startTime:null, img:'https://assets.coingecko.com/coins/images/4128/small/solana.png' },
  { id:'aave',          symbol:'AAVE', name:'Aave',      apy:8.4,  lockDays:30, protocol:'Aave',    stakedAmount:0, rewardsAccrued:0, rewardRate:8.4/100/365/24/3600,  startTime:null, img:'https://assets.coingecko.com/coins/images/12645/small/aave-token-round.png' },
  { id:'uniswap',       symbol:'UNI',  name:'Uniswap',   apy:12.1, lockDays:7,  protocol:'Uniswap', stakedAmount:0, rewardsAccrued:0, rewardRate:12.1/100/365/24/3600, startTime:null, img:'https://assets.coingecko.com/coins/images/12504/small/uniswap-uni.png' },
  { id:'chainlink',     symbol:'LINK', name:'Chainlink', apy:5.6,  lockDays:0,  protocol:'Native',  stakedAmount:0, rewardsAccrued:0, rewardRate:5.6/100/365/24/3600,  startTime:null, img:'https://assets.coingecko.com/coins/images/877/small/chainlink-new-logo.png' },
  { id:'matic-network', symbol:'MATIC',name:'Polygon',   apy:9.8,  lockDays:0,  protocol:'Polygon', stakedAmount:0, rewardsAccrued:0, rewardRate:9.8/100/365/24/3600,  startTime:null, img:'https://assets.coingecko.com/coins/images/4713/small/matic-token-icon.png' },
];

/* ─────────────────────────────
   PORTFOLIO HOLDINGS
───────────────────────────── */
const HOLDINGS = [
  { id:'ethereum',  symbol:'ETH',  balance:5.8182 },
  { id:'bitcoin',   symbol:'BTC',  balance:0.0521 },
  { id:'solana',    symbol:'SOL',  balance:120.5  },
  { id:'usd-coin',  symbol:'USDC', balance:3250   },
  { id:'chainlink', symbol:'LINK', balance:85.0   },
];

/* ─────────────────────────────
   INIT
───────────────────────────── */
async function init() {
  // Render static data immediately - no API needed
  renderPoolsTable(POOLS);
  renderStakeGrid();

  // Then load prices
  await loadPrices();

  // Then render data-dependent views
  renderPortfolio();
  setDefaultTokens();
  loadMarketStats();

  setInterval(accrueRewards, 1000);
  setInterval(loadPrices, 60000);
}

/* ─────────────────────────────
   LOAD PRICES
───────────────────────────── */
// Mock prices as fallback
const MOCK_PRICES = {
  'ethereum':{'usd':2045,'usd_24h_change':1.2},
  'bitcoin':{'usd':84200,'usd_24h_change':0.8},
  'solana':{'usd':142,'usd_24h_change':2.1},
  'usd-coin':{'usd':1,'usd_24h_change':0.01},
  'dai':{'usd':1,'usd_24h_change':0.01},
  'tether':{'usd':1,'usd_24h_change':0.01},
  'binancecoin':{'usd':580,'usd_24h_change':0.5},
  'avalanche-2':{'usd':22,'usd_24h_change':1.8},
  'chainlink':{'usd':13.5,'usd_24h_change':-0.4},
  'uniswap':{'usd':6.8,'usd_24h_change':0.9},
  'matic-network':{'usd':0.38,'usd_24h_change':-1.1},
  'aave':{'usd':172,'usd_24h_change':1.4},
  'wrapped-bitcoin':{'usd':84100,'usd_24h_change':0.7},
  'the-sandbox':{'usd':0.29,'usd_24h_change':2.3},
};

async function loadPrices() {
  try {
    const ids = TOKENS.map(t => t.id).join(',');
    const data = await apiFetch(`${API}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
    prices = data;
  } catch(e) {
    console.warn('Using mock prices');
    prices = MOCK_PRICES;
  }
  if (fromToken) updateTokenUSD('from');
  if (toToken) updateTokenUSD('to');
  if (fromToken && toToken) calculateSwap();
  renderPortfolio();
}

/* ─────────────────────────────
   DEFAULT TOKENS
───────────────────────────── */
function setDefaultTokens() {
  selectToken('from', TOKENS[0]); // ETH
  selectToken('to',   TOKENS[3]); // USDC
  // Load chart — retry if first attempt fails (API rate limit)
  setTimeout(() => {
    loadSwapChart('ethereum', 1);
    document.getElementById('chartPair').textContent = 'ETH / USDC';
  }, 600);
  // Retry after 3s in case of rate limit
  setTimeout(() => {
    if (!swapChart) loadSwapChart('ethereum', 1);
  }, 3000);
}

/* ─────────────────────────────
   TOKEN MODAL
───────────────────────────── */
function openTokenModal(side) {
  activeTokenModal = side;
  renderTokenList(TOKENS);
  document.getElementById('tokenSearchInput').value = '';
  document.getElementById('tokenModalOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('tokenSearchInput').focus(), 100);
}
function closeTokenModal(e) { if (e.target === document.getElementById('tokenModalOverlay')) closeTokenModalDirect(); }
function closeTokenModalDirect() { document.getElementById('tokenModalOverlay').classList.remove('open'); document.body.style.overflow = ''; }

function renderTokenList(tokens) {
  document.getElementById('tokenList').innerHTML = tokens.map(t => `
    <div class="token-item" onclick="handleTokenSelect('${t.id}')">
      <img src="${t.img}" alt="${t.name}" onerror="this.style.visibility='hidden'"/>
      <div class="token-item-info">
        <div class="token-item-name">${t.name}</div>
        <div class="token-item-sym">${t.symbol}</div>
      </div>
      <div class="token-item-price">${prices[t.id] ? fmtPrice(prices[t.id].usd) : '—'}</div>
    </div>`).join('');
}

function handleTokenSelect(id) {
  selectToken(activeTokenModal, TOKENS.find(t => t.id === id));
}

function filterTokens(query) {
  const q = query.toLowerCase();
  renderTokenList(TOKENS.filter(t => t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q)));
}

function selectToken(side, token) {
  if (!token) return;
  if (side === 'from') {
    fromToken = token;
    document.getElementById('fromTokenSymbol').textContent = token.symbol;
    const img = document.getElementById('fromTokenImg');
    img.src = token.img; img.style.display = 'block';
    document.getElementById('fromBalance').textContent = `Balance: ${(BALANCES[token.symbol]||0).toFixed(4)}`;
  } else {
    toToken = token;
    document.getElementById('toTokenSymbol').textContent = token.symbol;
    const img = document.getElementById('toTokenImg');
    img.src = token.img; img.style.display = 'block';
    const toBal = BALANCES[token.symbol];
    document.getElementById('toBalance').textContent = `Balance: ${(toBal !== undefined ? toBal : 0).toFixed(4)}`;
  }
  closeTokenModalDirect();
  calculateSwap();
  updateSwapButton();
  if (fromToken && toToken) {
    loadSwapChart(fromToken.id, currentPeriod);
    document.getElementById('chartPair').textContent = `${fromToken.symbol} / ${toToken.symbol}`;
    const fp = prices[fromToken.id]?.usd;
    if (fp) document.getElementById('chartRateBig').textContent = fmtPrice(fp);
  }
}

function updateTokenUSD(side) {
  const token = side === 'from' ? fromToken : toToken;
  const el = document.getElementById(side + 'Usd');
  if (!token || !prices[token.id]?.usd) { el.textContent = '—'; return; }
  const amt = parseFloat(document.getElementById(side + 'Amount').value) || 0;
  const usdVal = amt * prices[token.id].usd;
  el.textContent = amt > 0 && isFinite(usdVal) ? `≈ ${fmtPrice(usdVal)}` : '—';
}

/* ─────────────────────────────
   SWAP
───────────────────────────── */
function calculateSwap() {
  if (!fromToken || !toToken) return;
  const fromAmt = parseFloat(document.getElementById('fromAmount').value);
  if (!fromAmt || fromAmt <= 0) {
    document.getElementById('toAmount').value = '';
    document.getElementById('swapDetails').style.display = 'none';
    return;
  }
  const fp = prices[fromToken.id]?.usd;
  const tp = prices[toToken.id]?.usd;
  if (!fp || !tp) return;

  const rate = fp / tp;
  const toAmt = fromAmt * rate * 0.997;
  document.getElementById('toAmount').value = toAmt.toFixed(6);

  const usdVal = fromAmt * fp;
  const impact = usdVal > 100000 ? 0.8 : usdVal > 10000 ? 0.3 : 0.05;
  const impEl = document.getElementById('priceImpact');
  impEl.textContent = impact.toFixed(2) + '%';
  impEl.className = impact > 0.5 ? 'high-impact' : impact > 0.2 ? 'mid-impact' : 'low-impact';

  document.getElementById('swapRate').textContent = `1 ${fromToken.symbol} = ${rate.toFixed(6)} ${toToken.symbol}`;
  document.getElementById('slippageDisplay').textContent = slippage + '%';
  document.getElementById('minReceived').textContent = (toAmt * (1 - slippage/100)).toFixed(6) + ' ' + toToken.symbol;
  document.getElementById('gasFee').textContent = `~${fmtPrice(0.002 * (prices['ethereum']?.usd || 2000))}`;
  document.getElementById('swapDetails').style.display = 'block';
  updateTokenUSD('from');
  updateTokenUSD('to');
  updateSwapButton();
  if (fp) document.getElementById('chartRateBig').textContent = fmtPrice(fp);
}

function flipTokens() {
  [fromToken, toToken] = [toToken, fromToken];
  if (fromToken) {
    document.getElementById('fromTokenSymbol').textContent = fromToken.symbol;
    document.getElementById('fromTokenImg').src = fromToken.img;
    document.getElementById('fromTokenImg').style.display = 'block';
    document.getElementById('fromBalance').textContent = `Balance: ${(BALANCES[fromToken.symbol]||0).toFixed(4)}`;
  }
  if (toToken) {
    document.getElementById('toTokenSymbol').textContent = toToken.symbol;
    document.getElementById('toTokenImg').src = toToken.img;
    document.getElementById('toTokenImg').style.display = 'block';
    document.getElementById('toBalance').textContent = `Balance: ${(BALANCES[toToken.symbol]||0).toFixed(4)}`;
  }
  const fv = document.getElementById('fromAmount').value;
  document.getElementById('fromAmount').value = document.getElementById('toAmount').value;
  document.getElementById('toAmount').value = fv;
  calculateSwap();
}

function updateSwapButton() {
  const btn = document.getElementById('swapBtn');
  const fromAmt = parseFloat(document.getElementById('fromAmount').value);
  if (!walletConnected) { btn.textContent = 'Connect Wallet to Swap'; btn.classList.remove('ready'); btn.disabled = false; return; }
  if (!fromToken || !toToken) { btn.textContent = 'Select Tokens'; btn.classList.remove('ready'); return; }
  if (!fromAmt || fromAmt <= 0) { btn.textContent = 'Enter Amount'; btn.classList.remove('ready'); return; }
  if (fromAmt > (BALANCES[fromToken.symbol] || 0)) { btn.textContent = 'Insufficient Balance'; btn.disabled = true; btn.classList.remove('ready'); return; }
  btn.disabled = false;
  btn.textContent = `Swap ${fromToken.symbol} → ${toToken.symbol}`;
  btn.classList.add('ready');
}

function executeSwap() {
  if (!walletConnected) { connectWallet(); return; }
  if (!fromToken || !toToken) return;
  const fromAmt = parseFloat(document.getElementById('fromAmount').value);
  if (!fromAmt) return;
  const toAmt = parseFloat(document.getElementById('toAmount').value);

  document.getElementById('swapModalContent').innerHTML = `
    <div class="swap-arrows-confirm">
      <img src="${fromToken.img}" width="40" height="40" style="border-radius:50%;vertical-align:middle" onerror="this.style.visibility='hidden'"/>
      &nbsp;→&nbsp;
      <img src="${toToken.img}" width="40" height="40" style="border-radius:50%;vertical-align:middle" onerror="this.style.visibility='hidden'"/>
    </div>
    <div class="swap-confirm-row"><span>You Pay</span><span>${fromAmt} ${fromToken.symbol}</span></div>
    <div class="swap-confirm-row"><span>You Receive</span><span>≈ ${toAmt.toFixed(6)} ${toToken.symbol}</span></div>
    <div class="swap-confirm-row"><span>Rate</span><span>1 ${fromToken.symbol} = ${(prices[fromToken.id]?.usd / prices[toToken.id]?.usd).toFixed(6)} ${toToken.symbol}</span></div>
    <div class="swap-confirm-row"><span>Price Impact</span><span class="${document.getElementById('priceImpact').className}">${document.getElementById('priceImpact').textContent}</span></div>
    <div class="swap-confirm-row"><span>Slippage</span><span>${slippage}%</span></div>
    <div class="swap-confirm-row"><span>Network Fee</span><span>${document.getElementById('gasFee').textContent}</span></div>
    <button class="btn-swap ready" style="margin-top:20px;width:100%" onclick="confirmSwap(${fromAmt},${toAmt})">Confirm Swap</button>`;

  document.getElementById('swapModalOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function confirmSwap(fromAmt, toAmt) {
  BALANCES[fromToken.symbol] = Math.max(0, (BALANCES[fromToken.symbol]||0) - fromAmt);
  BALANCES[toToken.symbol] = (BALANCES[toToken.symbol]||0) + toAmt;
  document.getElementById('fromBalance').textContent = `Balance: ${BALANCES[fromToken.symbol].toFixed(4)}`;
  document.getElementById('toBalance').textContent = `Balance: ${BALANCES[toToken.symbol].toFixed(4)}`;
  closeSwapModalDirect();
  document.getElementById('fromAmount').value = '';
  document.getElementById('toAmount').value = '';
  document.getElementById('swapDetails').style.display = 'none';
  showToast(`Swapped ${fromAmt} ${fromToken.symbol} → ${toAmt.toFixed(4)} ${toToken.symbol}`);
  renderPortfolio();
}

function closeSwapModal(e) { if (e.target === document.getElementById('swapModalOverlay')) closeSwapModalDirect(); }
function closeSwapModalDirect() { document.getElementById('swapModalOverlay').classList.remove('open'); document.body.style.overflow = ''; }

/* ─────────────────────────────
   CHART — FIXED
───────────────────────────── */
async function loadSwapChart(coinId, days) {
  try {
    // Destroy old chart first
    if (swapChart) { swapChart.destroy(); swapChart = null; }

    const interval = days <= 1 ? 'hourly' : 'daily';
    const res = await fetch(`${API}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=${interval}`);
    if (!res.ok) throw new Error('API ' + res.status);
    const data = await res.json();
    if (!data.prices?.length) throw new Error('No data');

    const step = Math.max(1, Math.floor(data.prices.length / 80));
    const pts = data.prices.filter((_, i) => i % step === 0);
    const labels = pts.map(p => {
      const d = new Date(p[0]);
      return days <= 1
        ? d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})
        : d.toLocaleDateString([], {month:'short', day:'numeric'});
    });
    const vals = pts.map(p => p[1]);
    const isUp = vals[vals.length-1] >= vals[0];
    const lineColor = isUp ? '#6966ff' : '#ef4444';

    // Get canvas — make sure it exists and has dimensions
    const canvas = document.getElementById('swapChart');
    if (!canvas) return;
    const wrap = canvas.parentElement;
    const wrapH = wrap.offsetHeight || 220;
    const wrapW = wrap.offsetWidth || 600;
    canvas.width = wrapW;
    canvas.height = wrapH;

    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, wrapH);
    grad.addColorStop(0, isUp ? 'rgba(105,102,255,0.3)' : 'rgba(239,68,68,0.3)');
    grad.addColorStop(0.7, isUp ? 'rgba(105,102,255,0.05)' : 'rgba(239,68,68,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    swapChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data: vals,
          borderColor: lineColor,
          borderWidth: 2,
          fill: true,
          backgroundColor: grad,
          pointRadius: 0,
          tension: 0.3,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 600 },
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: currentTheme === 'dark' ? 'rgba(28,28,30,0.96)' : 'rgba(255,255,255,0.96)',
            titleColor: 'rgba(160,160,180,0.8)',
            bodyColor: currentTheme === 'dark' ? '#f0f0ff' : '#1c1c1e',
            borderColor: 'rgba(105,102,255,0.3)',
            borderWidth: 1,
            bodyFont: { family: 'DM Mono', size: 12 },
            callbacks: {
              label: c => ' $' + c.parsed.y.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})
            }
          }
        },
        scales: {
          x: {
            ticks: { color: 'rgba(160,160,180,0.55)', font: {size:10}, maxTicksLimit: 7 },
            grid: { color: currentTheme==='dark' ? 'rgba(255,255,255,0.05)' : 'rgba(105,102,255,0.08)' },
            border: { display: false }
          },
          y: {
            ticks: { color: 'rgba(160,160,180,0.55)', font: {family:'DM Mono', size:10}, callback: v => '$'+fmtLarge(v) },
            grid: { color: currentTheme==='dark' ? 'rgba(255,255,255,0.05)' : 'rgba(105,102,255,0.08)' },
            border: { display: false },
            position: 'right'
          }
        }
      }
    });
  } catch(e) {
    console.warn('Chart failed, using mock data:', e);
    // Generate mock chart data as fallback
    renderMockChart(coinId, days);
  }
}

function renderMockChart(coinId, days) {
  if (swapChart) { swapChart.destroy(); swapChart = null; }
  const canvas = document.getElementById('swapChart');
  if (!canvas) return;

  const basePrice = MOCK_PRICES[coinId]?.usd || 100;
  const points = days <= 1 ? 48 : days <= 7 ? 56 : 90;
  const now = Date.now();
  const interval = (days * 24 * 3600 * 1000) / points;

  // Generate realistic-looking price data
  const vals = [];
  let price = basePrice * (0.94 + Math.random() * 0.06);
  for (let i = 0; i < points; i++) {
    price = price * (1 + (Math.random() - 0.48) * 0.018);
    vals.push(parseFloat(price.toFixed(2)));
  }
  // Make sure last value is close to real price
  vals[vals.length - 1] = basePrice;

  const labels = Array.from({length: points}, (_, i) => {
    const d = new Date(now - (points - i) * interval);
    return days <= 1
      ? d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})
      : d.toLocaleDateString([], {month:'short', day:'numeric'});
  });

  const isUp = vals[vals.length-1] >= vals[0];
  const lineColor = isUp ? '#6966ff' : '#ef4444';
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, isUp ? 'rgba(105,102,255,0.3)' : 'rgba(239,68,68,0.3)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  swapChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data: vals, borderColor: lineColor, borderWidth: 2,
        fill: true, backgroundColor: grad, pointRadius: 0, tension: 0.4,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(28,28,30,0.96)',
          bodyFont: { family: 'DM Mono', size: 12 },
          bodyColor: '#f0f0ff',
          borderColor: 'rgba(105,102,255,0.3)', borderWidth: 1,
          callbacks: { label: c => ' $' + c.parsed.y.toLocaleString(undefined, {minimumFractionDigits:2,maximumFractionDigits:2}) }
        }
      },
      scales: {
        x: { ticks: { color:'rgba(160,160,180,0.55)', font:{size:10}, maxTicksLimit:7 }, grid:{color:'rgba(255,255,255,0.05)'}, border:{display:false} },
        y: { ticks: { color:'rgba(160,160,180,0.55)', font:{family:'DM Mono',size:10}, callback: v=>fmtLarge(v) }, grid:{color:'rgba(255,255,255,0.05)'}, border:{display:false}, position:'right' }
      }
    }
  });
}

function setChartPeriod(days, btn) {
  currentPeriod = days;
  document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (fromToken) loadSwapChart(fromToken.id, days);
}

/* ─────────────────────────────
   POOLS
───────────────────────────── */
function renderPoolsTable(pools) {
  document.getElementById('poolsTableBody').innerHTML = pools.map((p, i) => {
    const t1 = TOKENS.find(t => t.id === p.id1);
    const t2 = TOKENS.find(t => t.id === p.id2);
    return `<tr onclick="showToast('Opening ${p.pair} pool...')">
      <td class="mono">${i+1}</td>
      <td>
        <div class="pool-pair-cell">
          <div class="pool-icons">
            <img src="${t1?.img||''}" alt="" onerror="this.style.visibility='hidden'"/>
            <img src="${t2?.img||''}" alt="" onerror="this.style.visibility='hidden'"/>
          </div>
          <div><div class="pool-name">${p.pair}</div><div class="pool-fee">Fee: ${p.fee}</div></div>
        </div>
      </td>
      <td class="mono">${fmtLarge(p.tvl)}</td>
      <td><span class="apy-badge">${p.apy}%</span></td>
      <td class="mono">${fmtLarge(p.vol24h)}</td>
      <td class="mono">${fmtLarge(p.vol24h * 0.003)}</td>
      <td><button class="btn-sm" onclick="event.stopPropagation();openAddLiquidity()">Add</button></td>
    </tr>`;
  }).join('');
}

function filterPools(q) { renderPoolsTable(POOLS.filter(p => p.pair.toLowerCase().includes(q.toLowerCase()))); }
function sortPools(by, btn) {
  document.querySelectorAll('.sort-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPoolsTable([...POOLS].sort((a,b) => by==='tvl'?b.tvl-a.tvl:by==='apy'?b.apy-a.apy:b.vol24h-a.vol24h));
}
function openAddLiquidity() { document.getElementById('liquidityModalOverlay').classList.add('open'); document.body.style.overflow='hidden'; }
function closeLiquidityModal(e) { if (e.target===document.getElementById('liquidityModalOverlay')) closeLiquidityModalDirect(); }
function closeLiquidityModalDirect() { document.getElementById('liquidityModalOverlay').classList.remove('open'); document.body.style.overflow=''; }

/* ─────────────────────────────
   REALISTIC STAKING
───────────────────────────── */
function renderStakeGrid() {
  document.getElementById('stakeGrid').innerHTML = STAKES.map(s => {
    const price = prices[s.id]?.usd || 0;
    const walletBal = BALANCES[s.symbol] || 0;
    const isStaked = s.stakedAmount > 0;
    const hasRewards = s.rewardsAccrued > 0.000001;
    const now = Date.now();
    const canUnstake = s.lockDays === 0 || !s.startTime || (now - s.startTime) >= (s.lockDays * 24 * 3600 * 1000);
    const lockRemaining = (s.startTime && !canUnstake) ? Math.ceil((s.lockDays*24*3600*1000-(now-s.startTime))/(24*3600*1000)) : 0;

    return `<div class="card stake-card" id="stakeCard-${s.id}">
      <div class="stake-card-header">
        <div class="stake-icon">
          <img src="${s.img}" width="28" height="28" style="border-radius:50%" onerror="this.style.visibility='hidden'"/>
        </div>
        <div>
          <div class="stake-name">${s.name}</div>
          <div class="stake-protocol">via ${s.protocol}</div>
        </div>
        <span class="apy-badge" style="margin-left:auto">${s.apy}% APY</span>
      </div>

      <div class="stake-stats">
        <div class="sstat">
          <div class="sstat-label">Wallet Balance</div>
          <div class="sstat-val">${walletBal.toFixed(4)} ${s.symbol}</div>
        </div>
        <div class="sstat">
          <div class="sstat-label">Currently Staked</div>
          <div class="sstat-val ${isStaked?'up':''}">${isStaked ? s.stakedAmount.toFixed(4)+' '+s.symbol : '—'}</div>
        </div>
        <div class="sstat">
          <div class="sstat-label">Staked Value</div>
          <div class="sstat-val">${s.stakedAmount>0 ? fmtPrice(s.stakedAmount*price) : '—'}</div>
        </div>
        <div class="sstat">
          <div class="sstat-label">Rewards Earned</div>
          <div class="sstat-val up" id="rewards-${s.id}">${hasRewards ? '+'+s.rewardsAccrued.toFixed(6)+' '+s.symbol : '—'}</div>
        </div>
        <div class="sstat">
          <div class="sstat-label">Rewards (USD)</div>
          <div class="sstat-val up">${s.rewardsAccrued*price > 0.001 ? fmtPrice(s.rewardsAccrued*price) : '—'}</div>
        </div>
        <div class="sstat">
          <div class="sstat-label">Lock Period</div>
          <div class="sstat-val">${s.lockDays>0 ? s.lockDays+'d'+(lockRemaining>0?` (${lockRemaining}d left)`:' ✓') : 'Flexible'}</div>
        </div>
      </div>

      <div class="stake-input-row">
        <input type="number" class="stake-input" placeholder="Amount to stake"
          id="stakeInput-${s.id}" max="${walletBal}" step="0.01" min="0"/>
        <button class="btn-stake" onclick="stakeToken('${s.id}')">Stake</button>
      </div>

      ${isStaked ? `<div class="stake-actions-row">
        <button class="btn-unstake${!canUnstake?' locked':''}"
          onclick="unstakeToken('${s.id}')" ${!canUnstake?'disabled':''}>
          ${!canUnstake ? `Locked (${lockRemaining}d left)` : 'Unstake All'}
        </button>
        ${hasRewards ? `<button class="btn-claim" onclick="claimRewards('${s.id}')">
          Claim ${s.rewardsAccrued.toFixed(4)} ${s.symbol}
        </button>` : ''}
      </div>` : ''}
    </div>`;
  }).join('');
}

function stakeToken(id) {
  if (!walletConnected) { connectWallet(); return; }
  const s = STAKES.find(x => x.id === id);
  const amount = parseFloat(document.getElementById(`stakeInput-${id}`).value);
  const walletBal = BALANCES[s.symbol] || 0;
  if (!amount || amount <= 0) { showToast('Enter an amount to stake'); return; }
  if (amount > walletBal) { showToast(`Insufficient balance — you have ${walletBal.toFixed(4)} ${s.symbol}`); return; }

  BALANCES[s.symbol] = walletBal - amount;
  s.stakedAmount += amount;
  if (!s.startTime) s.startTime = Date.now();

  document.getElementById(`stakeInput-${id}`).value = '';
  renderStakeGrid();
  showToast(`Staked ${amount} ${s.symbol} at ${s.apy}% APY`);
}

function unstakeToken(id) {
  const s = STAKES.find(x => x.id === id);
  if (!s || s.stakedAmount <= 0) return;
  const now = Date.now();
  const canUnstake = s.lockDays===0 || !s.startTime || (now-s.startTime)>=(s.lockDays*24*3600*1000);
  if (!canUnstake) { showToast(`Still locked — ${s.lockDays} day lock period applies`); return; }

  const total = s.stakedAmount + s.rewardsAccrued;
  BALANCES[s.symbol] = (BALANCES[s.symbol]||0) + total;
  showToast(`Unstaked! Received ${total.toFixed(4)} ${s.symbol} back to wallet`);
  s.stakedAmount = 0; s.rewardsAccrued = 0; s.startTime = null;
  renderStakeGrid();
}

function claimRewards(id) {
  const s = STAKES.find(x => x.id === id);
  if (!s || s.rewardsAccrued <= 0) return;
  const claimed = s.rewardsAccrued.toFixed(6);
  BALANCES[s.symbol] = (BALANCES[s.symbol]||0) + s.rewardsAccrued;
  s.rewardsAccrued = 0;
  renderStakeGrid();
  showToast(`Claimed ${claimed} ${s.symbol} rewards to wallet!`);
}

// Rewards tick every second
function accrueRewards() {
  STAKES.forEach(s => {
    if (s.stakedAmount > 0) {
      s.rewardsAccrued += s.stakedAmount * s.rewardRate;
      const el = document.getElementById(`rewards-${s.id}`);
      if (el) el.textContent = `+${s.rewardsAccrued.toFixed(6)} ${s.symbol}`;
    }
  });
}

/* ─────────────────────────────
   PORTFOLIO
───────────────────────────── */
function renderPortfolio() {
  const tbody = document.getElementById('portfolioBody');
  let totalVal = 0, totalChange = 0;
  tbody.innerHTML = HOLDINGS.map(h => {
    const token = TOKENS.find(t => t.id === h.id);
    const price = prices[h.id]?.usd || 0;
    const change24h = prices[h.id]?.usd_24h_change || 0;
    const bal = BALANCES[h.symbol] ?? h.balance;
    const value = price * bal;
    totalVal += value; totalChange += value*(change24h/100);
    return `<tr>
      <td><div class="coin-cell">
        <img src="${token?.img||''}" width="28" height="28" style="border-radius:50%" onerror="this.style.visibility='hidden'"/>
        <div><div class="coin-name">${token?.name||h.symbol}</div><div class="coin-sym">${h.symbol}</div></div>
      </div></td>
      <td class="mono">${bal.toFixed(4)} ${h.symbol}</td>
      <td class="mono">${price?fmtPrice(price):'—'}</td>
      <td class="mono">${price?fmtPrice(value):'—'}</td>
      <td class="mono ${change24h>=0?'up':'down'}">${change24h>=0?'+':''}${change24h.toFixed(2)}%</td>
    </tr>`;
  }).join('');
  document.getElementById('portTotal').textContent = fmtPrice(totalVal + 13292.30);
  const pEl = document.getElementById('portChange');
  pEl.textContent = `${totalChange>=0?'+':''}${fmtPrice(totalChange)} today`;
  pEl.className = `port-change ${totalChange>=0?'up':'down'}`;
}

/* ─────────────────────────────
   SETTINGS
───────────────────────────── */
function toggleSettings() {
  const p = document.getElementById('settingsPanel');
  p.style.display = p.style.display==='none' ? 'block' : 'none';
}
function setSlippage(val, btn) {
  slippage = parseFloat(val)||0.5;
  if (btn) { document.querySelectorAll('.slip-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); }
  document.getElementById('slippageDisplay').textContent = slippage+'%';
}

/* ─────────────────────────────
   WALLET
───────────────────────────── */
function connectWallet() {
  walletConnected = true;
  const btn = document.getElementById('connectBtn');
  btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="14" rx="2"/><path d="M16 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg> 0x4f2...3a8c`;
  btn.classList.add('connected');
  updateSwapButton();
  showToast('Wallet connected: 0x4f2...3a8c');
}

/* ─────────────────────────────
   NETWORK
───────────────────────────── */
function toggleNetworkMenu() {
  const m = document.getElementById('networkMenu');
  m.style.display = m.style.display==='none' ? 'block' : 'none';
}
function selectNetwork(name, color) {
  document.getElementById('networkName').textContent = name;
  document.querySelector('.net-dot').style.background = color;
  document.getElementById('networkMenu').style.display = 'none';
  showToast(`Switched to ${name}`);
}
document.addEventListener('click', e => {
  const badge = document.getElementById('networkBadge');
  const menu = document.getElementById('networkMenu');
  if (badge && menu && !badge.contains(e.target) && !menu.contains(e.target)) menu.style.display = 'none';
});

/* ─────────────────────────────
   THEME
───────────────────────────── */
function toggleTheme() {
  currentTheme = currentTheme==='dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  document.querySelector('.icon-sun').style.display = currentTheme==='light' ? 'none' : 'block';
  document.querySelector('.icon-moon').style.display = currentTheme==='light' ? 'block' : 'none';
  if (fromToken) loadSwapChart(fromToken.id, currentPeriod);
}

/* ─────────────────────────────
   TABS
───────────────────────────── */
function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab-${tabId}`).classList.add('active');
  if (btn) btn.classList.add('active');
  else document.querySelector(`.nav-tab[onclick*="'${tabId}'"]`)?.classList.add('active');
  if (tabId === 'stake') renderStakeGrid();
}

/* ─────────────────────────────
   MOBILE MENU
───────────────────────────── */
function toggleMobileMenu() { document.getElementById('mobileDrawer').classList.toggle('open'); }
function closeMobileMenu() { document.getElementById('mobileDrawer').classList.remove('open'); }

/* ─────────────────────────────
   TOAST
───────────────────────────── */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ─────────────────────────────
   HELPERS
───────────────────────────── */
function fmtPrice(n) {
  if (!n && n!==0) return '—';
  if (n < 0.01) return '$'+n.toFixed(6);
  if (n < 1) return '$'+n.toFixed(4);
  return '$'+n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
}
function fmtLarge(n) {
  if (!n) return '—';
  if (n>=1e12) return '$'+(n/1e12).toFixed(2)+'T';
  if (n>=1e9)  return '$'+(n/1e9).toFixed(2)+'B';
  if (n>=1e6)  return '$'+(n/1e6).toFixed(2)+'M';
  if (n>=1e3)  return '$'+(n/1e3).toFixed(2)+'K';
  return '$'+n.toFixed(2);
}

document.addEventListener('keydown', e => {
  if (e.key==='Escape') { closeTokenModalDirect(); closeSwapModalDirect(); closeLiquidityModalDirect(); }
});

/* ─────────────────────────────
   STAKE ACTION BUTTON STYLES
   (injected so CSS file stays clean)
───────────────────────────── */
const stakeStyles = document.createElement('style');
stakeStyles.textContent = `
  .stake-actions-row { display:flex; gap:8px; margin-top:10px; flex-wrap:wrap; }
  .btn-unstake {
    flex:1; padding:9px 14px; border-radius:8px; font-family:'Figtree',sans-serif;
    font-size:0.82rem; font-weight:700; cursor:pointer; transition:all 0.15s;
    background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); color:#ef4444;
  }
  .btn-unstake:hover:not(:disabled) { background:rgba(239,68,68,0.22); }
  .btn-unstake.locked, .btn-unstake:disabled { opacity:0.5; cursor:not-allowed; }
  .btn-claim {
    flex:1; padding:9px 14px; border-radius:8px; font-family:'Figtree',sans-serif;
    font-size:0.82rem; font-weight:700; cursor:pointer; transition:all 0.15s;
    background:rgba(105,102,255,0.15); border:1px solid rgba(105,102,255,0.35); color:#8b89ff;
  }
  .btn-claim:hover { background:rgba(105,102,255,0.25); }
`;
document.head.appendChild(stakeStyles);

init();
