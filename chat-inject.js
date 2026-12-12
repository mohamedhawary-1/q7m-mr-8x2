(function () {
  var WEB_APP = 'https://script.google.com/macros/s/AKfycbwNDtzAQ5_64GuTC9dgWdLkJWXRHpoQB6wANkyGtgC90C0SGZ1auV0ME3eIckc7-5gt1A/exec';
  var PAIR_URL = 'https://script.google.com/macros/s/AKfycbwtRz1eMDBHYM892O0_fCBmEjIicftKxPZzqQCoXOK5IsSHZc7aEUZL3kgtM_O-iUjiMw/exec';
  var sheet = null, listEl = null, inputEl = null, nameEl = null, noteEl = null, noteLink = null, keyRow = null, keyInput = null;
  var agent = '', role = '', replies = [], sent = [], poll = null, lastPanelName = '';

  function key() {
    try { return localStorage.getItem('tmlk') || ''; } catch (e) { return ''; }
  }
  function saveKey(v) {
    try { localStorage.setItem('tmlk', v); } catch (e) {}
  }
  function requestText(n, r, t) { return 'طلب لـ ' + n + ' (' + r + '): ' + t; }

  function parseJson(txt) {
    try { return JSON.parse(txt); } catch (e) { return null; }
  }

  function fetchReplies(withKey) {
    var k = withKey || key();
    var url = WEB_APP + '?x=' + Date.now() + (k ? '&t=' + encodeURIComponent(k) : '');
    return fetch(url, { cache: 'no-store' })
      .then(function (res) { return res.text(); })
      .then(function (txt) {
        var json = parseJson(txt);
        if (!json) return Promise.reject({ code: 'signin' });
        if (json.ok !== true) return Promise.reject({ code: json.error || 'failed' });
        return json.replies || [];
      });
  }

  function style() {
    if (document.getElementById('tml-chat-css')) return;
    var s = document.createElement('style');
    s.id = 'tml-chat-css';
    s.textContent = [
      '.tml-chat-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#0d1420;border-top:1px solid rgba(224,176,98,.45);border-radius:18px 18px 0 0;box-shadow:0 -18px 40px rgba(0,0,0,.6);padding:12px 14px 16px;font-family:inherit;color:#e7edf5;max-height:56vh;display:flex;flex-direction:column}',
      '.tml-chat-sheet[hidden]{display:none}',
      '.tml-chat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
      '.tml-chat-who{font-size:14px;color:#f3e3c8}',
      '.tml-chat-x{background:none;border:none;color:#8b98a8;font-size:22px;line-height:1;padding:0 4px;cursor:pointer}',
      '.tml-chat-log{overflow:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:8px}',
      '.tml-chat-empty{font-size:12.5px;color:#8b98a8;margin:0}',
      '.tml-msg{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:9px 11px}',
      '.tml-msg.pending{opacity:.75}',
      '.tml-msg p{margin:0}',
      '.tml-msg .body{font-size:13px;line-height:1.6}',
      '.tml-msg .reply{font-size:13px;line-height:1.6;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(224,176,98,.4);color:#f3e3c8}',
      '.tml-msg .state{font-size:11.5px;color:#8b98a8;margin-top:6px}',
      '.tml-chat-note{font-size:12px;color:#ff9b9b;margin:0 0 6px}',
      '.tml-chat-row{display:flex;gap:8px}',
      '.tml-chat-in{flex:1;font:inherit;font-size:13px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e7edf5}',
      '.tml-chat-send{font:inherit;font-size:13px;padding:10px 16px;border-radius:12px;border:none;background:#e0b062;color:#1a1408;font-weight:600;cursor:pointer}',
      '.tml-chat-hint{font-size:11.5px;color:#7d8a99;margin:8px 0 0;line-height:1.6}',
      '.tml-key-row{display:flex;gap:8px;margin-bottom:8px}',
      '.tml-key-row[hidden]{display:none}',
      '.tml-key-in{flex:1;font:inherit;font-size:12.5px;padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e7edf5}',
      '.tml-key-btn{font:inherit;font-size:12.5px;padding:9px 14px;border-radius:10px;border:1px solid rgba(224,176,98,.6);background:rgba(224,176,98,.14);color:#f3e3c8;cursor:pointer}',
      '.tml-key-google{font:inherit;font-size:12.5px;padding:9px 14px;border-radius:10px;border:none;background:#e0b062;color:#1a1408;font-weight:600;cursor:pointer}',
      '.tml-note-link{font:inherit;font-size:12px;padding:8px 12px;margin:0 0 8px;border-radius:10px;border:1px solid rgba(224,176,98,.6);background:rgba(224,176,98,.14);color:#f3e3c8;cursor:pointer}',
      '.tml-note-link[hidden]{display:none}'
    ].join('');
    document.head.appendChild(s);
  }

  function build() {
    style();
    sheet = document.createElement('div');
    sheet.className = 'tml-chat-sheet';
    sheet.setAttribute('dir', 'rtl');
    sheet.setAttribute('lang', 'ar');
    sheet.hidden = true;
    sheet.innerHTML = '<div class="tml-chat-head"><span class="tml-chat-who"></span><button type="button" class="tml-chat-x" aria-label="اقفل">×</button></div>' +
      '<div class="tml-key-row" hidden><button type="button" class="tml-key-google">اربط الجهاز</button><input class="tml-key-in" type="password" placeholder="اكتب كود الربط" aria-label="كود الربط" /><button type="button" class="tml-key-btn">دخول</button></div>' +
      '<div class="tml-chat-log"></div>' +
      '<p class="tml-chat-note" hidden></p>' +
      '<button type="button" class="tml-note-link" hidden>افتح صفحة الربط</button>' +
      '<div class="tml-chat-row"><input class="tml-chat-in" type="text" /><button type="button" class="tml-chat-send">إرسال</button></div>' +
      '<p class="tml-chat-hint">الرسالة بتتسجل في شيت TML Chat، والردود بتظهر هنا لوحدها كل ٥ ثواني.</p>';
    document.body.appendChild(sheet);
    listEl = sheet.querySelector('.tml-chat-log');
    inputEl = sheet.querySelector('.tml-chat-in');
    nameEl = sheet.querySelector('.tml-chat-who');
    noteEl = sheet.querySelector('.tml-chat-note');
    noteLink = sheet.querySelector('.tml-note-link');
    keyRow = sheet.querySelector('.tml-key-row');
    keyInput = null;
    sheet.querySelector('.tml-chat-x').addEventListener('click', close);
    sheet.querySelector('.tml-chat-send').addEventListener('click', send);
    sheet.querySelector('.tml-key-google').addEventListener('click', pair);
    sheet.querySelector('.tml-key-btn').addEventListener('click', submitKey);
    noteLink.addEventListener('click', pair);
    keyInput = sheet.querySelector('.tml-key-in');
    keyInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitKey(); });
    inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
  }

  function note(text, showLink) {
    noteEl.textContent = text || '';
    noteEl.hidden = !text;
    if (noteLink) noteLink.hidden = !showLink;
  }

  function keyNeeded(on) {
    if (!keyRow) return;
    keyRow.hidden = !on;
    if (on) { try { var g = sheet.querySelector('.tml-key-google'); if (g) g.focus(); } catch (e) {} }
  }

  function submitKey() {
    var code = (keyInput && keyInput.value || '').trim().toUpperCase();
    if (!code) return;
    fetch(WEB_APP + '?mode=claim&code=' + encodeURIComponent(code) + '&x=' + Date.now(), { cache: 'no-store' })
      .then(function (res) { return res.text(); })
      .then(function (txt) {
        var json = parseJson(txt) || {};
        if (!json.ok || !json.token) { note('الكود انتهى، دوس اربط الجهاز تاني'); return; }
        saveKey(json.token);
        if (keyInput) keyInput.value = '';
        keyNeeded(false);
        note('');
        load();
        if (poll) clearInterval(poll);
        poll = setInterval(load, 5000);
      })
      .catch(function () { note('الكود انتهى، دوس اربط الجهاز تاني'); });
  }

  function pair() {
    var url = PAIR_URL + '?mode=pair&origin=' + encodeURIComponent(location.origin);
    try { window.open(url, '_blank'); } catch (e) { location.href = url; }
    note('هتلاقي كود ٨ حروف في التاب الجديد. اكتبه فوق.');
  }

  function onPaired(token) {
    if (!token) return;
    saveKey(token);
    keyNeeded(false);
    note('');
    load();
    if (poll) clearInterval(poll);
    poll = setInterval(load, 5000);
  }





  var STATUS = {
    sending: 'بيتبعت للشيت…',
    sent: 'وصلت للشيت',
    empty: 'الرسالة فاضية، مبعتتهاش',
    unpaired: 'الجهاز مش مربوط — اربط الجهاز الأول',
    failed: 'مش قادر أبعت دلوقتي',
    unknown: 'مش قادر أتأكد إنها وصلت',
    signin: 'محتاج تسجيل دخول جوجل'
  };

  function render() {
    listEl.innerHTML = '';
    if (!sent.length && !replies.length) {
      var empty = document.createElement('p');
      empty.className = 'tml-chat-empty';
      empty.textContent = 'مفيش رسائل بينك وبين ' + agent + ' لسه.';
      listEl.appendChild(empty);
    }
    sent.forEach(function (item) {
      var box = document.createElement('div');
      box.className = 'tml-msg' + (item.status === 'sending' ? ' pending' : '');
      var body = document.createElement('p'); body.className = 'body'; body.textContent = item.text;
      var state = document.createElement('p'); state.className = 'state'; state.textContent = STATUS[item.status] || '';
      box.appendChild(body); box.appendChild(state);
      listEl.appendChild(box);
    });
    if (replies.length) {
      var head = document.createElement('p');
      head.className = 'tml-msg-state';
      head.textContent = 'الردود من المكتب';
      listEl.appendChild(head);
      replies.slice(-5).forEach(function (text) {
        var box = document.createElement('div');
        box.className = 'tml-msg';
        var body = document.createElement('p'); body.className = 'reply'; body.textContent = text;
        box.appendChild(body);
        listEl.appendChild(box);
      });
    }
    listEl.scrollTop = listEl.scrollHeight;
  }

  function load() {
    return fetchReplies().then(function (list) {
      replies = list;
      note('');
      keyNeeded(false);
      render();
    }).catch(function (err) {
      var code = (err && err.code) || '';
      if (code === 'signin') {
        keyNeeded(true);
        note('سجّل دخول جوجل الأول عشان تشوف الردود.');
      } else if (code === 'unauthorized' || code === 'nokey') {
        if (code === 'unauthorized') saveKey('');
        unpaired();
      } else {
        note('الشيت مش فاتح دلوقتي.');
      }
    });
  }

  function unpaired() {
    keyNeeded(true);
    note(STATUS.unpaired, true);
  }

  function send() {
    var text = (inputEl.value || '').trim();
    if (!text || !agent) return;
    var k = key();
    if (!k) { unpaired(); return; }
    inputEl.value = '';
    var item = { text: requestText(agent, role, text), status: 'sending' };
    sent.push(item);
    render();
    var body = new URLSearchParams();
    if (k) body.set('t', k);
    body.set('from', 'mohamed');
    body.set('agent', agent);
    body.set('message', item.text);
    fetch(WEB_APP, { method: 'POST', body: body })
      .then(function (res) { return res.text(); })
      .then(function (txt) {
        var json = parseJson(txt);
        if (!json) { item.status = 'signin'; keyNeeded(true); note('سجّل دخول جوجل الأول عشان تبعت.'); }
        else if (json.ok) item.status = 'sent';
        else if (json && json.skipped) item.status = 'empty';
        else if (json && json.error === 'unauthorized') { item.status = 'unpaired'; saveKey(''); unpaired(); }
        else if (json && json.error === 'rate') { item.status = 'failed'; note('بعته كتير في وقت قصير. استنى شوية.'); }
        else item.status = 'failed';
        render();
      })
      .catch(function () { item.status = 'unknown'; render(); });
    setTimeout(load, 2000);
  }

  function open(name, roleText) {
    if (!sheet) build();
    agent = name; role = roleText || ''; sent = []; replies = [];
    nameEl.textContent = 'كلّم ' + name + (roleText ? ' · ' + roleText : '');
    inputEl.placeholder = 'اكتب طلبك لـ ' + name + '…';
    sheet.hidden = false;
    keyNeeded(false);
    render();
    if (poll) clearInterval(poll);
    load();
    if (key()) poll = setInterval(load, 5000);
  }

  function close() {
    if (sheet) sheet.hidden = true;
    if (poll) { clearInterval(poll); poll = null; }
    agent = '';
    lastPanelName = '';
  }

  function panelName() {
    var panel = document.querySelector('.tml-panel');
    if (!panel) return '';
    var n = panel.querySelector('.tml-panel-name');
    return n ? n.textContent.trim() : '';
  }

  function panelRole() {
    var panel = document.querySelector('.tml-panel');
    if (!panel) return '';
    var r = panel.querySelector('.tml-panel-role');
    if (!r) return '';
    return (r.textContent.split('·')[0] || '').trim();
  }

  setInterval(function () {
    var name = panelName();
    if (name && name !== lastPanelName) {
      lastPanelName = name;
      open(name, panelRole());
    }
  }, 700);
})();

(function () {
  function addDesk() {
    var room = document.querySelector('.tml-room');
    if (!room || room.querySelector('[data-vidiq]')) return;
    var src = room.querySelector('.tml-cell');
    if (!src) return;
    var cell = src.cloneNode(true);
    cell.setAttribute('data-vidiq', '1');
    cell.style.left = '22%';
    cell.style.top = '40%';
    cell.style.width = '17%';
    var name = cell.querySelector('.tml-name');
    if (name) name.textContent = 'vidIQ';
    var roleEl = cell.querySelector('.tml-role');
    if (roleEl) roleEl.textContent = 'أفكار الفيديوهات';
    var dot = cell.querySelector('.tml-dot');
    if (dot) dot.style.background = '#f2b13c';
    cell.setAttribute('aria-label', 'vidIQ، مستني');
    cell.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('tml-open', { detail: { name: 'vidIQ', role: 'Video Ideas' } }));
    }, true);
    room.appendChild(cell);
  }
  window.addEventListener('tml-open', function (e) {
    var detail = e.detail || {};
    var ev = document.createElement('div');
    ev.className = 'tml-panel';
    ev.setAttribute('data-fake', '1');
    ev.style.display = 'none';
    var n = document.createElement('div'); n.className = 'tml-panel-name'; n.textContent = detail.name;
    var r = document.createElement('p'); r.className = 'tml-panel-role'; r.textContent = detail.role;
    ev.appendChild(n); ev.appendChild(r);
    document.body.appendChild(ev);
    setTimeout(function () { if (ev.parentNode) ev.parentNode.removeChild(ev); }, 1600);
  });
  setInterval(addDesk, 1200);
})();

(function () {
  var OFFICE = 'https://lh3.googleusercontent.com/d/1VJFvMF8cZ3a0xz1e76gf8yI_SvjZ4m2x=w780';
  var bar = null, overlay = null;

  function sceneStyle() {
    if (document.getElementById('tml-scene-css')) return;
    var s = document.createElement('style');
    s.id = 'tml-scene-css';
    s.textContent = [
      '.tml-scenes{display:flex;gap:8px;justify-content:center;margin:10px 0 8px;direction:rtl}',
      '.tml-scenes button{font:inherit;font-size:13px;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#cfd8e3;cursor:pointer}',
      '.tml-scenes button.is-on{background:rgba(224,176,98,.18);border-color:#e0b062;color:#f3e3c8}',
      '.tml-office-scene{position:fixed;inset:0;z-index:9998;background:#070a0e;overflow:auto;direction:rtl}',
      '.tml-office-scene img{width:100%;display:block}',
      '.tml-office-plate{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:9px 15px;border-radius:14px;background:rgba(10,12,16,.75);border:1px solid rgba(224,176,98,.5)}',
      '.tml-office-back{position:absolute;top:14px;left:14px;font:inherit;font-size:12.5px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(10,12,16,.75);color:#e7edf5;cursor:pointer}',
      '.tml-office-agent{position:absolute;left:86%;top:37%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:12px;background:rgba(10,12,16,.84);border:1px solid rgba(242,177,60,.65);color:#e7edf5;cursor:pointer;z-index:3;font:inherit}',
      '.tml-office-agent .tml-name{font-size:11.5px}',
      '.tml-office-agent .tml-role{font-size:10px;color:#b9c4d1}'
    ].join('');
    document.head.appendChild(s);
  }

  function build() {
    sceneStyle();
    bar = document.createElement('div');
    bar.className = 'tml-scenes';
    bar.setAttribute('dir', 'rtl');
    bar.innerHTML = '<button type="button" data-scene="room" class="is-on">مكتب الشركة</button><button type="button" data-scene="office">مكتب محمد</button>';
    var brand = document.querySelector('.tml-brand');
    if (brand && brand.parentNode) brand.parentNode.insertBefore(bar, brand.nextSibling);
    else document.body.insertBefore(bar, document.body.firstChild);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      setScene(b.getAttribute('data-scene'));
    });
  }

  function setScene(scene) {
    var buttons = bar.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].className = buttons[i].getAttribute('data-scene') === scene ? 'is-on' : '';
    }
    if (scene === 'office') openOffice(); else closeOffice();
  }

  function openOffice() {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'tml-office-scene';
      overlay.setAttribute('dir', 'rtl');
      overlay.innerHTML = '<img src="' + OFFICE + '" alt="مكتب محمد في الدور التاني: مكتب خشب، لمبة دافئة، وشباك على المدينة بالليل" />' +
        '<div class="tml-office-plate"><span class="tml-dot" style="background:#e0b062"></span><span class="tml-labels"><span class="tml-name">محمد</span><span class="tml-role">صاحب الشركة</span></span></div>' +
        '<button type="button" class="tml-office-back">انزل للمكتب الرئيسي</button>';
      overlay.querySelector('.tml-office-back').addEventListener('click', function () { setScene('room'); });
      document.body.appendChild(overlay);
      var agentBtn = document.createElement('button');
      agentBtn.type = 'button';
      agentBtn.className = 'tml-office-agent';
      agentBtn.setAttribute('aria-label', 'ChatGPT، مراجعة المحتوى');
      agentBtn.innerHTML = '<span class="tml-dot" style="background:#f2b13c"></span><span class="tml-labels"><span class="tml-name">ChatGPT</span><span class="tml-role">مراجعة المحتوى</span></span>';
      agentBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        window.dispatchEvent(new CustomEvent('tml-open', { detail: { name: 'ChatGPT', role: 'Second Reviewer' } }));
      });
      overlay.appendChild(agentBtn);
    }
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeOffice() {
    if (overlay) overlay.hidden = true;
    document.body.style.overflow = '';
  }

  var tries = 0;
  var iv = setInterval(function () {
    if (document.querySelector('.tml-brand') || ++tries > 40) {
      clearInterval(iv);
      build();
    }
  }, 400);
})();

(function () {
  var s = document.createElement('style');
  s.textContent = '.tml-office-scene img{width:100%!important;height:100%!important;object-fit:cover;object-position:center center;display:block}' + '.tml-office-scene{background:#070a0e}';
  document.head.appendChild(s);
})();
