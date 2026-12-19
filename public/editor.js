(() => {
  if (window.__egEditorMounted) return;
  window.__egEditorMounted = true;

  let pinToken = null;
  let pinInput = '';
  let needsSetup = false;
  let canWriteWithPin = true;
  let serviceKeyInvalid = false;
  let supabaseAuthActive = false;
  let supabaseConfigured = true;
  let activeTab = 'products';
  let data = { products: [], services: [], settings: null, schemaReady: true };

  const CAT_OPTIONS = [
    { v: 'burgers', l: 'Hambúrgueres' },
    { v: 'wraps', l: 'Fahitas' },
    { v: 'snacks', l: 'Snacks e petiscos' },
    { v: 'pratos', l: 'Pratos feitos na hora' },
  ];

  const IMG_OPTIONS = [
    { v: 'smash', l: 'Hambúrguer de Carne' },
    { v: 'frangob', l: 'Hambúrguer de Frango' },
    { v: 'peixeb', l: 'Hambúrguer de Peixe' },
    { v: 'shawarma', l: 'Fahita de Frango' },
    { v: 'fajita', l: 'Fahita de Carne' },
    { v: 'hot', l: 'Cachorro Quente' },
    { v: 'fries', l: 'Batata Frita' },
    { v: 'tosta', l: 'Tosta Mista' },
    { v: 'passarinho', l: 'Frango a Passarinho' },
    { v: 'familia', l: 'Mujope Gordinho' },
    { v: 'roast', l: 'Bitoque' },
    { v: 'steak', l: 'Churrasco' },
    { v: 'calulu', l: 'Funge de Calulu' },
  ];

  const CAT_LABELS = Object.fromEntries(CAT_OPTIONS.map((o) => [o.v, o.l]));

  // Inject isolated modal styles
  const style = document.createElement('style');
  style.textContent = `
    #eg-ed-backdrop{position:fixed;inset:0;background:rgba(5,4,3,.82);backdrop-filter:blur(8px);z-index:9999;display:none;align-items:center;justify-content:center;padding:12px;font-family:'DM Sans',system-ui,sans-serif;color:#fff}
    #eg-ed-backdrop.open{display:flex}
    #eg-ed-panel{width:100%;max-width:460px;max-height:92dvh;display:flex;flex-direction:column;background:#140f0c;border:1px solid rgba(255,255,255,.14);border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.65)}
    .eg-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.1)}
    .eg-hd h3{font-family:'Bricolage Grotesque',system-ui,sans-serif;font-size:18px;font-weight:800;margin:0}
    .eg-hd h3 em{font-style:normal;color:#ff8a1f}
    .eg-hd-act{display:flex;gap:8px;align-items:center}
    .eg-body{flex:1;overflow-y:auto;padding:16px;scrollbar-width:thin}
    .eg-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 14px;border-radius:12px;border:1px solid transparent;background:linear-gradient(180deg,#ff9a33,#ff6a00);color:#fff;font-weight:700;font-size:13.5px;cursor:pointer}
    .eg-btn:disabled{opacity:.5;cursor:not-allowed}
    .eg-btn.ghost{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.14);color:#fff}
    .eg-btn.danger{background:rgba(229,72,77,.16);border-color:rgba(229,72,77,.45);color:#ff9497}
    .eg-btn.sm{height:32px;padding:0 10px;font-size:12.5px;border-radius:10px}
    .eg-pin-wrap{display:flex;flex-direction:column;align-items:center;text-align:center;padding:10px 6px 6px}
    .eg-pin-wrap h4{font-size:20px;font-weight:800;margin-bottom:4px}
    .eg-pin-wrap p{font-size:13px;color:#b8ab9f;margin-bottom:18px;max-width:300px}
    .eg-dots{display:flex;gap:14px;margin-bottom:18px}
    .eg-dot{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.32);transition:.15s}
    .eg-dot.on{background:#ff8a1f;border-color:#ff8a1f;transform:scale(1.12)}
    .eg-err{min-height:20px;font-size:13px;color:#ff8f92;font-weight:600;margin-bottom:10px}
    .eg-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%;max-width:260px}
    .eg-key{height:54px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#fff;font-size:21px;font-weight:700;cursor:pointer}
    .eg-key:active{background:rgba(255,138,31,.28);border-color:#ff8a1f}
    .eg-key.alt{font-size:14px;color:#d6c9be}
    .eg-tabs{display:flex;gap:8px;margin-bottom:14px}
    .eg-tab{flex:1;height:38px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#b8ab9f;font-weight:700;font-size:13.5px;cursor:pointer}
    .eg-tab.on{background:rgba(255,138,31,.2);border-color:#ff8a1f;color:#fff}
    .eg-note{border-radius:12px;padding:10px 12px;margin-bottom:12px;background:rgba(255,138,31,.12);border:1px solid rgba(255,138,31,.35);color:#ffe0bf;font-size:12.5px;line-height:1.4}
    .eg-list{display:flex;flex-direction:column;gap:8px}
    .eg-item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#1c1510;border:1px solid rgba(255,255,255,.1);border-radius:14px}
    .eg-item-txt{flex:1;min-width:0}
    .eg-item-txt b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .eg-item-txt small{display:block;font-size:12px;color:#b8ab9f}
    .eg-badge{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,.12);color:#b8ab9f;font-size:10px;font-weight:700;vertical-align:middle}
    .eg-badge.hot{background:rgba(255,138,31,.22);color:#ff8a1f}
    .eg-form{background:#1c1510;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:12px;margin-bottom:12px}
    .eg-f{display:flex;flex-direction:column;gap:5px;margin-bottom:10px}
    .eg-f label{font-size:12px;font-weight:700;color:#d6c9be}
    .eg-f input,.eg-f select,.eg-f textarea{width:100%;background:#0e0b09;border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:9px 10px;color:#fff;font:inherit;font-size:13.5px;outline:none}
    .eg-f textarea{min-height:66px;resize:vertical}
    .eg-f input:focus,.eg-f select:focus,.eg-f textarea:focus{border-color:#ff8a1f}
    .eg-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .eg-chks{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 12px;font-size:12.5px}
    .eg-chks label{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
    .eg-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#1f1914;border:1px solid #ff8a1f;color:#fff;padding:10px 16px;border-radius:12px;font-size:13px;font-weight:700;z-index:10000;box-shadow:0 10px 28px rgba(0,0,0,.5)}
    .eg-toast.err{border-color:#e5484d;color:#ffb4b6}
    #logo-top,#logo,#evlogo{cursor:pointer}
  `;
  document.head.appendChild(style);

  // Build modal shell
  const backdrop = document.createElement('div');
  backdrop.id = 'eg-ed-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Painel de edição');

  const panel = document.createElement('div');
  panel.id = 'eg-ed-panel';

  const header = document.createElement('div');
  header.className = 'eg-hd';

  const title = document.createElement('h3');
  title.append('Espaço ');
  const em = document.createElement('em');
  em.textContent = 'Gordinho';
  title.append(em, ' · Editar');

  const hdAct = document.createElement('div');
  hdAct.className = 'eg-hd-act';

  const lockBtn = document.createElement('button');
  lockBtn.type = 'button';
  lockBtn.className = 'eg-btn ghost sm';
  lockBtn.textContent = 'Bloquear';
  lockBtn.style.display = 'none';
  lockBtn.addEventListener('click', () => {
    pinToken = null;
    supabaseAuthActive = false;
    pinInput = '';
    lockBtn.style.display = 'none';
    renderPinScreen('');
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'eg-btn ghost sm';
  closeBtn.textContent = 'Fechar';
  closeBtn.addEventListener('click', closeModal);

  hdAct.append(lockBtn, closeBtn);
  header.append(title, hdAct);

  const body = document.createElement('div');
  body.className = 'eg-body';

  panel.append(header, body);
  backdrop.append(panel);
  document.body.appendChild(backdrop);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (!backdrop.classList.contains('open')) return;
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    if (!pinToken) {
      if (/^\d$/.test(e.key)) handleDigit(e.key);
      else if (e.key === 'Backspace') handleBackspace();
      else if (e.key === 'c' || e.key === 'C') handleClear();
    }
  });

  function showToast(msg, isError = false) {
    const old = document.querySelector('.eg-toast');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'eg-toast' + (isError ? ' err' : '');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  function formatKzs(val) {
    return String(Number(val) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + ' Kzs';
  }

  async function api(url, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (pinToken) headers.Authorization = 'Bearer ' + pinToken;
    const res = await fetch(url, { cache: 'no-store', ...opts, headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && pinToken && !url.startsWith('/api/pin/') && !url.startsWith('/api/admin/login')) {
        pinToken = null;
        supabaseAuthActive = false;
        pinInput = '';
        lockBtn.style.display = 'none';
        renderPinScreen(json.error || 'Sessão expirada.');
      }
      throw new Error(json.error || 'Erro ao comunicar com o servidor.');
    }
    return json;
  }

  async function openModal() {
    backdrop.classList.add('open');
    try {
      const st = await api('/api/pin/status');
      needsSetup = Boolean(st.needsSetup);
      canWriteWithPin = Boolean(st.canWriteWithPin);
      serviceKeyInvalid = Boolean(st.serviceKeyInvalid);
      supabaseConfigured = Boolean(st.supabaseConfigured);
    } catch {
      // Keep last known flags
    }
    if (pinToken) {
      lockBtn.style.display = '';
      await loadAndRenderEditor();
      return;
    }
    pinInput = '';
    lockBtn.style.display = 'none';
    renderPinScreen('');
  }

  function closeModal() {
    backdrop.classList.remove('open');
  }

  let dotEls = [];
  let pinErrEl = null;

  function renderPinScreen(errMsg) {
    body.textContent = '';
    const wrap = document.createElement('div');
    wrap.className = 'eg-pin-wrap';

    const h4 = document.createElement('h4');
    h4.textContent = needsSetup ? 'Criar PIN de 4 dígitos' : 'Introduz o PIN';

    const p = document.createElement('p');
    p.textContent = needsSetup
      ? 'Primeiro acesso: escolhe um PIN de 4 dígitos para proteger o painel.'
      : 'Digita o teu PIN de 4 dígitos para editar o site em tempo real.';

    const dots = document.createElement('div');
    dots.className = 'eg-dots';
    dotEls = [];
    for (let i = 0; i < 4; i++) {
      const d = document.createElement('div');
      d.className = 'eg-dot' + (i < pinInput.length ? ' on' : '');
      dots.appendChild(d);
      dotEls.push(d);
    }

    pinErrEl = document.createElement('div');
    pinErrEl.className = 'eg-err';
    pinErrEl.textContent = errMsg || '';

    const pad = document.createElement('div');
    pad.className = 'eg-pad';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Limpar', '0', '⌫'];
    for (const k of keys) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'eg-key' + (k.length > 1 || k === '⌫' ? ' alt' : '');
      btn.textContent = k;
      btn.addEventListener('click', () => {
        if (k === 'Limpar') handleClear();
        else if (k === '⌫') handleBackspace();
        else handleDigit(k);
      });
      pad.appendChild(btn);
    }

    wrap.append(h4, p, dots, pinErrEl, pad);
    body.appendChild(wrap);
  }

  function updateDots() {
    dotEls.forEach((d, idx) => d.classList.toggle('on', idx < pinInput.length));
  }

  function handleClear() {
    pinInput = '';
    updateDots();
    if (pinErrEl) pinErrEl.textContent = '';
  }

  function handleBackspace() {
    pinInput = pinInput.slice(0, -1);
    updateDots();
  }

  async function handleDigit(digit) {
    if (pinInput.length >= 4) return;
    pinInput += digit;
    updateDots();
    if (pinInput.length === 4) {
      const submitted = pinInput;
      try {
        const endpoint = needsSetup ? '/api/pin/setup' : '/api/pin/verify';
        const res = await api(endpoint, {
          method: 'POST',
          body: JSON.stringify({ pin: submitted }),
        });
        pinToken = res.token;
        needsSetup = false;
        if (typeof res.supabaseConfigured === 'boolean') supabaseConfigured = res.supabaseConfigured;
        canWriteWithPin = Boolean(res.canWriteWithPin);
        pinInput = '';
        lockBtn.style.display = '';
        await loadAndRenderEditor();
      } catch (err) {
        pinInput = '';
        updateDots();
        if (pinErrEl) pinErrEl.textContent = err.message;
      }
    }
  }

  async function loadAndRenderEditor() {
    try {
      const res = await api('/api/admin/content');
      if (typeof res.supabaseConfigured === 'boolean') supabaseConfigured = res.supabaseConfigured;
      if (typeof res.canWriteWithPin === 'boolean') canWriteWithPin = res.canWriteWithPin;
      data = {
        products: Array.isArray(res.products) ? res.products : [],
        services: Array.isArray(res.services) ? res.services : [],
        settings: res.settings || null,
        schemaReady: res.schemaReady !== false,
        message: res.message || '',
      };
    } catch (err) {
      showToast(err.message, true);
    }
    renderEditor();
  }

  function makeField(labelText, inputEl) {
    const f = document.createElement('div');
    f.className = 'eg-f';
    const lbl = document.createElement('label');
    lbl.textContent = labelText;
    f.append(lbl, inputEl);
    return f;
  }

  function makeInput(type, value, attrs = {}) {
    const el = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') el.type = type;
    el.value = value ?? '';
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  function makeSelect(options, selectedValue) {
    const sel = document.createElement('select');
    for (const o of options) {
      const opt = document.createElement('option');
      opt.value = String(o.v);
      opt.textContent = o.l;
      if (String(o.v) === String(selectedValue)) opt.selected = true;
      sel.appendChild(opt);
    }
    return sel;
  }

  function notifyLive() {
    if (typeof window.__egSyncNow === 'function') {
      window.__egSyncNow();
    }
  }

  let editingProduct = null;
  let editingService = null;

  function renderEditor() {
    body.textContent = '';

    if (!supabaseConfigured && !data.products.length) {
      const note = document.createElement('div');
      note.className = 'eg-note';
      note.textContent = 'As variáveis SUPABASE_URL e SUPABASE_ANON_KEY ainda não estão definidas nas Secrets do AI Studio.';
      body.appendChild(note);
    } else if (!data.schemaReady) {
      const note = document.createElement('div');
      note.className = 'eg-note';
      note.textContent = data.message || 'Executa o supabase/schema.sql (incluindo os comandos GRANT) no SQL Editor do Supabase.';
      body.appendChild(note);
    } else if (!supabaseAuthActive && (serviceKeyInvalid || !canWriteWithPin)) {
      const note = document.createElement('div');
      note.className = 'eg-note';
      note.textContent = serviceKeyInvalid
        ? 'A Secret SUPABASE_SERVICE_ROLE_KEY está com a chave pública (anon/publishable). Para editar só com o PIN, troca pela chave privada (secret/service_role) do Supabase. Ou entra abaixo com a tua conta Supabase para editar já:'
        : 'Para editar só com o PIN, define SUPABASE_SERVICE_ROLE_KEY (chave privada secret/service_role) nas Secrets. Ou entra abaixo com a tua conta Supabase para editar já:';
      body.appendChild(note);

      const authForm = document.createElement('form');
      authForm.className = 'eg-form';
      const emIn = makeInput('email', '', { required: '', autocomplete: 'email', placeholder: 'admin@espacogordinho.ao' });
      const pwIn = makeInput('password', '', { required: '', autocomplete: 'current-password', placeholder: 'Palavra-passe do Supabase' });
      const subBtn = document.createElement('button');
      subBtn.type = 'submit';
      subBtn.className = 'eg-btn';
      subBtn.style.width = '100%';
      subBtn.textContent = 'Ativar edição agora';
      authForm.append(makeField('E-mail (Supabase Auth)', emIn), makeField('Palavra-passe', pwIn), subBtn);
      authForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        subBtn.disabled = true;
        try {
          const loginRes = await api('/api/admin/login', {
            method: 'POST',
            body: JSON.stringify({ email: emIn.value.trim(), password: pwIn.value }),
          });
          pinToken = loginRes.access_token;
          supabaseAuthActive = true;
          pwIn.value = '';
          showToast('Edição em tempo real ativada!');
          await loadAndRenderEditor();
        } catch (err) {
          subBtn.disabled = false;
          showToast(err.message, true);
        }
      });
      body.appendChild(authForm);
    }

    const tabs = document.createElement('div');
    tabs.className = 'eg-tabs';
    for (const [key, label] of [['products', 'Pratos'], ['services', 'Serviços'], ['settings', 'Contactos']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'eg-tab' + (activeTab === key ? ' on' : '');
      b.textContent = label;
      b.addEventListener('click', () => {
        activeTab = key;
        editingProduct = null;
        editingService = null;
        renderEditor();
      });
      tabs.appendChild(b);
    }
    body.appendChild(tabs);

    if (activeTab === 'products') renderProductsTab();
    else if (activeTab === 'services') renderServicesTab();
    else renderSettingsTab();
  }

  function renderProductsTab() {
    if (editingProduct) {
      const p = editingProduct;
      const form = document.createElement('form');
      form.className = 'eg-form';

      const nameIn = makeInput('text', p.name || '', { required: '', maxlength: '120', placeholder: 'Nome do prato' });
      const priceIn = makeInput('number', p.price ?? 0, { required: '', min: '0', step: '1' });
      const catSel = makeSelect(CAT_OPTIONS, p.category || 'burgers');
      const prepIn = makeInput('text', p.prep_time || 'Entrega rápida', { maxlength: '80' });
      const imgSel = makeSelect(IMG_OPTIONS, p.image_key || 'smash');
      const urlIn = makeInput('url', p.image_url || '', { maxlength: '1000', placeholder: 'https://... (opcional)' });
      const descIn = makeInput('textarea', p.description || '', { maxlength: '1000', placeholder: 'Ingredientes e detalhes...' });
      const orderIn = makeInput('number', p.sort_order ?? 0, { min: '0', step: '1' });

      const row1 = document.createElement('div');
      row1.className = 'eg-row2';
      row1.append(makeField('Preço (Kzs)', priceIn), makeField('Categoria', catSel));

      const row2 = document.createElement('div');
      row2.className = 'eg-row2';
      row2.append(makeField('Entrega', prepIn), makeField('Ordem', orderIn));

      const chks = document.createElement('div');
      chks.className = 'eg-chks';

      const bestChk = makeInput('checkbox', '');
      bestChk.checked = Boolean(p.is_best_seller);
      const bestL = document.createElement('label');
      bestL.append(bestChk, 'Mais pedido');

      const compChk = makeInput('checkbox', '');
      compChk.checked = p.id ? Boolean(p.has_components_label) : true;
      const compL = document.createElement('label');
      compL.append(compChk, 'Mostrar “Componentes:”');

      const actChk = makeInput('checkbox', '');
      actChk.checked = p.id ? Boolean(p.is_active) : true;
      const actL = document.createElement('label');
      actL.append(actChk, 'Visível');

      chks.append(bestL, compL, actL);

      const btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'eg-btn';
      saveBtn.textContent = p.id ? 'Guardar alterações' : 'Adicionar prato';
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'eg-btn ghost';
      cancelBtn.textContent = 'Voltar';
      cancelBtn.addEventListener('click', () => {
        editingProduct = null;
        renderEditor();
      });
      btns.append(saveBtn, cancelBtn);

      form.append(
        makeField('Nome do prato', nameIn),
        row1,
        row2,
        makeField('Foto do catálogo', imgSel),
        makeField('Link de foto externa (opcional)', urlIn),
        makeField('Descrição', descIn),
        chks,
        btns,
      );

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        saveBtn.disabled = true;
        const payload = {
          name: nameIn.value.trim(),
          price: Number(priceIn.value),
          category: catSel.value,
          prep_time: prepIn.value.trim() || 'Entrega rápida',
          image_key: imgSel.value,
          image_url: urlIn.value.trim() || null,
          description: descIn.value.trim(),
          sort_order: Number(orderIn.value || 0),
          is_best_seller: bestChk.checked,
          has_components_label: compChk.checked,
          is_active: actChk.checked,
        };
        try {
          if (p.id) {
            await api(`/api/admin/products/${p.id}`, { method: 'PUT', body: JSON.stringify(payload) });
            showToast('Prato atualizado em tempo real.');
          } else {
            await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
            showToast('Prato adicionado em tempo real.');
          }
          editingProduct = null;
          notifyLive();
          await loadAndRenderEditor();
        } catch (err) {
          saveBtn.disabled = false;
          showToast(err.message, true);
        }
      });

      body.appendChild(form);
      return;
    }

    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px';
    const countLbl = document.createElement('small');
    countLbl.style.color = '#b8ab9f';
    countLbl.textContent = `${data.products.length} prato(s)`;
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'eg-btn sm';
    addBtn.textContent = '+ Novo prato';
    addBtn.addEventListener('click', () => {
      editingProduct = { category: 'burgers', prep_time: 'Entrega rápida', image_key: 'smash', is_active: true, has_components_label: true, sort_order: data.products.length + 1 };
      renderEditor();
    });
    topBar.append(countLbl, addBtn);
    body.appendChild(topBar);

    const list = document.createElement('div');
    list.className = 'eg-list';
    if (!data.products.length) {
      const empty = document.createElement('p');
      empty.style.cssText = 'color:#b8ab9f;font-size:13px;text-align:center;padding:18px 0';
      empty.textContent = 'Nenhum prato carregado do Supabase.';
      list.appendChild(empty);
    }

    for (const p of data.products) {
      const row = document.createElement('div');
      row.className = 'eg-item';
      const txt = document.createElement('div');
      txt.className = 'eg-item-txt';
      const b = document.createElement('b');
      b.textContent = p.name;
      if (p.is_best_seller) {
        const bg = document.createElement('span');
        bg.className = 'eg-badge hot';
        bg.textContent = 'Top';
        b.appendChild(bg);
      }
      if (!p.is_active) {
        const bg = document.createElement('span');
        bg.className = 'eg-badge';
        bg.textContent = 'Oculto';
        b.appendChild(bg);
      }
      const sm = document.createElement('small');
      sm.textContent = `${CAT_LABELS[p.category] || p.category} · ${formatKzs(p.price)}`;
      txt.append(b, sm);

      const act = document.createElement('div');
      act.style.cssText = 'display:flex;gap:6px';
      const ed = document.createElement('button');
      ed.type = 'button';
      ed.className = 'eg-btn ghost sm';
      ed.textContent = 'Editar';
      ed.addEventListener('click', () => {
        editingProduct = { ...p };
        renderEditor();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'eg-btn danger sm';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Eliminar prato');
      del.addEventListener('click', async () => {
        if (del.dataset.ok !== '1') {
          del.dataset.ok = '1';
          del.textContent = 'Confirmar?';
          setTimeout(() => { del.dataset.ok = ''; del.textContent = '×'; }, 3500);
          return;
        }
        del.disabled = true;
        try {
          await api(`/api/admin/products/${p.id}`, { method: 'DELETE' });
          showToast('Prato eliminado.');
          notifyLive();
          await loadAndRenderEditor();
        } catch (err) {
          del.disabled = false;
          showToast(err.message, true);
        }
      });

      act.append(ed, del);
      row.append(txt, act);
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  function renderServicesTab() {
    if (editingService) {
      const s = editingService;
      const form = document.createElement('form');
      form.className = 'eg-form';

      const titleIn = makeInput('text', s.title || '', { required: '', maxlength: '160', placeholder: 'Nome do serviço' });
      const orderIn = makeInput('number', s.sort_order ?? 0, { min: '0', step: '1' });
      const actChk = makeInput('checkbox', '');
      actChk.checked = s.id ? Boolean(s.is_active) : true;
      const actL = document.createElement('label');
      actL.append(actChk, 'Visível na loja');
      const chks = document.createElement('div');
      chks.className = 'eg-chks';
      chks.appendChild(actL);

      const btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:8px';
      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'eg-btn';
      saveBtn.textContent = s.id ? 'Guardar serviço' : 'Adicionar serviço';
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'eg-btn ghost';
      cancelBtn.textContent = 'Voltar';
      cancelBtn.addEventListener('click', () => { editingService = null; renderEditor(); });
      btns.append(saveBtn, cancelBtn);

      form.append(makeField('Nome do serviço', titleIn), makeField('Ordem', orderIn), chks, btns);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        saveBtn.disabled = true;
        const payload = { title: titleIn.value.trim(), sort_order: Number(orderIn.value || 0), is_active: actChk.checked };
        try {
          if (s.id) {
            await api(`/api/admin/services/${s.id}`, { method: 'PUT', body: JSON.stringify(payload) });
            showToast('Serviço atualizado em tempo real.');
          } else {
            await api('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
            showToast('Serviço adicionado em tempo real.');
          }
          editingService = null;
          notifyLive();
          await loadAndRenderEditor();
        } catch (err) {
          saveBtn.disabled = false;
          showToast(err.message, true);
        }
      });
      body.appendChild(form);
      return;
    }

    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px';
    const countLbl = document.createElement('small');
    countLbl.style.color = '#b8ab9f';
    countLbl.textContent = `${data.services.length} serviço(s)`;
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'eg-btn sm';
    addBtn.textContent = '+ Novo serviço';
    addBtn.addEventListener('click', () => {
      editingService = { is_active: true, sort_order: data.services.length + 1 };
      renderEditor();
    });
    topBar.append(countLbl, addBtn);
    body.appendChild(topBar);

    const list = document.createElement('div');
    list.className = 'eg-list';
    for (const s of data.services) {
      const row = document.createElement('div');
      row.className = 'eg-item';
      const txt = document.createElement('div');
      txt.className = 'eg-item-txt';
      const b = document.createElement('b');
      b.textContent = s.title;
      if (!s.is_active) {
        const bg = document.createElement('span');
        bg.className = 'eg-badge';
        bg.textContent = 'Oculto';
        b.appendChild(bg);
      }
      txt.appendChild(b);

      const act = document.createElement('div');
      act.style.cssText = 'display:flex;gap:6px';
      const ed = document.createElement('button');
      ed.type = 'button';
      ed.className = 'eg-btn ghost sm';
      ed.textContent = 'Editar';
      ed.addEventListener('click', () => { editingService = { ...s }; renderEditor(); });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'eg-btn danger sm';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Eliminar serviço');
      del.addEventListener('click', async () => {
        if (del.dataset.ok !== '1') {
          del.dataset.ok = '1';
          del.textContent = 'Confirmar?';
          setTimeout(() => { del.dataset.ok = ''; del.textContent = '×'; }, 3500);
          return;
        }
        del.disabled = true;
        try {
          await api(`/api/admin/services/${s.id}`, { method: 'DELETE' });
          showToast('Serviço eliminado.');
          notifyLive();
          await loadAndRenderEditor();
        } catch (err) {
          del.disabled = false;
          showToast(err.message, true);
        }
      });

      act.append(ed, del);
      row.append(txt, act);
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  function renderSettingsTab() {
    const st = data.settings || {};
    const form = document.createElement('form');
    form.className = 'eg-form';

    const addrIn = makeInput('textarea', st.address || '', { maxlength: '600' });
    const phoneIn = makeInput('text', st.phone || '', { maxlength: '40', placeholder: '+244 947 989 980' });
    const waIn = makeInput('text', st.whatsapp || '', { maxlength: '20', placeholder: '244947989980' });
    const emailIn = makeInput('email', st.email || '', { maxlength: '120' });
    const mapsIn = makeInput('url', st.maps_url || '', { maxlength: '500', placeholder: 'https://maps.app.goo.gl/...' });

    const chefOpts = [{ v: '', l: '— Nenhum —' }, ...data.products.map((p) => ({ v: p.id, l: p.name }))];
    const chefSel = makeSelect(chefOpts, st.chef_product_id || '');

    const row = document.createElement('div');
    row.className = 'eg-row2';
    row.append(makeField('Telefone', phoneIn), makeField('WhatsApp (dígitos)', waIn));

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'eg-btn';
    saveBtn.style.width = '100%';
    saveBtn.textContent = 'Guardar contactos em tempo real';

    form.append(
      makeField('Endereço', addrIn),
      row,
      makeField('E-mail', emailIn),
      makeField('Link Google Maps', mapsIn),
      makeField('Especial da casa (destaque)', chefSel),
      saveBtn,
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      saveBtn.disabled = true;
      const payload = {
        address: addrIn.value.trim(),
        phone: phoneIn.value.trim(),
        whatsapp: waIn.value.trim(),
        email: emailIn.value.trim(),
        maps_url: mapsIn.value.trim(),
        chef_product_id: chefSel.value ? Number(chefSel.value) : null,
      };
      try {
        await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Contactos atualizados em tempo real.');
        notifyLive();
        await loadAndRenderEditor();
      } catch (err) {
        saveBtn.disabled = false;
        showToast(err.message, true);
      }
    });

    body.appendChild(form);
  }

  // Bind click & keyboard activation to the brand logos
  function bindLogos() {
    ['logo-top', 'logo', 'evlogo'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.egBound) return;
      el.dataset.egBound = '1';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', 'Abrir painel de edição');
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openModal();
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal();
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindLogos);
  } else {
    bindLogos();
  }
})();
