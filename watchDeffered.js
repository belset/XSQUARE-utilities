/* Нотификации при изменении элементов для XSQUARE 6.0

// подписываемся на изменения двух элементов: P2000_MADO_ID_1234, P2000_FS_ID_5678
watch(['P2000_MADO_ID_1234', 'P2000_FS_ID_5678'], (id, val) => {
  console.log(`Элемент: ${id}, значение: ${val}`);
});

// подписываемся на изменения только P2000_MADO_ID_1234
const unwatchSecond = watch('P2000_MADO_ID_1234', (id, val) => {
  console.log(`Другой watch только для P2000_MADO_ID_1234`);
});

unwatchSecond(); // отписываем второй watch от слежения

*/
const watch = (() => {
  const registry = {}; // id -> { val, cbs: Set }
  const typed = (el) => el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|number|search|email|tel|url)$/i.test(el.type));
  const deffered = (mutation) => mutation.target.contains(document.activeElement) && typed(document.activeElement);
  const processable = (mutation) => mutation.type === 'attributes' && mutation.attributeName === 'data-value' && mutation.target.id && registry[mutation.target.id];
  const update = (el) => {
    const val = el.getAttribute('data-value');
    if (registry[el.id] && val !== registry[el.id].val) {
      registry[el.id].val = val;
      [...registry[el.id].cbs].forEach(cb => cb(el.id.replace(/^ITEM_/, ''), val));
    }
  }
  new MutationObserver(mutations => mutations.filter(m => processable(m) && !deffered(m)).forEach(m => update(m.target))).observe(document.body, { 
    attributes: true, subtree: true, attributeFilter: ['data-value'], childList: true 
  });
  
  document.addEventListener('focusout', (e) => {
    if (typed(e.target)) {
      const root = e.target.closest('[id^="ITEM_"][data-value], [id][data-value]');
      if (root) update(root);
    }
  });
  
  return (ids, cb) => {
    const handler = (id, val) => cb(id, val);
    [].concat(ids).forEach(id => [id, 'ITEM_'+id].forEach(id => {
      if (!registry[id]) {
        const val = document.getElementById(id)?.getAttribute('data-value');
        if (val || val === '') registry[id] = { val: val, cbs: new Set([handler]) };
      } else registry[id].cbs.add(handler); 
    }));
    return () => [].concat(ids).forEach(id => [id, 'ITEM_'+id].forEach(id => {
      if (registry[id]) {
        registry[id].cbs.delete(handler);
        if (registry[id].cbs.size === 0) delete registry[id];
      }
    }));
  };
})();
