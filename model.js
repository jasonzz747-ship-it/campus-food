/* 核心商業邏輯：使用 structures.js 的四個自行實作演算法。
 * 瀏覽器畫面在 app.js，計算在這裡；口頭報告時可從此檔講解。
 */
(function (root) {
  'use strict';
  const { HashTable, LinkedList, mergeSort, MaxHeap } = root.DS;

  class FoodModel {
    constructor(data) {
      this.data = data;
      this.storeTable = new HashTable(17);
      this.reviewLists = Object.create(null);
      this.reviewCountsByAuthor = Object.create(null);
      // 以店家 ID 建立 Hash Table 與 Linked List。
      for (const store of data.restaurants) {
        this.storeTable.set(store.id, store);
        this.reviewLists[store.id] = new LinkedList();
      }
      for (const review of data.reviews) {
        const list = this.reviewLists[review.store_id];
        if (list) list.append(review);
        // 評論數由資料自動統計，不再人工輸入「知名度」。
        this.reviewCountsByAuthor[review.nickname] = (this.reviewCountsByAuthor[review.nickname] || 0) + 1;
      }
    }
    getStore(id) {
      return this.storeTable.get(id); // Hash Table 平均 O(1)
    }
    addReview(review) {
      // 使用者新增評論時，直接呼叫 Linked List 的 O(1) 尾端插入。
      const list = this.reviewLists[review.store_id];
      if (!list) return false;
      list.append(review);
      this.data.reviews.push(review); // 另存到 JSON／localStorage 的原始資料
      this.reviewCountsByAuthor[review.nickname] = (this.reviewCountsByAuthor[review.nickname] || 0) + 1;
      return true;
    }
    // 課堂自訂規則：評論數占 40 分、獲讚占 40 分、瀏覽占 20 分。
    // 達到門檻就拿滿該項分數；超過門檻不再增加，總分最高 100 分。
    calculateFame(count, likes, views) {
      const reviewPoints = Math.min(count / 10, 1) * 40;
      const likePoints = Math.min(likes / 100, 1) * 40;
      const viewPoints = Math.min(views / 1000, 1) * 20;
      const fame = Number((reviewPoints + likePoints + viewPoints).toFixed(1));
      return { reviewPoints, likePoints, viewPoints, fame };
    }
    getReviewerMetrics(nickname) {
      const record = Object.hasOwn(this.data.reviewers, nickname)
        ? this.data.reviewers[nickname] : { likes: 0, views: 0 };
      const count = this.reviewCountsByAuthor[nickname] || 0;
      const likes = record.likes;
      const views = record.views;
      return { count, likes, views, ...this.calculateFame(count, likes, views) };
    }
    getReviewerFame(nickname) {
      return this.getReviewerMetrics(nickname).fame;
    }
    getReviews(id, order = 'new') {
      const list = this.reviewLists[id];
      if (!list) return [];
      const compare = (a, b) => {
        if (order === 'old') return a.date.localeCompare(b.date) || a.id - b.id;
        if (order === 'good') return b.rating - a.rating || b.date.localeCompare(a.date) || b.id - a.id;
        if (order === 'bad') return a.rating - b.rating || b.date.localeCompare(a.date) || b.id - a.id;
        return b.date.localeCompare(a.date) || b.id - a.id;
      };
      return mergeSort(list.toArray(), compare); // 沒有使用 Array.sort()
    }
    getStats(id) {
      const list = this.reviewLists[id];
      let count = 0, total = 0, weightedTotal = 0, totalWeight = 0, totalSpend = 0;
      if (list) list.forEach(r => {
        count++;
        total += r.rating;
        totalSpend += r.price; // 每則評論自行輸入的實際消費價格
        const weight = 1 + this.getReviewerFame(r.nickname) / 25;
        weightedTotal += r.rating * weight;
        totalWeight += weight;
      });
      return {
        count,
        average: count ? total / count : null,
        averagePrice: count ? totalSpend / count : null, // 全部評論的平均消費
        weighted: count ? weightedTotal / totalWeight : null
      };
    }
    searchStores(query = '', category = '全部', order = 'rating') {
      const q = query.trim().toLocaleLowerCase();
      const list = this.data.restaurants.filter(s =>
        (category === '全部' || s.category === category) &&
        (!q || `${s.name} ${s.category} ${s.taste} ${s.description || ''}`.toLocaleLowerCase().includes(q))
      ).map(store => ({ store, stats: this.getStats(store.id) }));
      const compare = (a, b) => {
        if (order === 'price') return (a.stats.averagePrice ?? Infinity) - (b.stats.averagePrice ?? Infinity) || a.store.name.localeCompare(b.store.name, 'zh-Hant');
        if (order === 'fame') return (b.stats.weighted ?? -1) - (a.stats.weighted ?? -1) || a.store.name.localeCompare(b.store.name, 'zh-Hant');
        if (order === 'new') return a.store.name.localeCompare(b.store.name, 'zh-Hant');
        return (b.stats.average ?? -1) - (a.stats.average ?? -1) || a.store.name.localeCompare(b.store.name, 'zh-Hant');
      };
      return mergeSort(list, compare);
    }
    recommend(budget, taste) {
      const heap = new MaxHeap(row => row.score);
      for (const store of this.data.restaurants) {
        if (taste !== '不限' && store.taste !== taste) continue;
        const stats = this.getStats(store.id);
        if (stats.count === 0 || stats.averagePrice === null) continue; // 無評論的店沒有平均消費或推薦分數
        if (Math.round(stats.averagePrice) > budget) continue; // 與畫面顯示的四捨五入均價一致
        const score = stats.weighted * 20; // 星等 0～5 -> 分數 0～100
        heap.push({ store, stats, score });
      }
      const result = [];
      for (let i = 0; i < 3 && heap.size; i++) result.push(heap.pop());
      return result;
    }
    ratingTrend(id) {
      const days = Object.create(null);
      const list = this.reviewLists[id];
      if (list) list.forEach(r => {
        const day = r.date.slice(0, 10);
        if (!days[day]) days[day] = { sum: 0, count: 0 };
        days[day].sum += r.rating;
        days[day].count++;
      });
      return mergeSort(Object.keys(days), (a, b) => a.localeCompare(b)).map(day => ({
        day, average: days[day].sum / days[day].count, count: days[day].count
      }));
    }
    hashBuckets() {
      return this.storeTable.debugBuckets();
    }
  }
  root.FoodModel = FoodModel;
  if (typeof module !== 'undefined' && module.exports) module.exports = FoodModel;
})(typeof window !== 'undefined' ? window : globalThis);
