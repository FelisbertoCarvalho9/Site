/* Dependency-free enhancements. Core content and enquiry links work without JS. */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const base = document.body.dataset.base || './';
  const core = window.CasaRealCore;
  let language = 'pt';
  let activeProduct = null;
  let activeFilter = 'all';
  const languageNodes = $$('[data-en]');
  const originalText = new WeakMap(languageNodes.map(node => [node, node.innerHTML]));
  const translate = (pt, en) => language === 'en' ? en : pt;

  function setLanguage(next) {
    language = next === 'en' ? 'en' : 'pt';
    document.documentElement.lang = language === 'en' ? 'en' : 'pt-PT';
    languageNodes.forEach(node => { node.innerHTML = language === 'en' ? node.dataset.en : originalText.get(node); });
    [['data-en-label', 'aria-label'], ['data-en-alt', 'alt'], ['data-en-placeholder', 'placeholder']].forEach(([dataAttr, attr]) => {
      $$(`[${dataAttr}]`).forEach(node => {
        if (!node.hasAttribute(`data-original-${attr}`)) node.setAttribute(`data-original-${attr}`, node.getAttribute(attr) || '');
        node.setAttribute(attr, language === 'en' ? node.getAttribute(dataAttr) : node.getAttribute(`data-original-${attr}`));
      });
    });
    $$('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
    try { localStorage.setItem('crb-language', language); } catch { /* Optional storage. */ }
    filterProducts();
    if (activeProduct) renderProduct(activeProduct);
    const preview = $('#enquiry-preview');
    const status = $('#form-status');
    if (preview) preview.hidden = true;
    if (status) status.hidden = true;
  }
  $$('[data-lang]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.lang)));

  const menuButton = $('.menu-toggle');
  const navigation = $('#main-nav');
  function closeMenu(returnFocus = false) {
    if (!navigation.classList.contains('open')) return;
    navigation.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => {
    const opening = !navigation.classList.contains('open');
    navigation.classList.toggle('open', opening);
    menuButton.setAttribute('aria-expanded', String(opening));
  });
  $$('a', navigation).forEach(a => a.addEventListener('click', () => closeMenu()));
  document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(true); });
  window.matchMedia('(min-width: 701px)').addEventListener('change', event => { if (event.matches) closeMenu(); });

  // Match Portuguese or English names, including searches without accents.
  const productCards = $$('.catalogue-grid .product-card');
  const search = $('#collection-search');
  function filterProducts() {
    if (!productCards.length) return;
    const query = search.value;
    let count = 0;
    productCards.forEach(card => {
      const data = $('.product-open', card).dataset;
      const matches = core.matchesProduct(data, activeFilter, query);
      card.hidden = !matches;
      if (matches) count++;
    });
    $('#result-count').textContent = `${count} ${translate(count === 1 ? 'peça para descobrir' : 'peças para descobrir', count === 1 ? 'piece to discover' : 'pieces to discover')}`;
    $('#no-results').hidden = count !== 0;
    $$('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
  }
  function filterFromHash() {
    const value = location.hash.slice(1);
    activeFilter = ['natureza', 'casa', 'presentes', 'momentos'].includes(value) ? value : 'all';
    filterProducts();
  }
  if (productCards.length) {
    $('.catalogue-tools').hidden = false;
    $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      history.replaceState(null, '', `${location.pathname}${location.search}${activeFilter === 'all' ? '' : '#' + activeFilter}`);
      filterProducts();
    }));
    search.addEventListener('input', filterProducts);
    $('#reset-filters').addEventListener('click', () => {
      search.value = ''; activeFilter = 'all';
      history.replaceState(null, '', location.pathname + location.search);
      filterProducts(); search.focus();
    });
    window.addEventListener('hashchange', filterFromHash);
    filterFromHash();
  }

  // Native dialogs contain focus, support Escape and return focus to the opener.
  const productDialog = $('#product-dialog');
  function renderProduct(data) {
    $('#detail-name').textContent = translate(data.name, data.nameEn);
    $('#detail-category').textContent = translate(data.label, data.labelEn);
    $('#detail-description').textContent = translate(data.description, data.descriptionEn);
    $('#detail-image').src = `${base}images/${data.image}`;
    $('#detail-image').alt = translate(data.name + ' — bordado à mão', data.nameEn + ' — hand embroidered');
    const facts = $('#detail-facts'); facts.replaceChildren();
    const entries = [];
    if (data.size) entries.push([translate('Medida do catálogo', 'Catalogue size'), data.size]);
    if (data.category === 'natureza') entries.push([translate('Tecido', 'Fabric'), translate('100% linho português', '100% Portuguese linen')]);
    entries.push([translate('Bordado', 'Embroidery'), translate('Feito à mão em Portugal', 'Handmade in Portugal')]);
    entries.forEach(([label, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = value;
      row.append(dt, dd); facts.append(row);
    });
    const controls = $('.detail-image-controls'); controls.hidden = !data.detail;
    $$('[data-image]', controls).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.image === 'main')));
    $('#detail-inquiry').href = core.productInquiry(base, data);
  }
  $$('.product-open').forEach(anchor => anchor.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !productDialog.showModal) return;
    event.preventDefault(); activeProduct = anchor.dataset; renderProduct(activeProduct); closeMenu();
    productDialog.showModal(); document.body.classList.add('modal-open');
  }));
  $$('[data-image]').forEach(button => button.addEventListener('click', () => {
    if (!activeProduct) return;
    const detail = button.dataset.image === 'detail';
    $('#detail-image').src = `${base}images/${detail ? activeProduct.detail : activeProduct.image}`;
    $('#detail-image').alt = translate(activeProduct.name, activeProduct.nameEn) + (detail ? translate(' — pormenor', ' — detail') : '');
    $$('[data-image]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
  const videoDialog = $('#video-dialog');
  $$('[data-video]').forEach(anchor => anchor.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !videoDialog.showModal) return;
    event.preventDefault(); closeMenu();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${anchor.dataset.video}?autoplay=1&start=${Number(anchor.dataset.start) || 0}`;
    frame.title = anchor.textContent.trim();
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    frame.allowFullscreen = true;
    $('#video-player').replaceChildren(frame);
    videoDialog.showModal(); document.body.classList.add('modal-open');
  }));
  $$('dialog').forEach(dialog => {
    $('.dialog-close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog === videoDialog) $('#video-player').replaceChildren();
      if (dialog === productDialog) activeProduct = null;
      document.body.classList.remove('modal-open');
    });
  });

  // Prepare an email locally; the visitor sends it through their own email app.
  const form = $('#enquiry-form');
  if (form) {
    form.hidden = false;
    const context = core.enquiryContext(location.search);
    $('#enquiry-piece').value = context.piece;
    $('#enquiry-size').value = context.size;
    $('#enquiry-type').value = context.type;
    function prepareMessage() {
      if (!form.reportValidity()) return null;
      const values = Object.fromEntries(new FormData(form));
      return core.prepareEnquiry(values, $('#enquiry-type').selectedOptions[0].textContent, language);
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const message = prepareMessage();
      if (!message) return;
      const status = $('#form-status');
      status.replaceChildren(document.createTextNode(translate('A mensagem está preparada. Se a sua aplicação de email não abriu, ', 'Your message is ready. If your email app did not open, ')));
      const retry = document.createElement('a'); retry.href = message.mailto; retry.textContent = translate('abra o email aqui', 'open the email here');
      status.append(retry, document.createTextNode(translate(' ou contacte-nos por telefone.', ' or call us.')));
      status.hidden = false;
      window.location.href = message.mailto;
    });
    $('#copy-enquiry').addEventListener('click', async () => {
      const message = prepareMessage();
      if (!message) return;
      const preview = $('#enquiry-preview');
      const output = $('#enquiry-copy');
      preview.hidden = false;
      output.value = message.copy;
      const status = $('#form-status');
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(message.copy);
        status.textContent = translate('Pedido copiado. Cole-o num email para casarealbordados@gmail.com.', 'Enquiry copied. Paste it into an email to casarealbordados@gmail.com.');
      } catch {
        output.focus(); output.select();
        status.textContent = translate('A mensagem está selecionada abaixo. Copie-a e cole-a no seu email.', 'Your message is selected below. Copy it and paste it into your email.');
      }
      status.hidden = false;
    });
    form.addEventListener('input', () => {
      $('#enquiry-preview').hidden = true;
      $('#form-status').hidden = true;
    });
  }
  $('[data-year]').textContent = new Date().getFullYear();
  const topButton = $('.back-top');
  const updateTop = () => { topButton.hidden = window.scrollY < 700; };
  window.addEventListener('scroll', updateTop, { passive: true }); updateTop();
  topButton.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    $('.brand').focus({ preventScroll: true });
  });
  let storedLanguage = 'pt';
  try { storedLanguage = localStorage.getItem('crb-language') || 'pt'; } catch { /* Use Portuguese. */ }
  setLanguage(storedLanguage);
})();
