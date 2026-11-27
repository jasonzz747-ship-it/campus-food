/* 食在校園 v6：全功能雲端即時同步版（新增/編輯店家、新增/編輯評論、知名度數據、匯入/還原皆同步至 Firebase） */
(() => {
  'use strict';
  const STORAGE_KEY = 'campus_eats_demo_v5';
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
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const ICONS = { '便當': '🍱', '麵食': '🍜', '日式': '🍛', '早餐': '🥪', '韓式': '🥘', '健康餐': '🥗', '中式': '🥟', '甜點': '🍰', '飲料': '🧋' };
  const iconFor = category => ICONS[category] || '🍽️';
  const starLine = rating => rating == null ? '☆☆☆☆☆' : '★'.repeat(Math.max(0, Math.round(rating))) + '☆'.repeat(5 - Math.max(0, Math.round(rating)));

  function validData(data) {
    if (!data || !Array.isArray(data.restaurants) || !Array.isArray(data.reviews) || !data.reviewers || typeof data.reviewers !== 'object' || Array.isArray(data.reviewers)) return false;
    if (data.restaurants.length > 200 || data.reviews.length > 5000 || Object.keys(data.reviewers).length > 1000) return false;
    const ids = new Set();
    for (const s of data.restaurants) {
      if (!s || typeof s.id !== 'string' || !/^R\d{3,7}$/.test(s.id) || ids.has(s.id) || typeof s.name !== 'string' || s.name.length > 60 || !s.name ||
          typeof s.category !== 'string' || s.category.length > 30 || typeof s.taste !== 'string' || !['清淡','濃郁','辣味'].includes(s.taste) ||
          (s.description != null && (typeof s.description !== 'string' || s.description.length > 200))) return false;
      ids.add(s.id);
    }
    const reviewIds = new Set();
    for (const r of data.reviews) {
      if (!r || !Number.isSafeInteger(r.id) || r.id < 1 || reviewIds.has(r.id) || !ids.has(r.store_id) ||
          typeof r.nickname !== 'string' || !r.nickname || r.nickname.length > 30 || !Number.isInteger(r.rating) || r.rating < 1 || r.rating > 5 ||
          !Number.isSafeInteger(r.price) || r.price < 1 || r.price > 99999 ||
          typeof r.comment !== 'string' || !r.comment || r.comment.length > 500 || typeof r.date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}/.test(r.date) || Number.isNaN(Date.parse(r.date))) return false;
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
      }
    }
    if (Array.isArray(upgraded.reviews)) {
      for (const review of upgraded.reviews) {
        if (review.price === undefined && oldStorePrices[review.store_id] !== undefined) review.price = oldStorePrices[review.store_id];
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
    return clone(window.DEMO_DATA);
  }

  let localBaseData = loadLocalData();
  let cloudStores = new Map();
  let cloudReviews = new Map();
  let reviewDocIdMap = new Map();
  let cloudReviewers = new Map();
  let data = clone(window.db ? window.DEMO_DATA : localBaseData);
  let model = new window.FoodModel(data);
  let currentCategory = '全部';
  let activeStore = null;
  let reviewOrder = 'new';
  let recommendationsVisible = false;
  let justSubmittedReview = false;
  let justSubmittedAdmin = false;
  let toastTimer;

  function rebuildMergedData() {
    const seed = clone(window.db ? window.DEMO_DATA : localBaseData);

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
    $('categories').innerHTML = categories.map(c => `<button type="button" data-category="${html(c)}" class="chip ${currentCategory === c ? 'active' : ''}">${html(c)}</button>`).join('');
  }

  function storeCard({ store, stats }, index) {
    return `<article class="store-card">
      <div class="store-banner b${(index % 6) + 1}"><span class="banner-badge">${html(store.category)}</span><span class="food-emoji">${iconFor(store.category)}</span></div>
      <div class="store-body">
        <div class="store-heading"><h3>${html(store.name)}</h3><span class="stars" title="平均評分">★ ${rounded(stats.average)}</span></div>
        <div class="store-meta">${html(store.taste)}口味 · ${stats.count} 則評論 · 知名度加權 ${rounded(stats.weighted)}</div>
        <p class="store-desc">${html(store.description || '歡迎大家留下用餐心得！')}</p>
        <div class="card-footer"><span class="price" title="由各則評論填寫的消費金額取平均"><small>評論均價 </small>${money(stats.averagePrice)}</span><button type="button" class="open-store" data-store-id="${html(store.id)}">查看評論 & 走勢 ↗</button></div>
      </div>
    </article>`;
  }

  function renderStores() {
    const entries = model.searchStores($('search').value, currentCategory, $('store-sort').value);
    $('store-count').textContent = `${entries.length} 間店家`;
    $('store-list').innerHTML = entries.length
      ? entries.map((entry, i) => storeCard(entry, i)).join('')
      : '<div class="empty-card">沒有符合條件的店家，試試其他關鍵字或類型吧。</div>';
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
    $('hash-debug').textContent = model.hashBuckets().map(b => `${String(b.index).padStart(2, '0')} │ ${b.keys.length ? b.keys.join(' → ') : '（空）'}`).join('\n');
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
    for (const id of ['edit-store-name', 'edit-store-category', 'edit-store-description']) $(id).disabled = !store;
    $('edit-store-taste').disabled = !store;
    $('edit-store-name').value = store?.name || '';
    $('edit-store-category').value = store?.category || '';
    $('edit-store-taste').value = store?.taste || '清淡';
    $('edit-store-description').value = store?.description || '';
  }

  function renderAdminReviews(refillInputs = true) {
    const select = $('admin-review-select');
    const old = select.value;
    const ordered = window.DS.mergeSort(data.reviews, (a,b)=>b.id-a.id);
    select.innerHTML = ordered.map(r => `<option value="${r.id}">#${r.id} · ${html(model.getStore(r.store_id)?.name || '店家')} · ${html(r.nickname)} · ${r.rating}★</option>`).join('');
    if (data.reviews.some(r => String(r.id) === old)) select.value = old;
    if (refillInputs) fillReviewEditor();
  }

  function fillReviewEditor() {
    const review = data.reviews.find(r=>String(r.id)===$('admin-review-select').value);
    for (const id of ['edit-review-nickname', 'edit-review-rating', 'edit-review-date', 'edit-review-price', 'edit-review-comment']) $(id).disabled = !review;
    $('edit-review-nickname').value = review?.nickname || '';
    $('edit-review-rating').value = String(review?.rating || 5);
    $('edit-review-date').value = review ? dateOnly(review.date) : '';
    $('edit-review-price').value = review?.price || '';
    $('edit-review-comment').value = review?.comment || '';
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
    let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="每日平均星等折線圖，數值從 1 至 5 星">`;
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
      if (i % every === 0 || i === values.length - 1) svg += `<text x="${v.x}" y="${h-11}" font-size="10" fill="#73897b" text-anchor="middle">${html(v.p.day.slice(5))}</text>`;
    }
    return svg + '</svg>';
  }

  function reviewHTML(r) {
    const fame = model.getReviewerFame(r.nickname);
    const initials = r.nickname.slice(0, 1);
    return `<div class="review"><div class="review-top"><span class="avatar">${html(initials)}</span><span class="review-author"><b>${html(r.nickname)}</b><small>${html(dateOnly(r.date))} · 自動計算知名度 ${fame.toFixed(1)}/100</small></span><span class="review-rating">${starLine(r.rating)}</span></div><p class="review-text">${html(r.comment)}</p><span class="review-spend">本次消費：${money(r.price)}</span></div>`;
  }

  function renderModal() {
    const store = model.getStore(activeStore);
    if (!store) return;
    const stats = model.getStats(store.id);
    const reviews = model.getReviews(store.id, reviewOrder);
    const points = model.ratingTrend(store.id);
    const sorts = [['new','最新評論'],['old','最舊評論'],['good','好評優先'],['bad','負評優先']];
    $('modal-content').innerHTML = `
      <div class="modal-cover"><span class="big-emoji">${iconFor(store.category)}</span><div><span class="section-kicker">STORE DETAILS · ${html(store.id)}</span><h2 id="detail-title">${html(store.name)}</h2><p>${html(store.category)} · ${html(store.taste)}口味 · 評論均價 ${money(stats.averagePrice)}（${stats.count} 筆）</p></div></div>
      <div class="modal-content-inner">
        <div class="detail-stats"><div class="detail-stat"><b>★ ${rounded(stats.average)}</b><small>一般平均星等</small></div><div class="detail-stat"><b>${stats.count}</b><small>評論數量</small></div><div class="detail-stat"><b>${rounded(stats.weighted)}</b><small>知名度加權星等</small></div><div class="detail-stat"><b>${money(stats.averagePrice)}</b><small>評論平均消費</small></div></div>
        <div class="detail-heading"><div><h3>每日評分走勢</h3><p>每個點代表該日期所有評論的平均星等</p></div></div>
        <div class="chart-container">${trendSVG(points)}<p class="chart-caption">${points.length ? `日期 ${html(points[0].day)} ～ ${html(points[points.length-1].day)} · 共 ${points.length} 個有評論的日期` : '尚無資料'}</p></div>
        <div class="detail-heading"><div><h3>大家的評論</h3><p>按日期或星等排序</p></div><select id="review-order" aria-label="評論排序">${sorts.map(([value,label]) => `<option value="${value}" ${value === reviewOrder ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
        <div class="review-stack">${reviews.length ? reviews.map(reviewHTML).join('') : '<div class="empty-card">這間店還沒有評論，你可以留下第一則！</div>'}</div>
        <form id="add-review-form" class="review-form"><h3>✎ 新增評論</h3><div class="review-form-grid">
          <div class="field-group"><label for="review-nickname">評論者暱稱</label><input id="review-nickname" maxlength="30" required placeholder="例如：小美"></div>
          <div class="field-group"><label for="review-rating">評分（1～5 星）</label><select id="review-rating"><option value="5">★★★★★（5 星）</option><option value="4">★★★★（4 星）</option><option value="3">★★★（3 星）</option><option value="2">★★（2 星）</option><option value="1">★（1 星）</option></select></div>
          <div class="field-group"><label for="review-date">評論日期</label><input id="review-date" type="date" required value="${todayLocal()}"></div>
          <div class="field-group"><label for="review-price">本次消費金額（NT$）</label><input id="review-price" type="number" min="1" max="99999" step="1" inputmode="numeric" required placeholder="例如：120"></div>
        </div><div class="field-group" style="margin-top:12px"><label for="review-comment">文字評論</label><textarea id="review-comment" required maxlength="500" placeholder="寫下你對這間店的想法…"></textarea></div>
        <p class="inline-note">已啟用全站雲端同步：送出評論、修改店家或調整數據後，所有開啟網頁的人都會即時看到更新。</p>
        <button type="submit" class="btn btn-primary">送出評論 →</button></form>
      </div>`;
  }

  function redrawModalKeepingDraft() {
    if (!activeStore) return;
    const modalPanel = $('store-modal')?.querySelector('.modal-panel');
    const scrollTop = modalPanel ? modalPanel.scrollTop : 0;
    const draft = !justSubmittedReview && $('add-review-form') ? {
      nickname: $('review-nickname')?.value || '',
      rating: $('review-rating')?.value || '5',
      date: $('review-date')?.value || todayLocal(),
      price: $('review-price')?.value || '',
      comment: $('review-comment')?.value || ''
    } : null;

    renderModal();
    justSubmittedReview = false;

    if (draft && $('add-review-form')) {
      $('review-nickname').value = draft.nickname;
      $('review-rating').value = draft.rating;
      $('review-date').value = draft.date;
      $('review-price').value = draft.price;
      $('review-comment').value = draft.comment;
    }
    if (modalPanel) modalPanel.scrollTop = scrollTop;
  }

  function openModal(id) {
    if (!model.getStore(id)) return;
    activeStore = id;
    reviewOrder = 'new';
    renderModal();
    $('store-modal').classList.remove('hidden');
    $('store-modal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('close-modal').focus();
  }

  function closeModal() {
    activeStore = null;
    $('store-modal').classList.add('hidden');
    $('store-modal').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = $('admin-modal').classList.contains('hidden') ? '' : 'hidden';
  }

  function openAdmin() {
    if (activeStore) closeModal();
    $('admin-modal').classList.remove('hidden');
    $('admin-modal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('close-admin').focus();
  }

  function closeAdmin() {
    $('admin-modal').classList.add('hidden');
    $('admin-modal').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = activeStore ? 'hidden' : '';
    $('open-admin').focus();
  }

  function updateLocalFallback(message, redrawModal = false) {
    rebuildMergedData();
    persistLocal();
    refresh();
    if (redrawModal) renderModal();
    toast(message);
  }

  // ---- 串接 Firebase Firestore 全資料表即時監聽 ----
  function initFirebaseSync() {
    if (!window.db) return;

    // 1. 監聽店家新增與編輯
    window.db.collection('restaurants').onSnapshot(
      snapshot => {
        const nextStores = new Map();
        snapshot.forEach(doc => {
          const d = doc.data();
          const id = typeof d?.id === 'string' ? d.id : doc.id;
          if (!/^R\d{3,7}$/.test(id) || typeof d?.name !== 'string' || !d.name || d.name.length > 60 ||
              typeof d?.category !== 'string' || !d.category || d.category.length > 30 ||
              !['清淡','濃郁','辣味'].includes(d?.taste)) return;
          nextStores.set(id, {
            id,
            name: d.name.slice(0, 60),
            category: d.category.slice(0, 30),
            taste: d.taste,
            description: typeof d.description === 'string' ? d.description.slice(0, 200) : ''
          });
        });
        cloudStores = nextStores;
        rebuildMergedData();
        refresh();
        redrawModalKeepingDraft();
      },
      err => console.error('restaurants 同步失敗：', err)
    );

    // 2. 監聽評論新增與編輯
    window.db.collection('reviews').onSnapshot(
      snapshot => {
        const nextReviews = new Map();
        const nextDocIds = new Map();
        snapshot.forEach(doc => {
          const d = doc.data();
          if (!d || typeof d.store_id !== 'string' || typeof d.nickname !== 'string' || typeof d.comment !== 'string') return;
          const rating = Number(d.rating);
          const price = Number(d.price);
          const id = Number.isSafeInteger(d.id) && d.id > 0 ? d.id : null;
          const date = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d.date) ? d.date : `${todayLocal()}T12:00:00+08:00`;
          if (!id || !Number.isInteger(rating) || rating < 1 || rating > 5 || !Number.isSafeInteger(price) || price < 1 || price > 99999) return;
          nextReviews.set(id, {
            id,
            store_id: d.store_id,
            nickname: d.nickname.slice(0, 30),
            rating,
            price,
            comment: d.comment.slice(0, 500),
            date
          });
          nextDocIds.set(id, doc.id);
        });
        cloudReviews = nextReviews;
        reviewDocIdMap = nextDocIds;
        rebuildMergedData();
        refresh();
        redrawModalKeepingDraft();
      },
      err => console.error('reviews 同步失敗：', err)
    );

    // 3. 監聽評論者知名度數據（獲讚數、瀏覽數）
    window.db.collection('reviewers').onSnapshot(
      snapshot => {
        const nextReviewers = new Map();
        snapshot.forEach(doc => {
          const d = doc.data();
          const nickname = typeof d?.nickname === 'string' ? d.nickname : decodeURIComponent(doc.id);
          const likes = Number(d?.likes);
          const views = Number(d?.views);
          if (!nickname || nickname.length > 30 || !Number.isInteger(likes) || likes < 0 || likes > 100000 ||
              !Number.isInteger(views) || views < 0 || views > 10000000) return;
          nextReviewers.set(nickname, { likes, views });
        });
        cloudReviewers = nextReviewers;
        rebuildMergedData();
        refresh();
        redrawModalKeepingDraft();
      },
      err => console.error('reviewers 同步失敗：', err)
    );
  }

  async function withButtonLock(form, loadingText, fn) {
    const btn = form?.querySelector('button[type="submit"]');
    const originalText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = loadingText;
    }
    try {
      await fn();
    } finally {
      if (btn && document.body.contains(btn)) {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    }
  }

  // ---- 綁定網站互動 ----
  $('search').addEventListener('input', renderStores);
  $('store-sort').addEventListener('change', renderStores);
  $('categories').addEventListener('click', e => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    currentCategory = btn.dataset.category;
    renderCategories();
    renderStores();
  });

  function storeButtonClick(e) {
    const button = e.target.closest('[data-store-id]');
    if (button) openModal(button.dataset.storeId);
  }
  $('store-list').addEventListener('click', storeButtonClick);
  $('recommend-results').addEventListener('click', storeButtonClick);
  $('recommend-btn').addEventListener('click', () => { recommendationsVisible = true; renderRecommendation(); });
  $('budget').addEventListener('input', () => { if (recommendationsVisible) renderRecommendation(); });
  $('taste').addEventListener('change', () => { if (recommendationsVisible) renderRecommendation(); });
  $('open-admin').addEventListener('click', openAdmin);
  $('close-admin').addEventListener('click', closeAdmin);
  $('admin-modal').addEventListener('click', e => { if (e.target === $('admin-modal')) closeAdmin(); });
  $('close-modal').addEventListener('click', closeModal);
  $('store-modal').addEventListener('click', e => { if (e.target === $('store-modal')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('admin-modal').classList.contains('hidden')) closeAdmin(); else if (activeStore) closeModal(); } });

  $('modal-content').addEventListener('change', e => {
    if (e.target.id === 'review-order') {
      reviewOrder = e.target.value;
      const scrollTop = $('store-modal').querySelector('.modal-panel').scrollTop;
      renderModal();
      $('store-modal').querySelector('.modal-panel').scrollTop = scrollTop;
    }
  });

  // 1. 新增評論（同步至雲端）
  $('modal-content').addEventListener('submit', async e => {
    if (e.target.id === 'add-review-form') {
      e.preventDefault();
      const nickname = $('review-nickname').value.trim();
      const comment = $('review-comment').value.trim();
      const rating = Number($('review-rating').value);
      const day = $('review-date').value;
      const priceText = $('review-price').value.trim();
      const price = Number(priceText);
      if (!nickname || nickname.length > 30 || !comment || comment.length > 500 || !Number.isInteger(rating) || rating < 1 || rating > 5 || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) ||
          priceText === '' || !Number.isSafeInteger(price) || price < 1 || price > 99999) return toast('請檢查暱稱、星等、日期、花費（1～99999 元）及評論內容。');
      if (data.reviews.length >= 5000) return toast('已達評論數量上限。');

      const maxId = data.reviews.reduce((m, r) => Math.max(m, r.id), 0);
      const newReview = {
        id: Math.max(Date.now(), maxId + 1),
        store_id: activeStore,
        nickname,
        rating,
        price,
        comment,
        date: `${day}T12:00:00+08:00`
      };

      if (window.db) {
        await withButtonLock(e.target, '同步中…', async () => {
          try {
            justSubmittedReview = true;
            await window.db.collection('reviews').doc(String(newReview.id)).set({
              ...newReview,
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            if (!Object.hasOwn(data.reviewers, nickname)) {
              await window.db.collection('reviewers').doc(encodeURIComponent(nickname)).set({
                nickname,
                likes: 0,
                views: 0
              });
            }
            toast('評論已送出並同步給所有人！');
          } catch (err) {
            justSubmittedReview = false;
            console.error('新增評論失敗：', err);
            toast('雲端送出失敗，請確認已發布新版 Firebase 規則。');
          }
        });
      } else {
        localBaseData.reviews.push(newReview);
        if (!Object.hasOwn(localBaseData.reviewers, nickname)) localBaseData.reviewers[nickname] = { likes: 0, views: 0 };
        updateLocalFallback('評論已加入，平均星等、評論均價及走勢已更新。', true);
      }
      return;
    }
  });

  // 2. 編輯現有店家（同步至雲端）
  $('admin-store-select').addEventListener('change', fillStoreEditor);
  $('edit-store-form').addEventListener('submit', async e => {
    e.preventDefault();
    const store = model.getStore($('admin-store-select').value);
    if (!store) return toast('請先選擇店家。');
    const name = $('edit-store-name').value.trim();
    const category = $('edit-store-category').value.trim();
    const taste = $('edit-store-taste').value;
    const description = $('edit-store-description').value.trim();
    if (!name || name.length > 60 || !category || category.length > 30 || !['清淡','濃郁','辣味'].includes(taste) || description.length > 200) return toast('請檢查店家名稱、類型、口味與介紹。');

    const updatedStore = { id: store.id, name, category, taste, description };
    if (window.db) {
      await withButtonLock(e.target, '同步中…', async () => {
        try {
          justSubmittedAdmin = true;
          await window.db.collection('restaurants').doc(store.id).set(updatedStore);
          toast('店家資料已更新並同步給所有人！');
        } catch (err) {
          justSubmittedAdmin = false;
          console.error('更新店家失敗：', err);
          toast('雲端更新失敗，請確認已發布新版 Firebase 規則。');
        }
      });
    } else {
      const target = localBaseData.restaurants.find(s => s.id === store.id);
      if (target) Object.assign(target, updatedStore);
      updateLocalFallback('店家資料已更新。');
    }
  });

  // 3. 編輯既有評論（同步至雲端）
  $('admin-review-select').addEventListener('change', fillReviewEditor);
  $('edit-review-form').addEventListener('submit', async e => {
    e.preventDefault();
    const review = data.reviews.find(r => String(r.id) === $('admin-review-select').value);
    if (!review) return toast('請先選擇評論。');
    const nickname = $('edit-review-nickname').value.trim();
    const rating = Number($('edit-review-rating').value);
    const date = $('edit-review-date').value;
    const priceText = $('edit-review-price').value.trim();
    const price = Number(priceText);
    const comment = $('edit-review-comment').value.trim();
    if (!nickname || nickname.length > 30 || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) ||
        priceText === '' || !Number.isSafeInteger(price) || price < 1 || price > 99999 ||
        !comment || comment.length > 500) return toast('請檢查暱稱、星等、日期、消費金額與評論內容。');

    const updatedReview = {
      id: review.id,
      store_id: review.store_id,
      nickname,
      rating,
      date: `${date}T12:00:00+08:00`,
      price,
      comment
    };

    if (window.db) {
      await withButtonLock(e.target, '同步中…', async () => {
        try {
          justSubmittedAdmin = true;
          const docId = reviewDocIdMap.get(review.id) || String(review.id);
          await window.db.collection('reviews').doc(docId).set({
            ...updatedReview,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          if (!Object.hasOwn(data.reviewers, nickname)) {
            await window.db.collection('reviewers').doc(encodeURIComponent(nickname)).set({
              nickname,
              likes: 0,
              views: 0
            });
          }
          toast('評論已修改並同步給所有人！');
        } catch (err) {
          justSubmittedAdmin = false;
          console.error('修改評論失敗：', err);
          toast('雲端修改失敗，請確認已發布新版 Firebase 規則。');
        }
      });
    } else {
      const target = localBaseData.reviews.find(r => r.id === review.id);
      if (target) Object.assign(target, updatedReview);
      if (!Object.hasOwn(localBaseData.reviewers, nickname)) localBaseData.reviewers[nickname] = { likes: 0, views: 0 };
      updateLocalFallback('評論已修改，平均評分、均價與走勢已更新。');
    }
  });

  // 4. 新增店家（同步至雲端）
  $('add-store-form').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('new-store-name').value.trim();
    const category = $('new-store-category').value.trim();
    const taste = $('new-store-taste').value;
    if (!name || !category || name.length > 30 || category.length > 15) return toast('請填寫正確的店家名稱與類型。');
    if (data.restaurants.length >= 200) return toast('已達店家數量上限。');

    const nextNumber = data.restaurants.reduce((max, store) => Math.max(max, Number(store.id.slice(1))), 0) + 1;
    const id = 'R' + String(nextNumber).padStart(3, '0');
    const newStore = { id, name, category, taste, description: '歡迎留下第一則評論！' };

    if (window.db) {
      await withButtonLock(e.target, '同步中…', async () => {
        try {
          justSubmittedAdmin = true;
          await window.db.collection('restaurants').doc(id).set(newStore);
          $('new-store-name').value = '';
          toast('新店家已建立並同步給所有人！');
        } catch (err) {
          justSubmittedAdmin = false;
          console.error('新增店家失敗：', err);
          toast('雲端新增失敗，請確認已發布新版 Firebase 規則。');
        }
      });
    } else {
      localBaseData.restaurants.push(newStore);
      $('new-store-name').value = '';
      updateLocalFallback('新店家已建立，可以點進去寫第一則評論。');
    }
  });

  // 5. 修改評論者獲讚數與瀏覽數（同步至雲端）
  $('reviewer-select').addEventListener('change', () => renderReviewers(true));
  $('reviewer-likes').addEventListener('input', renderReviewerPreview);
  $('reviewer-views').addEventListener('input', renderReviewerPreview);
  $('edit-reviewer-form').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('reviewer-select').value;
    const likes = Number($('reviewer-likes').value);
    const views = Number($('reviewer-views').value);
    if (!Object.hasOwn(data.reviewers, name) || $('reviewer-likes').value === '' || $('reviewer-views').value === '' ||
        !Number.isInteger(likes) || likes < 0 || likes > 100000 ||
        !Number.isInteger(views) || views < 0 || views > 10000000) return toast('獲讚與瀏覽數必須是有效的非負整數。');

    if (window.db) {
      await withButtonLock(e.target, '同步中…', async () => {
        try {
          justSubmittedAdmin = true;
          await window.db.collection('reviewers').doc(encodeURIComponent(name)).set({
            nickname: name,
            likes,
            views
          });
          const count = model.getReviewerMetrics(name).count;
          const fame = model.calculateFame(count, likes, views).fame;
          toast(`「${name}」的知名度已更新為 ${fame.toFixed(1)} / 100 並同步給所有人！`);
        } catch (err) {
          justSubmittedAdmin = false;
          console.error('更新知名度失敗：', err);
          toast('雲端更新失敗，請確認已發布新版 Firebase 規則。');
        }
      });
    } else {
      localBaseData.reviewers[name] = { likes, views };
      updateLocalFallback(`「${name}」的知名度已自動更新為 ${model.getReviewerFame(name).toFixed(1)} / 100。`);
    }
  });

  // 6. 還原預設資料（清除雲端異動與本機快取）
  $('reset-data').addEventListener('click', async () => {
    if (!confirm('要清除所有人在雲端新增或修改的店家、評論與知名度數據，將全站還原成 data.js 的預設內容嗎？')) return;
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LEGACY_STORAGE_KEY); localStorage.removeItem(OLDER_STORAGE_KEY); } catch (_) {}
    localBaseData = clone(window.DEMO_DATA);
    if (activeStore) closeModal();
    currentCategory = '全部';
    recommendationsVisible = false;
    $('recommend-results').innerHTML = '';

    if (window.db) {
      try {
        const collections = ['restaurants', 'reviews', 'reviewers'];
        for (const col of collections) {
          const snap = await window.db.collection(col).get();
          const docs = snap.docs;
          for (let i = 0; i < docs.length; i += 400) {
            const batch = window.db.batch();
            docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
            await batch.commit();
          }
        }
        toast('全站雲端與本機資料皆已還原為預設值。');
      } catch (err) {
        console.error('還原雲端資料失敗：', err);
        toast('雲端還原失敗，請確認 Firebase 規則設定。');
      }
    } else {
      rebuildMergedData();
      refresh();
      toast('資料已還原。');
    }
  });

  // 7. 匯出 JSON
  $('export-data').addEventListener('click', () => {
    const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campus-food-data.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    toast('已匯出目前的資料。');
  });

  // 8. 匯入 JSON（同步寫入雲端）
  $('import-data').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1500000) { toast('JSON 檔案太大（上限 1.5 MB）。'); e.target.value=''; return; }
    try {
      const imported = JSON.parse(await file.text());
      const upgraded = upgradeData(imported);
      if (!validData(upgraded)) throw Error('格式不符');

      if (window.db) {
        const ops = [];
        for (const s of upgraded.restaurants) {
          ops.push({ ref: window.db.collection('restaurants').doc(s.id), payload: s });
        }
        for (const r of upgraded.reviews) {
          const docId = reviewDocIdMap.get(r.id) || String(r.id);
          ops.push({ ref: window.db.collection('reviews').doc(docId), payload: r });
        }
        for (const [nickname, metrics] of Object.entries(upgraded.reviewers)) {
          ops.push({
            ref: window.db.collection('reviewers').doc(encodeURIComponent(nickname)),
            payload: { nickname, likes: metrics.likes, views: metrics.views }
          });
        }
        for (let i = 0; i < ops.length; i += 400) {
          const batch = window.db.batch();
          ops.slice(i, i + 400).forEach(op => batch.set(op.ref, op.payload));
          await batch.commit();
        }
        currentCategory = '全部';
        if (activeStore) closeModal();
        toast('JSON 匯入成功，已同步更新至所有人的畫面！');
      } else {
        localBaseData = clone(upgraded);
        currentCategory = '全部';
        if (activeStore) closeModal();
        rebuildMergedData();
        refresh();
        persistLocal();
        toast('JSON 匯入成功，店家、評論和推薦已更新。');
      }
    } catch (_) { toast('匯入失敗：請使用本站匯出的 JSON，或檢查資料格式。'); }
    e.target.value = '';
  });

  rebuildMergedData();
  refresh();
  initFirebaseSync();
})();