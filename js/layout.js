document.addEventListener('DOMContentLoaded', function () {

  // ========== State persistence ==========
  var STORAGE_KEY = 'xp-desktop-state';

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch (e) { return {}; }
  }

  function saveState(patch) {
    var state = loadState();
    for (var k in patch) state[k] = patch[k];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // ========== Config ==========
  var titleMap = {
    'index.html': 'Главная',
    'about.html': 'Обо мне',
    'experience.html': 'Опыт работы',
    'skills.html': 'Скиллы',
    'projects.html': 'Проекты',
  };

  var baseUrl = location.origin + location.pathname.replace(/[^/]*$/, '');
  var GRID = 80; // icon grid snap size

  // ========== Cached DOM ==========
  var xpWindow = document.querySelector('.xp-window');
  var taskItem = document.querySelector('.task-item');
  var titlebarText = document.querySelector('.titlebar-text');
  var titlebarEl = document.querySelector('.titlebar');
  var addressInput = document.querySelector('.addressbar input');
  var mainContent = document.querySelector('.main-content');
  var statusLeft = document.querySelector('.statusbar .left');

  // ========== SPA Router ==========
  function currentPage() {
    return location.pathname.split('/').pop() || 'index.html';
  }

  function updateUI(pageName) {
    var title = titleMap[pageName] || 'Homepage';
    document.title = 'InZuKi — ' + title;

    if (titlebarText) {
      titlebarText.textContent = '';
      var icon = document.createElement('i');
      icon.className = 'fa-solid fa-globe';
      titlebarText.appendChild(icon);
      titlebarText.appendChild(document.createTextNode(' ' + title + ' \u2014 \u041D\u0430\u0440\u043E\u0434\u043D\u044B\u0439 \u0411\u0440\u0430\u0443\u0437\u0435\u0440'));
    }
    if (addressInput) {
      var slug = pageName === 'index.html' ? '' : pageName;
      addressInput.value = baseUrl + slug;
    }
    if (taskItem) {
      taskItem.textContent = '\uD83D\uDCC2 InZuKi \u2014 ' + title;
    }
    updateSidebarActive(pageName);

    if (statusLeft) {
      statusLeft.textContent = '\uD83D\uDD12 Done';
      statusLeft.style.color = '';
    }
  }

  function loadPage(pageName, pushHistory) {
    if (!titleMap[pageName]) { showError(pageName); return; }
    setWindowState('open');

    fetch(pageName)
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var newContent = doc.querySelector('.main-content');
        if (newContent && mainContent) {
          mainContent.innerHTML = newContent.innerHTML;
        }
        if (pushHistory) {
          history.pushState({ page: pageName }, '', pageName);
        }
        updateUI(pageName);
        mainContent.scrollTop = 0;
      })
      .catch(function () { showError(pageName); });
  }

  function showError(target) {
    if (statusLeft) {
      statusLeft.textContent = '\u26A0 Страница не найдена: ' + target;
      statusLeft.style.color = '#c00';
      setTimeout(function () {
        statusLeft.textContent = '\uD83D\uDD12 Done';
        statusLeft.style.color = '';
      }, 3000);
    }
  }

  function resolveUrl(url) {
    url = url.trim().replace(/\/$/, '');
    if (titleMap[url]) return url;

    // Extract last path segment
    var segment = url.split('/').pop() || '';
    if (titleMap[segment]) return segment;

    // Bare domain or base path = index
    var baseNormalized = baseUrl.replace(/\/$/, '');
    if (url === baseNormalized || segment === '') return 'index.html';

    return null;
  }

  function navigate(url) {
    var pageName = resolveUrl(url);
    if (pageName) loadPage(pageName, true);
    else showError(url);
  }

  // ========== Intercept internal links ==========
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:') || link.target === '_blank') return;
    if (titleMap[href]) {
      e.preventDefault();
      if (href !== currentPage()) loadPage(href, true);
    }
  });

  // ========== Browser back/forward ==========
  window.addEventListener('popstate', function (e) {
    var pageName = (e.state && e.state.page) || currentPage();
    if (titleMap[pageName]) loadPage(pageName, false);
  });
  history.replaceState({ page: currentPage() }, '', currentPage());

  // ========== Address bar ==========
  var goBtn = document.querySelector('.go-btn');
  if (goBtn && addressInput) {
    goBtn.addEventListener('click', function () { navigate(addressInput.value); });
  }
  if (addressInput) {
    addressInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') navigate(addressInput.value);
    });
    addressInput.addEventListener('focus', function () { this.select(); });
  }
  var backBtn = document.querySelector('.back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      if (history.length > 1) history.back();
    });
  }

  // ========== Init UI ==========
  updateUI(currentPage());

  // ========== Drag helper ==========
  function makeDraggable(el, handle, opts) {
    opts = opts || {};
    var startX, startY, origLeft, origTop, dragged;

    handle.addEventListener('mousedown', function (e) {
      if (e.target.closest('.tb, button, a, input')) return;
      e.preventDefault();
      dragged = false;

      var rect = el.getBoundingClientRect();
      origLeft = rect.left;
      origTop = rect.top;
      startX = e.clientX;
      startY = e.clientY;

      el.style.position = 'fixed';
      el.style.left = origLeft + 'px';
      el.style.top = origTop + 'px';
      el.style.transform = 'none';
      el.classList.add('dragging');

      function onMove(e) {
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragged = true;
        var newLeft = origLeft + dx;
        var newTop = origTop + dy;

        // Snap to grid if configured
        if (opts.grid) {
          newLeft = Math.round(newLeft / opts.grid) * opts.grid;
          newTop = Math.round(newTop / opts.grid) * opts.grid;
        }

        // Clamp to viewport bounds (keep at least 40px visible, above taskbar)
        var elRect = el.getBoundingClientRect();
        var elW = elRect.width;
        var taskbarH = 36;
        var minVisible = 40;

        if (newLeft + elW < minVisible) newLeft = minVisible - elW;
        if (newLeft > window.innerWidth - minVisible) newLeft = window.innerWidth - minVisible;
        if (newTop < 0) newTop = 0;
        if (newTop + minVisible > window.innerHeight - taskbarH) newTop = window.innerHeight - taskbarH - minVisible;

        el.style.left = newLeft + 'px';
        el.style.top = newTop + 'px';
      }

      function onUp() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        if (opts.onDragEnd) opts.onDragEnd(dragged);
        if (dragged && opts.saveKey) {
          var pos = {};
          pos[opts.saveKey + 'Left'] = parseInt(el.style.left);
          pos[opts.saveKey + 'Top'] = parseInt(el.style.top);
          saveState(pos);
        }
      }

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    return { wasDragged: function () { return dragged; } };
  }

  // ========== Desktop shortcut ==========
  var shortcut = document.createElement('div');
  shortcut.className = 'desktop-shortcut visible';
  shortcut.innerHTML =
    '<div class="desktop-shortcut-icon"><i class="fa-solid fa-globe"></i></div>' +
    '<div class="desktop-shortcut-label">Народный Браузер</div>';
  document.body.appendChild(shortcut);

  // ========== Restore saved state ==========
  var state = loadState();

  // Window position
  if (state.winLeft != null && state.winTop != null) {
    xpWindow.style.position = 'fixed';
    xpWindow.style.left = state.winLeft + 'px';
    xpWindow.style.top = state.winTop + 'px';
    xpWindow.style.transform = 'none';
    xpWindow.classList.add('dragging');
  }

  // Icon position (snapped to grid)
  if (state.iconLeft != null && state.iconTop != null) {
    shortcut.style.position = 'fixed';
    shortcut.style.left = state.iconLeft + 'px';
    shortcut.style.top = state.iconTop + 'px';
  }

  // ========== Window state ==========
  function setWindowState(newState) {
    xpWindow.classList.remove('minimized', 'closed');
    taskItem.classList.remove('minimized');
    taskItem.style.display = '';

    if (newState === 'minimized') {
      xpWindow.classList.add('minimized');
      taskItem.classList.add('minimized');
    } else if (newState === 'closed') {
      xpWindow.classList.add('closed');
      taskItem.style.display = 'none';
    }

    saveState({ windowState: newState });
  }

  // Restore window state
  if (state.windowState === 'minimized') {
    xpWindow.classList.add('minimized');
    taskItem.classList.add('minimized');
  } else if (state.windowState === 'closed') {
    xpWindow.classList.add('closed');
    taskItem.style.display = 'none';
  }

  // Minimize
  var tbMin = document.querySelector('.tb-min');
  if (tbMin) {
    tbMin.addEventListener('click', function () { setWindowState('minimized'); });
  }

  // Close
  var tbClose = document.querySelector('.tb-close');
  if (tbClose) {
    tbClose.addEventListener('click', function () { setWindowState('closed'); });
  }

  // Taskbar item — restore
  if (taskItem) {
    taskItem.addEventListener('click', function () {
      if (xpWindow.classList.contains('minimized') || xpWindow.classList.contains('closed')) {
        setWindowState('open');
      }
    });
  }

  // ========== Dragging ==========
  // Window (free drag)
  if (titlebarEl && xpWindow) {
    makeDraggable(xpWindow, titlebarEl, {
      saveKey: 'win'
    });
  }

  // Shortcut (grid snap)
  var shortcutDrag = makeDraggable(shortcut, shortcut, {
    grid: GRID,
    saveKey: 'icon'
  });

  shortcut.addEventListener('dblclick', function () {
    if (!shortcutDrag.wasDragged()) {
      setWindowState('open');
    }
  });

  // ========== Recycle Bin ==========
  var recycleBin = document.createElement('div');
  recycleBin.className = 'desktop-shortcut visible';
  recycleBin.style.top = '100px';
  recycleBin.innerHTML =
    '<div class="desktop-shortcut-icon"><i class="fa-solid fa-trash-can"></i></div>' +
    '<div class="desktop-shortcut-label">\u041A\u043E\u0440\u0437\u0438\u043D\u0430</div>';
  document.body.appendChild(recycleBin);

  // Restore recycle bin icon position
  if (state.rbIconLeft != null && state.rbIconTop != null) {
    recycleBin.style.position = 'fixed';
    recycleBin.style.left = state.rbIconLeft + 'px';
    recycleBin.style.top = state.rbIconTop + 'px';
  }

  var rbDrag = makeDraggable(recycleBin, recycleBin, {
    grid: GRID,
    saveKey: 'rbIcon'
  });

  // Recycle Bin window
  var rbWindow = document.createElement('div');
  rbWindow.className = 'recycle-bin-window';
  rbWindow.style.left = '50%';
  rbWindow.style.top = '80px';
  rbWindow.style.transform = 'translateX(-50%)';
  rbWindow.innerHTML =
    '<div class="recycle-bin-titlebar">' +
      '<span><i class="fa-solid fa-trash-can"></i> \u041A\u043E\u0440\u0437\u0438\u043D\u0430</span>' +
      '<div class="recycle-bin-close">&#10005;</div>' +
    '</div>' +
    '<div class="recycle-bin-toolbar">\u041E\u0431\u044A\u0435\u043A\u0442\u043E\u0432: 1</div>' +
    '<div class="recycle-bin-body">' +
      '<div class="recycle-bin-item">' +
        '<i class="fa-solid fa-file-shield"></i>' +
        '<div class="recycle-bin-item-info">' +
          '<div class="recycle-bin-item-name">vpn.exe</div>' +
          '<div class="recycle-bin-item-meta">\u0420\u0430\u0437\u043C\u0435\u0440: 4.2 MB | \u0423\u0434\u0430\u043B\u0451\u043D: 01.03.2026</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="recycle-bin-statusbar">\u041A\u043E\u0440\u0437\u0438\u043D\u0430: 1 \u043E\u0431\u044A\u0435\u043A\u0442 (4.2 MB)</div>';
  document.body.appendChild(rbWindow);

  // Drag the recycle bin window
  var rbTitlebar = rbWindow.querySelector('.recycle-bin-titlebar');
  makeDraggable(rbWindow, rbTitlebar, { saveKey: 'rbWin' });

  // Restore recycle bin window position
  if (state.rbWinLeft != null && state.rbWinTop != null) {
    rbWindow.style.left = state.rbWinLeft + 'px';
    rbWindow.style.top = state.rbWinTop + 'px';
    rbWindow.style.transform = 'none';
  }

  // Open on double-click
  recycleBin.addEventListener('dblclick', function () {
    if (!rbDrag.wasDragged()) {
      rbWindow.classList.add('open');
    }
  });

  // Close button
  rbWindow.querySelector('.recycle-bin-close').addEventListener('click', function () {
    rbWindow.classList.remove('open');
  });

  // ========== Start menu ==========
  var startBtn = document.querySelector('.start-btn');
  if (startBtn) {
    startBtn.innerHTML = '<i class="fa-brands fa-windows"></i> Start';
  }

  var menu = document.createElement('div');
  menu.className = 'start-menu';
  menu.innerHTML =
    '<div class="start-menu-header">' +
      '<img src="img/photo.png" alt="InZuKi">' +
      '<span>InZuKi</span>' +
    '</div>' +
    '<div class="start-menu-body">' +
      '<div class="start-menu-programs">' +
        '<div class="start-menu-item open-browser-btn"><i class="fa-solid fa-globe" style="color:#0984e3"></i> Народный Браузер</div>' +
      '</div>' +
    '</div>' +
    '<div class="start-menu-footer">' +
      '<button class="shutdown-btn"><i class="fa-solid fa-power-off"></i> Выключение</button>' +
    '</div>';

  document.body.appendChild(menu);

  if (startBtn) {
    startBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.classList.toggle('open');
    });
  }

  document.addEventListener('click', function (e) {
    if (!menu.contains(e.target)) {
      menu.classList.remove('open');
    }
  });

  menu.querySelector('.open-browser-btn').addEventListener('click', function () {
    menu.classList.remove('open');
    setWindowState('open');
  });

  menu.querySelector('.shutdown-btn').addEventListener('click', function () {
    menu.classList.remove('open');
    setWindowState('closed');
  });
});
