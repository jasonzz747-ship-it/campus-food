/* 食在校園 v8：全功能雲端即時同步版（店家完整資訊、菜單、評論照片、消費項目、知名度數據皆同步至 Firebase） */
(() => {
  'use strict';
  const STORAGE_KEY = 'campus_eats_demo_v5';
  const FAVORITES_KEY = 'campus_eats_favorites_v7';
  const LEGACY_STORAGE_KEY = 'campus_eats_demo_v4';
  const OLDER_STORAGE_KEY = 'campus_eats_demo_v3';
  const $ = id => document.getElementById(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const rounded = value => value == null ? '—' : value.toFixed(1);
  const dateOnly = value => String(value).slice(0, 10);
  const money = value => value == null ? '尚無價格' : `NT$ ${Math.round(value).toLocaleString('zh-TW')}`;
  const todayLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }; const ICONS = { '便當': '🍱', '麵食': '🍜', '日式': '🍛', '早餐': '🥪', '韓式': '🥘', '健康餐': '🥗', '中式': '🥟', '甜點': '🍰', '飲料': '🧋' }; const iconFor = category => ICONS[category] \vert{}\vert{} '🍽️'; const starLine = rating => rating == null ? '☆☆☆☆☆' : '★'.repeat(Math.max(0, Math.round(rating))) + '☆'.repeat(5 - Math.max(0, Math.round(rating))); const validPhoto = photo => typeof photo === 'string' && photo.length <= 180000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo);  async function resizePhoto(file) { if (!file) return ''; if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) \vert{}\vert{} file.size > 8 * 1024 * 1024) throw Error('照片需為 JPG、PNG、WebP 或 GIF，原檔不得超過 8 MB。'); const objectUrl = URL.createObjectURL(file); try { const image = new Image(); image.src = objectUrl; await image.decode(); const maxSide = Math.max(image.naturalWidth, image.naturalHeight); if (!maxSide) throw Error('無法讀取圖片'); for (const [size, quality] of [[750,0.68],[600,0.55],[470,0.42]]) { const ratio = Math.min(1, size / maxSide); const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio)); canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio)); canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); const uri = canvas.toDataURL('image/jpeg', quality); if (validPhoto(uri)) return uri; } throw Error('照片無法壓縮到儲存上限，請換一張照片。'); } finally { URL.revokeObjectURL(objectUrl); } }  function parseMenu(text) { const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean); if (lines.length > 30) throw Error('每間店最多 30 個菜單品項。'); return lines.map((line, index) => { const parts = line.split('\vert{}').map(s => s.trim()); const price = Number(parts[1]); if (parts.length !== 2 \vert{}\vert{} !parts[0] \vert{}\vert{} parts[0].length > 50 \vert{}\vert{} !Number.isSafeInteger(price) \vert{}\vert{} price < 1 \vert{}\vert{} price > 99999) { throw Error(`菜單第 ${index+1} 行格式錯誤，應填「品項 | 價格」。`);
      }
      return { name: parts[0], price };
    });
  }

  function readStoreFields(mode) {
    const read = field => $(`${mode}-store-${field}`).value.trim();
    const name = read('name');
    const category = read('category');
    const taste = read('taste');
    const description = read('description');
    const hours = read('hours');
    const address = read('address');
    const phone = read('phone');
    if (!name || name.length > 60 || !category || category.length > 30 || !['清淡','濃郁','辣味'].includes(taste) || description.length > 200 || hours.length > 120 || address.length > 160 || phone.length > 40) {
      throw Error('請檢查店家名稱、類型、口味及其他欄位的長度。');
    }
    const menu = parseMenu(read('menu'));
    return { name, category, taste, description, hours, address, phone, menu };
  }

  function loadFavorites() {
    try {
      const raw = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      if (Array.isArray(raw)) return new Set(raw.filter(x => typeof x === 'string'));
    } catch (_) {}
    return new Set();
  }

  function saveFavorites() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites])); }
    catch (_) { toast('最愛清單暫時無法儲存。'); }
  }

  function validData(data) {
    if (!data || !Array.isArray(data.restaurants) || !Array.isArray(data.reviews) || !data.reviewers || typeof data.reviewers !== 'object' || Array.isArray(data.reviewers)) return false;
    if (data.restaurants.length > 200 || data.reviews.length > 5000 || Object.keys(data.reviewers).length > 1000) return false;
    const ids = new Set();
    for (const s of data.restaurants) {
      if (!s || typeof s.id !== 'string' || !/^R\d{3,7}$/.test(s.id) || ids.has(s.id) || typeof s.name !== 'string' || s.name.length > 60 || !s.name ||
          typeof s.category !== 'string' || s.category.length > 30 || typeof s.taste !== 'string' || !['清淡','濃郁','辣味'].includes(s.taste) ||
          (s.description != null && (typeof s.description !== 'string' || s.description.length > 200)) ||
          (s.hours != null && (typeof s.hours !== 'string' || s.hours.length > 120)) ||
          (s.address != null && (typeof s.address !== 'string' || s.address.length > 160)) ||
          (s.phone != null && (typeof s.phone !== 'string' || s.phone.length > 40)) ||
          !Array.isArray(s.menu) || s.menu.length > 30 || s.menu.some(item => !item || typeof item.name !== 'string' || !item.name || item.name.length > 50 || !Number.isSafeInteger(item.price) || item.price < 1 || item.price > 99999)) return false;
      ids.add(s.id);
    }
    const reviewIds = new Set();
    for (const r of data.reviews) {
      if (!r || !Number.isSafeInteger(r.id) || r.id < 1 || reviewIds.has(r.id) || !ids.has(r.store_id) ||
          typeof r.nickname !== 'string' || !r.nickname || r.nickname.length > 30 || !Number.isInteger(r.rating) || r.rating < 1 || r.rating > 5 ||
          !Number.isSafeInteger(r.price) || r.price < 1 || r.price > 99999 ||
          typeof r.comment !== 'string' || !r.comment || r.comment.length > 500 || typeof r.date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}/.test(r.date) || Number.isNaN(Date.parse(r.date)) ||
          (r.items != null && (typeof r.items !== 'string' || r.items.length > 160)) ||
          (r.photo != null && r.photo !== '' && !validPhoto(r.photo))) return false;
      reviewIds.add(r.id);
    }
    for (const [name, value] of Object.entries(data.reviewers)) {
      if (!name || name.length > 30 || !value || typeof value !== 'object' || Array.isArray(value) ||
          !Number.isSafeInteger(value.likes) || value.likes < 0 || value.likes > 100000 ||
          !Number.isSafeInteger(value.views) || value.views < 0 || value.views > 10000000) return false;
    }
    return true;
  }

  function upgradeData(source) {
    const upgraded = clone(source);
    if (!upgraded || !upgraded.reviewers || typeof upgraded.reviewers !== 'object') return upgraded;
    for (const [name, value] of Object.entries(upgraded.reviewers)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100) {
        upgraded.reviewers[name] = { likes: Math.round(value * 0.8), views: Math.round(value * 8) };
      }
    }
    const oldStorePrices = Object.create(null);
    if (Array.isArray(upgraded.restaurants)) {
      for (const store of upgraded.restaurants) {
        if (Number.isSafeInteger(store.price) && store.price >= 1 && store.price <= 99999) oldStorePrices[store.id] = store.price;
        delete store.price;
        store.hours ??= '';
        store.address ??= '';
        store.phone ??= '';
        store.menu ??= [];
      }
    }
    if (Array.isArray(upgraded.reviews)) {
      for (const review of upgraded.reviews) {
        if (review.price === undefined && oldStorePrices[review.store_id] !== undefined) review.price = oldStorePrices[review.store_id];
        review.items ??= '';
        review.photo ??= '';
      }
    }
    return upgraded;
  }

  function loadLocalData() {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      if (current) {
        const parsed = upgradeData(JSON.parse(current));
        if (validData(parsed)) return parsed;
      }
      for (const key of [LEGACY_STORAGE_KEY, OLDER_STORAGE_KEY]) {
        const legacy = localStorage.getItem(key);
        if (!legacy) continue;
        const converted = upgradeData(JSON.parse(legacy));
        if (validData(converted)) return converted;
      }
    } catch (_) { /* 無法讀取 localStorage 時仍可展示預設資料 */ }
    return upgradeData(window.DEMO_DATA);
  }

  let localBaseData = loadLocalData();
  let cloudStores = new Map();
  let cloudReviews = new Map();
  let reviewDocIdMap = new Map();
  let cloudReviewers = new Map();
  let data = upgradeData(window.db ? window.DEMO_DATA : localBaseData);
  let model = new window.FoodModel(data);
  let currentCategory = '全部';
  let activeStore = null;
  let reviewOrder = 'new';
  let recommendationsVisible = false;
  let favorites = loadFavorites();
  let favoritesOnly = false;
  let cart = Object.create(null);
  let justSubmittedReview = false;
  let justSubmittedAdmin = false;
  let toastTimer;

  function rebuildMergedData() {
    const seed = upgradeData(window.db ? window.DEMO_DATA : localBaseData);

    const storeMap = new Map();
    for (const s of seed.restaurants) storeMap.set(s.id, s);
    for (const [id, cs] of cloudStores.entries()) storeMap.set(id, cs);

    const reviewMap = new Map();
    for (const r of seed.reviews) {
      if (storeMap.has(r.store_id)) reviewMap.set(r.id, r);
    }
    for (const [id, cr] of cloudReviews.entries()) {
      if (storeMap.has(cr.store_id)) reviewMap.set(id, cr);
    }

    const mergedReviewers = clone(seed.reviewers);
    for (const [name, metrics] of cloudReviewers.entries()) {
      mergedReviewers[name] = { likes: metrics.likes, views: metrics.views };
    }
    for (const r of reviewMap.values()) {
      if (r.nickname && !Object.hasOwn(mergedReviewers, r.nickname)) {
        mergedReviewers[r.nickname] = { likes: 0, views: 0 };
      }
    }

    data = {
      restaurants: Array.from(storeMap.values()),
      reviews: Array.from(reviewMap.values()),
      reviewers: mergedReviewers
    };
  }

  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3100);
  }

  function persistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localBaseData));
      return true;
    } catch (_) {
      return false;
    }
  }

  function refresh() {
    model = new window.FoodModel(data);
    renderStats();
    renderCategories();
    renderStores();
    renderDebug();

    const adminOpen = !$('admin-modal').classList.contains('hidden');
    const editingAdmin = adminOpen && $('admin-modal').contains(document.activeElement) && !justSubmittedAdmin;
    renderReviewers(!editingAdmin);
    renderAdminStores(!editingAdmin);
    renderAdminReviews(!editingAdmin);
    justSubmittedAdmin = false;

    renderFameRanking();
    $('favorites-count').textContent = favorites.size;
    $('favorites-toggle').setAttribute('aria-pressed', String(favoritesOnly));
    if (recommendationsVisible) renderRecommendation();
    if (activeStore && !model.getStore(activeStore)) closeModal();
  }

  function renderStats() {
    $('stat-stores').textContent = data.restaurants.length;
    $('stat-reviews').textContent = data.reviews.length;
    let sum = 0;
    for (const r of data.reviews) sum += r.rating;
    $('stat-avg').textContent = data.reviews.length ? (sum / data.reviews.length).toFixed(1) : '—';
  }

  function renderCategories() {
    const categories = ['全部'];
    for (const store of data.restaurants) if (!categories.includes(store.category)) categories.push(store.category);
    if (!categories.includes(currentCategory)) currentCategory = '全部';
    $('categories').innerHTML = categories.map(c => `<button type="button" data-category="${html(c)}" class="chip ${currentCategory === c ? 'active' : ''}">${html(c)}</button>`).join('') +
      `<button type="button" data-only-favorites="true" class="chip fav-chip ${favoritesOnly ? 'active' : ''}" aria-pressed="${favoritesOnly}">♥ 我的最愛（${favorites.size}）</button>`;
  }

  function storeCard({ store, stats }, index) {
    return `<article class="store-card">
      <div class="store-banner b${(index % 6) + 1}"><span class="banner-badge">${html(store.category)}</span><span class="food-emoji">${iconFor(store.category)}</span></div>
      <div class="store-body">
        <div class="store-heading"><h3>${html(store.name)}</h3><span class="store-badges"><span class="stars" title="平均評分">★ ${rounded(stats.average)}</span><button type="button" class="favorite-btn ${favorites.has(store.id) ? 'is-favorite' : ''}" data-favorite-id="${html(store.id)}" aria-label="${favorites.has(store.id) ? '移除最愛' : '加入最愛'}" aria-pressed="${favorites.has(store.id)}">${favorites.has(store.id) ? '♥' : '♡'}</button></span></div>
        <div class="store-meta">${html(store.taste)}口味 · ${stats.count} 則評論 · 知名度加權 ${rounded(stats.weighted)}</div>
        <p class="store-desc">${html(store.description || '歡迎大家留下用餐心得！')}</p>
        <div class="card-footer"><span class="price" title="由各則評論填寫的消費金額取平均"><small>評論均價 </small>${money(stats.averagePrice)}</span><button type="button" class="open-store" data-store-id="${html(store.id)}">查看評論 & 走勢 ↗</button></div>
      </div>
    </article>`;
  }

  function renderStores() {
    const entries = model.searchStores($('search').value, currentCategory, $('store-sort').value).filter(row => !favoritesOnly || favorites.has(row.store.id));
    $('store-count').textContent = `${entries.length} 間店家`;
    $('store-list').innerHTML = entries.length
      ? entries.map((entry, i) => storeCard(entry, i)).join('')
      : `<div class="empty-card">${favoritesOnly ? '最愛清單目前沒有符合條件的店家，點店家旁的 ♡ 即可收藏。' : '沒有符合條件的店家，試試其他關鍵字或類型吧。'}</div>`;
  }

  function renderRecommendation() {
    const budget = Number($('budget').value);
    const taste = $('taste').value;
    if ($('budget').value.trim() === '' || !Number.isFinite(budget) || budget < 0 || budget > 100000) {
      $('recommend-results').innerHTML = '<p class="inline-note">請輸入 0～100000 的預算。</p>';
      return;
    }
    const rows = model.recommend(budget, taste);
    $('recommend-results').innerHTML = rows.length
      ? `<div class="rec-list">${rows.map((r, index) => `<button type="button" class="rec-item" data-store-id="${html(r.store.id)}"><span class="rec-rank">${index + 1}</span><span><b>${html(r.store.name)}</b><small>評論均價 ${money(r.stats.averagePrice)} · ${r.stats.count} 則評論</small></span><span class="rec-score">${r.score.toFixed(1)}</span></button>`).join('')}</div>`
      : '<p class="inline-note" style="color:#d5e5d8;margin-top:13px">沒有符合口味或評論均價預算的店家（無評論的店家不參與推薦），請調整條件。</p>';
  }

  function renderDebug() {
    $('hash-debug').textContent = model.hashBuckets().map(b => `${String(b.index).padStart(2, '0')} │${b.keys.length ? b.keys.join(' → ') : '（空）'}`).join('\n');
  }

  function renderReviewers(refillInputs = true) {
    const select = $('reviewer-select');
    const old = select.value;
    const names = Object.keys(data.reviewers);
    select.innerHTML = names.map(name => `<option value="${html(name)}">${html(name)}</option>`).join('');
    if (names.includes(old)) select.value = old;
    if (refillInputs) {
      const record = data.reviewers[select.value] || { likes: 0, views: 0 };
      $('reviewer-likes').value = record.likes;
      $('reviewer-views').value = record.views;
    }
    renderReviewerPreview();
  }

  function renderReviewerPreview() {
    const name = $('reviewer-select').value;
    if (!name) { $('reviewer-preview').innerHTML = '<small>尚無評論者</small>'; return; }
    const count = model.getReviewerMetrics(name).count;
    const likes = Number($('reviewer-likes').value);
    const views = Number($('reviewer-views').value);
    if ($('reviewer-likes').value === '' || $('reviewer-views').value === '' ||
        !Number.isInteger(likes) || likes < 0 || likes > 100000 ||
        !Number.isInteger(views) || views < 0 || views > 10000000) {
      $('reviewer-preview').textContent = '請輸入有效的非負整數。';
      return;
    }
    const s = model.calculateFame(count, likes, views);
    $('reviewer-preview').innerHTML = `<div class="fame-preview-header"><span>即時試算知名度</span><strong>${s.fame.toFixed(1)} / 100</strong></div>
      <div class="fame-breakdown"><span>評論 ${count} 則 → ${s.reviewPoints.toFixed(1)} / 40 分</span><span>獲讚 ${likes} 次 → ${s.likePoints.toFixed(1)} / 40 分</span><span>瀏覽 ${views} 次 → ${s.viewPoints.toFixed(1)} / 20 分</span></div>
      <small>推薦加權倍率：${(1 + s.fame / 25).toFixed(2)} 倍 · 按「儲存」後同步更新所有人的推薦</small>`;
  }

  function renderAdminStores(refillInputs = true) {
    const select = $('admin-store-select');
    const old = select.value;
    select.innerHTML = data.restaurants.map(s => `<option value="${html(s.id)}">${html(s.name)}（${html(s.id)}）</option>`).join('');
    if (data.restaurants.some(s => s.id === old)) select.value = old;
    if (refillInputs) fillStoreEditor();
  }

  function fillStoreEditor() {
    const store = model.getStore($('admin-store-select').value);
    for (const id of ['edit-store-name', 'edit-store-category', 'edit-store-description', 'edit-store-hours', 'edit-store-address', 'edit-store-phone', 'edit-store-menu']) $(id).disabled = !store;
    $('edit-store-taste').disabled = !store;
    $('edit-store-name').value = store?.name || '';
    $('edit-store-category').value = store?.category || '';
    $('edit-store-taste').value = store?.taste || '清淡';
    $('edit-store-description').value = store?.description || '';
    $('edit-store-hours').value = store?.hours || '';
    $('edit-store-address').value = store?.address || '';
    $('edit-store-phone').value = store?.phone || '';
    $('edit-store-menu').value = (store?.menu || []).map(item => `${item.name} \vert{}${item.price}`).join('\n');
  }

  function renderAdminReviews(refillInputs = true) {
    const select = $('admin-review-select');
    const old = select.value;
    const ordered = window.DS.mergeSort(data.reviews, (a,b)=>b.id-a.id);
    select.innerHTML = ordered.map(r => `<option value="${r.id}">#${r.id} ·${html(model.getStore(r.store_id)?.name || '店家')} · ${html(r.nickname)} ·${r.rating}★</option>`).join('');
    if (data.reviews.some(r => String(r.id) === old)) select.value = old;
    if (refillInputs) fillReviewEditor();
  }

  function fillReviewEditor() {
    const review = data.reviews.find(r=>String(r.id)===$('admin-review-select').value);
    for (const id of ['edit-review-nickname', 'edit-review-rating', 'edit-review-date', 'edit-review-price', 'edit-review-items', 'edit-review-comment', 'edit-review-photo', 'edit-review-photo-remove']) $(id).disabled = !review;
    $('edit-review-nickname').value = review?.nickname || '';
    $('edit-review-rating').value = String(review?.rating || 5);
    $('edit-review-date').value = review ? dateOnly(review.date) : '';
    $('edit-review-price').value = review?.price || '';
    $('edit-review-comment').value = review?.comment || '';
    $('edit-review-items').value = review?.items || '';
    $('edit-review-photo').value = '';
    $('edit-review-photo-remove').checked = false;
    $('edit-photo-hint').textContent = review?.photo ? '目前已有照片；可更換或勾選移除。' : '目前無照片；可上傳 JPG / PNG / WebP / GIF。';
  }

  function renderFameRanking() {
    const rows = window.DS.mergeSort(Object.keys(data.reviewers).map(name => ({
      name, metrics: model.getReviewerMetrics(name)
    })), (a, b) => b.metrics.fame - a.metrics.fame || a.name.localeCompare(b.name, 'zh-Hant'));
    $('fame-ranking').innerHTML = rows.length ? rows.map((item, index) => `<div class="fame-rank-row">
      <span class="fame-rank-num">${index + 1}</span>
      <span class="fame-rank-person"><b>${html(item.name)}</b><small>${item.metrics.count} 則評論 · ${item.metrics.likes} 讚 · ${item.metrics.views} 瀏覽</small></span>
      <strong>${item.metrics.fame.toFixed(1)}</strong></div>`).join('') : '<small>尚無評論者</small>';
  }

  function trendSVG(points) {
    if (!points.length) return '<p class="empty-card">目前尚無評分資料</p>';
    const w = 700, h = 225, l = 46, r = 16, t = 18, b = 36;
    const plotW = w - l - r, plotH = h - t - b;
    const xAt = i => points.length === 1 ? l + plotW / 2 : l + (plotW * i) / (points.length - 1);
    const yAt = rating => t + (5 - rating) / 4 * plotH;
    const values = points.map((p, i) => ({ x: xAt(i), y: yAt(p.average), p }));
    const coordinates = values.map(v => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ');
    let svg = `<svg viewBox="0 0 ${w}${h}" role="img" aria-label="每日平均星等折線圖，數值從 1 至 5 星">`;
    for (let i = 1; i <= 5; i++) {
      const y = yAt(i);
      svg += `<line x1="${l}" x2="${w-r}" y1="${y}" y2="${y}" stroke="#dfe9de" stroke-dasharray="4 4"/>`;
      svg += `<text x="${l-15}" y="${y+4}" font-size="11" fill="#82958b" text-anchor="middle">${i}</text>`;
    }
    if (values.length > 1) svg += `<polyline points="${coordinates}" fill="none" stroke="#27845f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    const every = Math.max(1, Math.ceil(points.length / 6));
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      svg += `<circle cx="${v.x}" cy="${v.y}" r="5" stroke="white" stroke-width="2" fill="#1e8a63"><title>${html(v.p.day)}：${v.p.average.toFixed(2)} 星（${v.p.count} 則）</title></circle>`;
      if (i % every === 0 || i === values.length - 1) svg += `<text x="${v.x}" y="${h-11}" font-size="10" fill="#73897b" text-anchor="middle">${html(v.p.day.slice(5