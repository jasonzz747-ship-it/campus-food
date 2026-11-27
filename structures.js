/* 資料結構課期末專題：四種自行實作的資料結構 / 演算法。
 * 不使用 Map、sort()、heapq 或第三方函式庫取代核心演算法。
 * 專案範例只有少量店家，主要目的是展示原理，而不是效能競賽。
 */
(function (root) {
  'use strict';

  // 1. Hash Table：字串 ID 對應到 bucket；碰撞用鏈結串列處理。
  class HashTable {
    constructor(capacity = 17) {
      this.capacity = capacity;
      this.buckets = Array.from({ length: capacity }, () => null);
    }
    hash(key) {
      let sum = 0;
      for (let i = 0; i < key.length; i++) {
        sum = (sum * 31 + key.charCodeAt(i)) % this.capacity;
      }
      return sum;
    }
    set(key, value) {
      const index = this.hash(String(key));
      let current = this.buckets[index];
      while (current) {
        if (current.key === key) {
          current.value = value;
          return;
        }
        current = current.next;
      }
      this.buckets[index] = { key, value, next: this.buckets[index] };
    }
    get(key) {
      let current = this.buckets[this.hash(String(key))];
      while (current) {
        if (current.key === key) return current.value;
        current = current.next;
      }
      return null;
    }
    debugBuckets() {
      return this.buckets.map((node, index) => {
        const keys = [];
        while (node) {
          keys.push(node.key);
          node = node.next;
        }
        return { index, keys };
      });
    }
  }

  // 2. Linked List：評論放在單向鏈結串列；有 tail，尾端新增是 O(1)。
  class LinkedList {
    constructor() {
      this.head = null;
      this.tail = null;
      this.length = 0;
    }
    append(value) {
      const node = { value, next: null };
      if (this.tail) this.tail.next = node;
      else this.head = node;
      this.tail = node;
      this.length++;
    }
    toArray() {
      const result = [];
      let node = this.head;
      while (node) {
        result.push(node.value);
        node = node.next;
      }
      return result;
    }
    forEach(callback) {
      let node = this.head;
      while (node) {
        callback(node.value);
        node = node.next;
      }
    }
  }

  // 3. Merge Sort：比較函式回傳負值表示 a 排在 b 前面。時間 O(n log n)。
  function mergeSort(items, compare) {
    if (items.length <= 1) return items.slice();
    const middle = Math.floor(items.length / 2);
    const left = mergeSort(items.slice(0, middle), compare);
    const right = mergeSort(items.slice(middle), compare);
    const result = [];
    let i = 0, j = 0;
    while (i < left.length && j < right.length) {
      if (compare(left[i], right[j]) <= 0) result.push(left[i++]);
      else result.push(right[j++]);
    }
    while (i < left.length) result.push(left[i++]);
    while (j < right.length) result.push(right[j++]);
    return result;
  }

  // 4. Max Heap：根節點是分數最高的餐廳；取出前三名用 pop() 三次。
  class MaxHeap {
    constructor(scoreFn) {
      this.heap = [];
      this.scoreFn = scoreFn;
    }
    higher(a, b) {
      return this.scoreFn(a) > this.scoreFn(b);
    }
    push(value) {
      const h = this.heap;
      h.push(value);
      let i = h.length - 1;
      while (i > 0) {
        const parent = Math.floor((i - 1) / 2);
        if (!this.higher(h[i], h[parent])) break;
        [h[i], h[parent]] = [h[parent], h[i]];
        i = parent;
      }
    }
    pop() {
      const h = this.heap;
      if (!h.length) return null;
      const top = h[0];
      const last = h.pop();
      if (h.length) {
        h[0] = last;
        let i = 0;
        while (true) {
          const left = 2 * i + 1;
          const right = left + 1;
          let largest = i;
          if (left < h.length && this.higher(h[left], h[largest])) largest = left;
          if (right < h.length && this.higher(h[right], h[largest])) largest = right;
          if (largest === i) break;
          [h[i], h[largest]] = [h[largest], h[i]];
          i = largest;
        }
      }
      return top;
    }
    get size() {
      return this.heap.length;
    }
  }

  const exports = { HashTable, LinkedList, mergeSort, MaxHeap };
  root.DS = exports;
  if (typeof module !== 'undefined' && module.exports) module.exports = exports;
})(typeof window !== 'undefined' ? window : globalThis);
