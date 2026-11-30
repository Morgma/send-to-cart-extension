// Send to Cart — adds an "Add to my list" button to Amazon product pages.
// It only reads the page you are looking at, at the moment you click.
(() => {
  if (window.__stcLoaded) return;
  window.__stcLoaded = true;

  const PRICE_SELECTORS = [
    '#corePrice_feature_div .a-price .a-offscreen',
    '#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen',
    '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
    '#apex_desktop .priceToPay .a-offscreen',
    '#apex_desktop .a-price .a-offscreen',
    '#tp_price_block_total_price_ww .a-offscreen',
    '#price_inside_buybox',
    '#newBuyBoxPrice',
    '#priceblock_dealprice',
    '#priceblock_ourprice',
    '#kindle-price',
    '#buybox .a-price .a-offscreen'
  ];

  const text = el => (el && (el.textContent || '').trim()) || '';

  function parsePrice(s) {
    const m = String(s).replace(/,/g, '').match(/\$\s*(\d+(?:\.\d{1,2})?)/);
    return m ? Math.round(parseFloat(m[1]) * 100) / 100 : null;
  }

  function readPrice() {
    for (const sel of PRICE_SELECTORS) {
      for (const el of document.querySelectorAll(sel)) {
        const p = parsePrice(text(el));
        if (p != null && p > 0) return p;
      }
    }
    // Fallback: whole + fraction parts in the buy area
    const box = document.querySelector('#corePrice_feature_div, #corePriceDisplay_desktop_feature_div, #apex_desktop');
    if (box) {
      const whole = text(box.querySelector('.a-price-whole')).replace(/[^\d]/g, '');
      const frac = text(box.querySelector('.a-price-fraction')).replace(/[^\d]/g, '');
      if (whole) return Math.round(parseFloat(whole + '.' + (frac || '00')) * 100) / 100;
    }
    return null;
  }

  function readAsin() {
    const fromUrl = location.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i);
    if (fromUrl) return fromUrl[1].toUpperCase();
    const input = document.querySelector('input#ASIN, input[name="ASIN"]');
    if (input && /^[A-Z0-9]{10}$/i.test(input.value)) return input.value.toUpperCase();
    return null;
  }

  function readImage() {
    const img = document.querySelector('#landingImage, #imgBlkFront, #ebooksImgBlkFront, #main-image');
    if (img) {
      const hi = img.getAttribute('data-old-hires');
      if (hi) return hi;
      const dyn = img.getAttribute('data-a-dynamic-image');
      if (dyn) { try { const k = Object.keys(JSON.parse(dyn)); if (k.length) return k[0]; } catch (e) {} }
      if (img.src && img.src.startsWith('https://')) return img.src;
    }
    const og = document.querySelector('meta[property="og:image"]');
    return og ? og.content : '';
  }

  function readQty() {
    const sel = document.querySelector('#quantity, select[name="quantity"]');
    const n = sel ? parseInt(sel.value, 10) : 1;
    return n > 0 && n < 100 ? n : 1;
  }

  function readTitle() {
    return text(document.querySelector('#productTitle, #ebooksProductTitle')).replace(/\s+/g, ' ').slice(0, 200);
  }

  function isProductPage() {
    return !!(document.querySelector('#productTitle, #ebooksProductTitle') && readAsin());
  }

  // Button
  const btn = document.createElement('button');
  btn.id = 'stc-add';
  btn.type = 'button';
  btn.hidden = true;
  btn.textContent = '+ Add to my list';
  document.documentElement.appendChild(btn);

  let resetTimer;
  function flash(label, cls) {
    btn.textContent = label;
    btn.classList.remove('stc-done', 'stc-warn');
    if (cls) btn.classList.add(cls);
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { btn.textContent = '+ Add to my list'; btn.classList.remove('stc-done', 'stc-warn'); }, 2600);
  }

  btn.addEventListener('click', async () => {
    const asin = readAsin();
    const title = readTitle();
    if (!asin || !title) { flash('Not a product page', 'stc-warn'); return; }
    const item = {
      asin,
      title,
      price: readPrice(),
      image: readImage(),
      qty: readQty(),
      url: 'https://www.amazon.com/dp/' + asin,
      added: Date.now()
    };
    try {
      const { items = [] } = await chrome.storage.local.get('items');
      const existing = items.find(x => x.asin === asin);
      if (existing) {
        existing.qty = Math.min(existing.qty + item.qty, 99);
        if (item.price != null) existing.price = item.price;
        existing.title = item.title;
        if (item.image) existing.image = item.image;
      } else {
        items.push(item);
      }
      await chrome.storage.local.set({ items });
      if (existing) flash(`On your list · qty ${existing.qty}`, 'stc-done');
      else flash(item.price != null ? `Added ✓ ${'$' + item.price.toFixed(2)}` : 'Added ✓ (no price found)', item.price != null ? 'stc-done' : 'stc-warn');
    } catch (e) {
      flash('Could not save — reload the page', 'stc-warn');
    }
  });

  // Amazon swaps content when you pick a size or color, so keep checking.
  const sync = () => { btn.hidden = !isProductPage(); };
  sync();
  setInterval(sync, 1500);
})();
