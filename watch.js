/* Нотификации при изменении элементов для XSQUARE 6.0

// подписываемся на изменения двух input-ов - P2000_MADO_ID_1234 и P2000_MADO_ID_5678
watch(['P2000_MADO_ID_1234', 'P2000_MADO_ID_5678'], (id, newVal, oldVal) => {
  console.log(`Элемент: ${id}`);
  console.log(`Изменене значения: '${oldVal}' -> '${newVal}'`);
});

// подписываемся на изменения только P2000_MADO_ID_1234
const unwatch = watch('P2000_MADO_ID_1234', (id, val) => {
  console.log(`Сработка второго watch-а для P2000_MADO_ID_1234`);
});

// отписываем второй watch от слежения
unwatch(); 

*/
const watch = (() => {
  const watchers = new Map();
  
  const notify = (el) => {
    const pack = watchers.get(el);
    if (pack && pack.value !== el.value) {
      const prev = pack.value;
      pack.value = el.value;
      // копирование pack.callbacks, чтобы unwatch внутри callback не ломал цикл
      [...pack.callbacks].forEach(cb => cb.call(el, el.id, pack.value, prev));
    }
  };

  [HTMLInputElement.prototype, HTMLTextAreaElement.prototype].forEach(proto => {
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    desc && Object.defineProperty(proto, 'value', {
      configurable: true,
      get: function() { return desc.get.apply(this); }, // previous handler
      set: function(val) {
        const ret = desc.set.apply(this, arguments); 
        if (watchers.has(this)) notify(this); /// нашли, уведомляем
        return ret;
      }
    });
  });

  return function(ids, callback) {
    const elems = (Array.isArray(ids) ? ids : [ids]).map(id => document.getElementById(id)).filter(el => el);
    elems.forEach(el => {
      if (!watchers.has(el)) {
        const handler = () => notify(el);
        watchers.set(el, { callbacks: [], handler: handler, value: el.value });
        el.addEventListener('change', handler);
      }
      watchers.get(el).callbacks.push(callback);
    });

    return function unwatch() {
      elems.forEach(el => {
        const pack = watchers.get(el);
        if (!pack) return;
        const index = pack.callbacks.indexOf(callback);
        if (index >= 0) pack.callbacks.splice(index, 1); // удаляем наш callback
        if (pack.callbacks.length === 0) {               // callback-ов нет, освобождаем ресуры
          el.removeEventListener('change', pack.handler);
          watchers.delete(el);
        }
      });
    };
  };
})();

