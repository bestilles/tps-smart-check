(() => {
  const nav = document.querySelector('.bottom-nav');
  const tabs = Array.from(nav.querySelectorAll('button[data-tab]'));
  let drag = null, blockClick = false;
  function position(index) {
    nav.style.setProperty('--slide', index * 100 + '%');
    nav.classList.toggle('no-selection',index < 0);
  }
  function sync() {
    const active = tabs.findIndex(b => b.classList.contains('active'));
    tabs.forEach((b,i) => b.setAttribute('aria-current', i === active ? 'page' : 'false'));
    if (!drag) position(active);
  }
  new MutationObserver(sync).observe(nav,{attributes:true,subtree:true,attributeFilter:['class']});
  sync();
  nav.addEventListener('pointerdown', e => {
    const button = e.target.closest('button');
    if (!button || !e.isPrimary || e.button !== 0 || drag) return;
    blockClick = false;
    const first = tabs[0].getBoundingClientRect();
    drag = {id:e.pointerId, start:e.clientX, left:first.left, width:first.width, moved:false};
    button.setPointerCapture(e.pointerId);
  });
  nav.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.abs(e.clientX-drag.start)<6) return;
    drag.moved = true;
    const x = Math.min(tabs.length-1,Math.max(0,(e.clientX-drag.left)/drag.width-.5));
    drag.index = Math.round(x);
    nav.classList.add('tracking');
    position(x);
    tabs.forEach((b,i) => b.classList.toggle('preview-tab',i === drag.index));
  });
  function finish(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const last = drag;
    drag = null;
    if (!last.moved) return;
    blockClick = true;
    nav.classList.remove('tracking');
    tabs.forEach(b => b.classList.remove('preview-tab'));
    const box = nav.getBoundingClientRect();
    if (e.type === 'pointerup' && e.clientY >= box.top-24 && e.clientY <= box.bottom+24 &&
        !tabs[last.index].classList.contains('active')) tabs[last.index].click();
    sync();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) nav.addEventListener(type,finish);
  nav.addEventListener('click',e => {
    if (blockClick && e.detail > 0) { e.preventDefault(); e.stopImmediatePropagation(); blockClick = false; }
  },true);
})();
