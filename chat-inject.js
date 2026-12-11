(function () {
  var WEB_APP = 'https://script.google.com/macros/s/AKfycby2JMBoAiY55hw7Z1XYQ8Ew0D2pYHdKLNxKwTjZYErjlrAQrYbzq4Ha9mAOmDMUj9w65Q/exec';
  var sheet = null, listEl = null, inputEl = null, nameEl = null, noteEl = null;
  var agent = '', role = '', rows = [], pending = [], poll = null, lastPanelName = '';

  function requestText(n, r, t) { return 'طلب لـ ' + n + ' (' + r + '): ' + t; }

  function fetchRows() {
    return fetch(WEB_APP + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (json) { return (json && json.rows) || []; });
  }

  function style() {
    if (document.getElementById('tml-chat-css')) return;
    var s = document.createElement('style');
    s.id = 'tml-chat-css';
    s.textContent = [
      '.tml-chat-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#0d1420;border-top:1px solid rgba(224,176,98,.45);border-radius:18px 18px 0 0;box-shadow:0 -18px 40px rgba(0,0,0,.6);padding:12px 14px 16px;font-family:inherit;color:#e7edf5;max-height:52vh;display:flex;flex-direction:column}',
      '.tml-chat-sheet[hidden]{display:none}',
      '.tml-chat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
      '.tml-chat-who{font-size:14px;color:#f3e3c8}',
      '.tml-chat-x{background:none;border:none;color:#8b98a8;font-size:22px;line-height:1;padding:0 4px;cursor:pointer}',
      '.tml-chat-log{overflow:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:8px}',
      '.tml-chat-empty{font-size:12.5px;color:#8b98a8;margin:0}',
      '.tml-msg{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:9px 11px}',
      '.tml-msg.pending{opacity:.72}',
      '.tml-msg p{margin:0}',
      '.tml-msg .body{font-size:13px;line-height:1.6}',
      '.tml-msg .reply{font-size:13px;line-height:1.6;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(224,176,98,.4);color:#f3e3c8}',
      '.tml-msg .state{font-size:11.5px;color:#8b98a8;margin-top:6px}',
      '.tml-chat-note{font-size:12px;color:#ff9b9b;margin:0 0 6px}',
      '.tml-chat-row{display:flex;gap:8px}',
      '.tml-chat-in{flex:1;font:inherit;font-size:13px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e7edf5}',
      '.tml-chat-send{font:inherit;font-size:13px;padding:10px 16px;border-radius:12px;border:none;background:#e0b062;color:#1a1408;font-weight:600;cursor:pointer}',
      '.tml-chat-hint{font-size:11.5px;color:#7d8a99;margin:8px 0 0;line-height:1.6}'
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
    sheet.innerHTML = '<div class="tml-chat-head"><span class="tml-chat-who"></span><button type="button" class="tml-chat-x" aria-label="اقفل">×</button></div><div class="tml-chat-log"></div><p class="tml-chat-note" hidden></p><div class="tml-chat-row"><input class="tml-chat-in" type="text" /><button type="button" class="tml-chat-send">إرسال</button></div><p class="tml-chat-hint">الرسالة بتتسجل في شيت TML Chat، والرد بيظهر هنا لوحده خلال ٥ ثواني.</p>';
    document.body.appendChild(sheet);
    listEl = sheet.querySelector('.tml-chat-log');
    inputEl = sheet.querySelector('.tml-chat-in');
    nameEl = sheet.querySelector('.tml-chat-who');
    noteEl = sheet.querySelector('.tml-chat-note');
    sheet.querySelector('.tml-chat-x').addEventListener('click', close);
    sheet.querySelector('.tml-chat-send').addEventListener('click', send);
    inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
  }

  function note(text) {
    noteEl.textContent = text || '';
    noteEl.hidden = !text;
  }

  function render() {
    var mine = rows.filter(function (row) { return row.agent === agent; });
    var waiting = pending.filter(function (msg) {
      return !rows.some(function (row) { return row.message === msg; });
    });
    listEl.innerHTML = '';
    if (!mine.length && !waiting.length) {
      var empty = document.createElement('p');
      empty.className = 'tml-chat-empty';
      empty.textContent = 'مفيش رسائل بينك وبين ' + agent + ' لسه.';
      listEl.appendChild(empty);
    }
    mine.forEach(function (row) {
      var box = document.createElement('div');
      box.className = 'tml-msg';
      var body = document.createElement('p'); body.className = 'body'; body.textContent = row.message;
      box.appendChild(body);
      var tail = document.createElement('p');
      if (row.reply) { tail.className = 'reply'; tail.textContent = row.reply; }
      else { tail.className = 'state'; tail.textContent = 'وصلت للشيت، مستني الرد'; }
      box.appendChild(tail);
      listEl.appendChild(box);
    });
    waiting.forEach(function (msg) {
      var box = document.createElement('div');
      box.className = 'tml-msg pending';
      var body = document.createElement('p'); body.className = 'body'; body.textContent = msg;
      var state = document.createElement('p'); state.className = 'state'; state.textContent = 'بيتبعت للشيت…';
      box.appendChild(body); box.appendChild(state);
      listEl.appendChild(box);
    });
    listEl.scrollTop = listEl.scrollHeight;
  }

  function load() {
    return fetchRows().then(function (next) { rows = next; note(''); render(); })
      .catch(function () { note('الشيت مش فاتح دلوقتي. الرد هيظهر أول ما يرجع.'); });
  }

  function send() {
    var text = (inputEl.value || '').trim();
    if (!text || !agent) return;
    inputEl.value = '';
    var message = requestText(agent, role, text);
    pending.push(message);
    render();
    var body = new URLSearchParams();
    body.set('from', 'mohamed');
    body.set('agent', agent);
    body.set('message', message);
    fetch(WEB_APP, { method: 'POST', mode: 'no-cors', body: body })
      .catch(function () { note('مش قادر أوصل للشيت. جرّب تاني.'); });
    setTimeout(load, 2500);
  }

  function open(name, roleText) {
    if (!sheet) build();
    agent = name; role = roleText || ''; pending = [];
    nameEl.textContent = 'كلّم ' + name + (roleText ? ' · ' + roleText : '');
    inputEl.placeholder = 'اكتب طلبك لـ ' + name + '…';
    sheet.hidden = false;
    render();
    if (poll) clearInterval(poll);
    load();
    poll = setInterval(load, 5000);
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
