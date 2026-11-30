{
const $ = id => document.getElementById(id);
const list = $('list');
let items = [];
let settings = { hook: '', who: '', autoclear: false };
let lastCleared = null;

const HOOK_RE = /^https:\/\/(?:canary\.|ptb\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/;
const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const toPrice = v => { const n = parseFloat(String(v).replace(/[^0-9.]/g, '')); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
const lineOf = it => it.price != null ? it.price * it.qty : null;
const priced = () => items.filter(it => it.price != null);
const sum = () => priced().reduce((a, it) => a + lineOf(it), 0);

function say(msg, kind) { const s = $('status'); s.textContent = msg; s.className = kind || ''; }
const saveItems = () => chrome.storage.local.set({ items });

function render() {
  list.textContent = '';
  for (const [i, it] of items.entries()) {
    const li = document.createElement('li');
    li.dataset.i = i;

    let pic;
    if (it.image) {
      pic = document.createElement('img'); pic.alt = '';
      pic.addEventListener('error', () => { const d = document.createElement('div'); d.className = 'noimg'; pic.replaceWith(d); });
      pic.src = it.image;
    }
    else { pic = document.createElement('div'); pic.className = 'noimg'; }

    const mid = document.createElement('div');
    const a = document.createElement('a');
    a.className = 't'; a.href = it.url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = it.title; a.title = it.title;
    const meta = document.createElement('div'); meta.className = 'meta';

    const pl = document.createElement('label'); pl.className = 'price';
    pl.append('$');
    const pin = document.createElement('input');
    pin.type = 'text'; pin.inputMode = 'decimal'; pin.placeholder = 'price';
    pin.value = it.price != null ? it.price.toFixed(2) : '';
    pin.setAttribute('aria-label', 'Price each');
    if (it.price == null) pin.classList.add('missing');
    pl.append(pin);

    const q = document.createElement('div'); q.className = 'qty';
    const minus = document.createElement('button'); minus.textContent = '−'; minus.dataset.a = 'minus'; minus.setAttribute('aria-label', 'Fewer');
    const n = document.createElement('span'); n.textContent = it.qty;
    const plus = document.createElement('button'); plus.textContent = '+'; plus.dataset.a = 'plus'; plus.setAttribute('aria-label', 'More');
    q.append(minus, n, plus);

    const line = document.createElement('span'); line.className = 'line';
    line.textContent = it.price != null ? money(lineOf(it)) : '';

    meta.append(pl, q, line);
    mid.append(a, meta);

    const x = document.createElement('button');
    x.className = 'x'; x.textContent = '×'; x.dataset.a = 'del'; x.setAttribute('aria-label', 'Remove');

    li.append(pic, mid, x);
    list.append(li);

    pin.addEventListener('input', () => {
      it.price = pin.value.trim() === '' ? null : toPrice(pin.value);
      pin.classList.toggle('missing', it.price == null);
      line.textContent = it.price != null ? money(lineOf(it)) : '';
      saveItems(); renderTotal();
    });
    pin.addEventListener('blur', () => { pin.value = it.price != null ? it.price.toFixed(2) : ''; });
  }
  $('empty').hidden = items.length > 0;
  const units = items.reduce((a, b) => a + b.qty, 0);
  $('count').textContent = items.length ? `${items.length} item${items.length > 1 ? 's' : ''} · ${units} total` : '';
  for (const id of ['send', 'copy', 'clear']) $(id).disabled = !items.length;
  renderTotal();
}

function renderTotal() {
  $('totalRow').hidden = !items.length;
  const pc = priced().length, miss = items.length - pc;
  $('total').textContent = pc ? money(sum()) : '—';
  $('totalNote').textContent = 'Before tax and shipping. Prices can change.' + (miss ? ` ${miss} item${miss > 1 ? 's' : ''} without a price not counted.` : '');
}

list.addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const i = +b.closest('li').dataset.i, it = items[i];
  if (b.dataset.a === 'plus') it.qty = Math.min(it.qty + 1, 99);
  if (b.dataset.a === 'minus') it.qty = Math.max(it.qty - 1, 1);
  if (b.dataset.a === 'del') items.splice(i, 1);
  saveItems(); render();
});

function summaryLine() {
  const pc = priced().length, miss = items.length - pc;
  return `${items.length} item${items.length > 1 ? 's' : ''}` + (pc ? ` · est. ${money(sum())} before tax and shipping` : '') + (miss ? ` (${miss} without a price)` : '');
}

function plainMessage() {
  const lines = items.map((it, i) => {
    const p = it.price != null ? (it.qty > 1 ? ` — ${it.qty} × ${money(it.price)} = ${money(lineOf(it))}` : ` — ${money(it.price)}`) : (it.qty > 1 ? ` (qty ${it.qty})` : '');
    return `${i + 1}. ${it.title}${p}\n${it.url}`;
  });
  const pc = priced().length;
  return 'Please add these to the Amazon cart:\n\n' + lines.join('\n\n') + (pc ? `\n\nEstimated total: ${money(sum())} (before tax and shipping)` : '');
}

$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(plainMessage()); say('Copied. Paste it into Discord or a text.', 'ok'); }
  catch (e) { say('Could not copy.', 'bad'); }
});

$('clear').addEventListener('click', () => {
  lastCleared = items; items = []; saveItems(); render();
  $('undo').hidden = false; say('List cleared.');
});
$('undo').addEventListener('click', () => {
  if (lastCleared) { items = lastCleared; lastCleared = null; saveItems(); render(); say('List restored.'); }
  $('undo').hidden = true;
});

async function postHook(body) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(settings.hook + '?wait=true', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (res.ok) return;
    if (res.status === 429) {
      let wait = 1;
      try { wait = (await res.json()).retry_after || 1; } catch (e) {}
      await new Promise(r => setTimeout(r, Math.min(wait, 10) * 1000 + 200));
      continue;
    }
    let detail = '';
    try { detail = (await res.json()).message || ''; } catch (e) {}
    throw new Error(res.status === 404 || res.status === 401 ? 'That webhook URL no longer works. Make a new one in Discord.' : `Discord said: ${res.status} ${detail}`.trim());
  }
  throw new Error('Discord is busy. Try again in a minute.');
}

const who = () => settings.who.trim();
const baseBody = () => ({ username: who() ? `${who()}'s list` : 'Send to Cart', allowed_mentions: { parse: [] } });

$('send').addEventListener('click', async () => {
  if (!HOOK_RE.test(settings.hook)) { $('settings').open = true; say('Add your Discord webhook URL first.', 'bad'); $('hook').focus(); return; }
  const btn = $('send'); btn.disabled = true; say('Sending…');
  try {
    const embeds = items.map(it => {
      const e = {
        title: it.title.slice(0, 250),
        url: it.url,
        color: 0x2f6f9f,
        description: it.price != null
          ? `Qty ${it.qty} × ${money(it.price)} = **${money(lineOf(it))}**`
          : `Qty ${it.qty} · price not found`
      };
      if (it.image) e.thumbnail = { url: it.image };
      return e;
    });
    for (let i = 0; i < embeds.length; i += 10) {
      const body = baseBody();
      if (i === 0) body.content = `🛒 **New Amazon list** — ${summaryLine()}`;
      body.embeds = embeds.slice(i, i + 10);
      await postHook(body);
    }
    say('Sent to Discord ✓', 'ok');
    if (settings.autoclear) { lastCleared = items; items = []; saveItems(); render(); $('undo').hidden = false; }
  } catch (e) {
    say(e.message || 'Could not send. Check your connection.', 'bad');
  } finally { btn.disabled = !items.length; }
});

$('save').addEventListener('click', async () => {
  const hook = $('hook').value.trim();
  if (hook && !HOOK_RE.test(hook)) { say('That doesn\'t look like a Discord webhook URL.', 'bad'); return; }
  settings = { hook, who: $('who').value.trim(), autoclear: $('autoclear').checked };
  await chrome.storage.local.set({ settings });
  say('Settings saved.', 'ok');
});

$('test').addEventListener('click', async () => {
  const hook = $('hook').value.trim();
  if (!HOOK_RE.test(hook)) { say('Paste a Discord webhook URL first.', 'bad'); return; }
  settings.hook = hook; settings.who = $('who').value.trim();
  say('Sending test…');
  try { await postHook({ ...baseBody(), content: '✅ Send to Cart is connected.' }); say('Test sent. Check Discord.', 'ok'); }
  catch (e) { say(e.message, 'bad'); }
});

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local' || !ch.items) return;
  const nv = ch.items.newValue || [];
  if (JSON.stringify(nv) === JSON.stringify(items)) return; // our own save
  items = nv; render();
});

chrome.storage.local.get(['items', 'settings']).then(d => {
  items = Array.isArray(d.items) ? d.items : [];
  settings = Object.assign(settings, d.settings || {});
  $('hook').value = settings.hook; $('who').value = settings.who; $('autoclear').checked = !!settings.autoclear;
  if (!settings.hook) $('settings').open = true;
  render();
});
}
