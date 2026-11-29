// Mary Rose Obsuna portfolio: menu, header shadow, reveal on scroll, contact form.
(function () {
  // Footer year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var links = document.getElementById('nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // The name, the back-to-top button and the footer link always return to the very top of the page
  // (the header is sticky, so the plain #top anchor would not scroll anywhere).
  document.querySelectorAll('a[href="#top"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (links) links.classList.remove('open');
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    });
  });

  // Header border, reading progress bar and back-to-top button follow the scroll
  var header = document.querySelector('.site-header');
  var progress = document.querySelector('.scroll-progress');
  var toTop = document.querySelector('.to-top');
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('scrolled', y > 8);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    }
    if (toTop) toTop.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Gentle fade-in for sections; grids reveal their items one after another
  var GROUPS = '.cards, .folder-grid, .jobs, .tool-cards, .project-grid, .sample-grid';
  var items = [];
  document.querySelectorAll('.section .container > *').forEach(function (el) {
    if (!el.matches(GROUPS)) items.push(el);
  });
  document.querySelectorAll(GROUPS).forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      if (child.classList.contains('folder-panel')) return; // opened on click, not on scroll
      child.style.transitionDelay = (i % 3) * 110 + 'ms';
      // Once shown, drop the reveal styles so hover effects are not delayed.
      child.addEventListener('transitionend', function done(e) {
        if (e.target !== child || !child.classList.contains('visible')) return;
        child.style.transitionDelay = '';
        child.classList.remove('reveal', 'visible');
        child.removeEventListener('transitionend', done);
      });
      items.push(child);
    });
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          // "in" stays after the reveal styles are cleaned up, so nested animations can key off it.
          entry.target.classList.add('visible', 'in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });

    // Work history line draws down when it comes into view
    document.querySelectorAll('.timeline').forEach(function (t) { t.classList.add('will-draw'); io.observe(t); });

    // Stagger index for list items that cascade in
    document.querySelectorAll('.chips, .facts dl').forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (child, i) { child.style.setProperty('--i', i); });
    });

    // Highlight the menu link for the section being read
    var navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach(function (s) { spy.observe(s); });
  }

  // Folders (Services, Skills and Projects): click a folder to open it in a window under that row.
  // Each .folder-grid works on its own; a folder holds either a list (skills) or a paragraph (services).
  var FILE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  var ARROW_ICON = '<svg class="folder-link-go" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var folderGrids = [];

  document.querySelectorAll('.folder-grid').forEach(function (grid) {
    var panel = grid.querySelector('.folder-panel');
    if (!panel) return;
    var folders = Array.prototype.slice.call(grid.querySelectorAll('.folder'));
    var panelTitle = panel.querySelector('.folder-panel-title');
    var panelCount = panel.querySelector('.folder-panel-count');
    var panelBody = panel.querySelector('.folder-body');
    var section = grid.closest('section');
    var state = { open: null };
    grid.classList.add('folders-ready');

    // Put the window right after the last folder in the clicked folder's row
    function placePanel() {
      if (!state.open) return;
      var top = state.open.offsetTop;
      var last = state.open;
      folders.forEach(function (f) { if (f.offsetTop === top) last = f; });
      if (last.nextElementSibling !== panel) last.after(panel);
      var gridBox = grid.getBoundingClientRect();
      var iconBox = state.open.querySelector('.folder-icon').getBoundingClientRect();
      panel.style.setProperty('--caret-x', (iconBox.left + iconBox.width / 2 - gridBox.left) + 'px');
    }

    function closeFolder(returnFocus) {
      if (!state.open) return;
      var btn = state.open.querySelector('.folder-btn');
      btn.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      if (returnFocus) btn.focus();
      state.open = null;
    }

    function fillBody(folder) {
      var content = folder.querySelector('.folder-content');
      panelBody.innerHTML = '';
      if (content.tagName === 'UL') {
        var ul = document.createElement('ul');
        ul.className = 'folder-files';
        content.querySelectorAll('li').forEach(function (item, i) {
          var li = document.createElement('li');
          li.style.setProperty('--i', i);
          var link = item.querySelector('a');
          if (link) {
            // Projects: the whole row links to the sample page
            var desc = item.querySelector('.folder-desc');
            var a = document.createElement('a');
            a.className = 'folder-link';
            a.href = link.getAttribute('href');
            a.innerHTML = FILE_ICON + '<span class="folder-link-text"><span class="folder-link-title"></span><span class="folder-link-desc"></span></span>' + ARROW_ICON;
            a.querySelector('.folder-link-title').textContent = link.textContent;
            a.querySelector('.folder-link-desc').textContent = desc ? desc.textContent : '';
            li.className = 'is-link';
            li.appendChild(a);
          } else {
            li.innerHTML = FILE_ICON;
            li.appendChild(document.createTextNode(item.textContent));
          }
          ul.appendChild(li);
        });
        panelBody.appendChild(ul);
      } else {
        var p = document.createElement('p');
        p.className = 'folder-text';
        p.innerHTML = content.innerHTML; // our own markup, so example links stay clickable
        panelBody.appendChild(p);
      }
    }

    function showFolder(folder) {
      var wasOpen = !panel.hidden;
      if (state.open) state.open.querySelector('.folder-btn').setAttribute('aria-expanded', 'false');
      state.open = folder;
      folder.querySelector('.folder-btn').setAttribute('aria-expanded', 'true');
      panelTitle.textContent = folder.querySelector('.folder-name').textContent;
      var countEl = folder.querySelector('.folder-count');
      panelCount.textContent = countEl ? countEl.textContent : '';
      fillBody(folder);
      panel.hidden = false;
      // Replay the opening animation when switching between folders
      if (wasOpen) { panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = ''; }
      placePanel();
      track('folder_open', { section: section ? section.id : '', folder: panelTitle.textContent });
    }

    folders.forEach(function (folder) {
      folder.querySelector('.folder-btn').addEventListener('click', function () {
        if (state.open === folder) closeFolder(false);
        else showFolder(folder);
      });
    });
    panel.querySelector('.folder-close').addEventListener('click', function () { closeFolder(true); });
    folderGrids.push({ state: state, place: placePanel, close: closeFolder });
  });

  if (folderGrids.length) {
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      // Close any open folder; send focus back to it if the keyboard was inside that grid
      var active = document.activeElement;
      folderGrids.forEach(function (g) {
        if (g.state.open) g.close(g.state.open.parentNode.contains(active));
      });
    });
    window.addEventListener('resize', function () { folderGrids.forEach(function (g) { g.place(); }); });
  }

  // Portfolio filters
  var filterBtns = document.querySelectorAll('.filters button');
  var projects = document.querySelectorAll('.project');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      projects.forEach(function (p) { p.hidden = f !== 'all' && p.dataset.cat !== f; });
      track('portfolio_filter', { filter: f });
    });
  });

  // Forms (hero, pop-up and contact section). GitHub Pages has no server, so messages are delivered
  // by a form service straight to the inbox below. With a Web3Forms access key (free at web3forms.com)
  // it uses Web3Forms; without one it uses FormSubmit (formsubmit.co). If the service can't be
  // reached, the visitor's email app opens instead.
  var TO = 'mairrmdd@gmail.com';
  var WEB3FORMS_KEY = ''; // paste your Web3Forms access key here
  var ENDPOINT = 'https://formsubmit.co/ajax/' + TO;

  function track(event, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: event }, params || {}));
  }

  var modal = document.getElementById('msg-modal');
  var modalOpened = false;   // the pop-up opens by itself once per page load; a refresh resets this
  var lastFocus = null;

  function openModal() {
    if (!modal || !modal.hidden) return;
    modalOpened = true;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var first = modal.querySelector('input[name="name"]');
    if (first) first.focus({ preventScroll: true });
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function setupForm(form) {
    var status = form.querySelector('.form-status');
    var el = form.elements;
    var otherField = form.querySelector('.other-field');
    var inModal = modal && modal.contains(form);
    var submitLabel = form.querySelector('button[type="submit"]').textContent;

    function setStatus(text, kind) {
      status.textContent = text;
      status.className = 'form-status' + (kind ? ' ' + kind : '');
    }
    function syncOther() {
      var isOther = el.topic.value === 'Others';
      if (otherField) otherField.hidden = !isOther;
      if (!isOther && el.other) el.other.value = '';
    }
    el.topic.addEventListener('change', syncOther);
    syncOther();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = el.name.value.trim();
      var email = el.email.value.trim();
      var topic = el.topic.value;
      var other = el.other ? el.other.value.trim() : '';
      var message = el.message.value.trim();
      var topicLabel = topic === 'Others' && other ? 'Others: ' + other : topic;

      var fields = [el.name, el.email, el.message];
      if (topic === 'Others') fields.push(el.other);
      form.querySelectorAll('.invalid').forEach(function (f) { f.classList.remove('invalid'); });

      var bad = [];
      if (!name) bad.push(el.name);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad.push(el.email);
      if (topic === 'Others' && !other) bad.push(el.other);
      if (!message) bad.push(el.message);
      if (bad.length) {
        bad.forEach(function (f) { f.classList.add('invalid'); });
        bad[0].focus();
        setStatus('Please fill in your name, a valid email' + (topic === 'Others' ? ', what you need' : '') + ' and a message.', 'error');
        return;
      }

      // Bots fill the hidden field; quietly pretend it worked.
      if (el._honey && el._honey.value) {
        form.reset();
        setStatus('Thank you! Your message has been sent. I will reply within 1 business day.', 'success');
        return;
      }

      var subject = topicLabel + ' | Inquiry from ' + name;
      var button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Sending...';
      setStatus('');

      function openMailApp(note) {
        var body = message + '\n\n' + name + '\n' + email;
        window.location.href = 'mailto:' + TO +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        setStatus(note || 'We could not send the form just now, so your email app should open with the message ready. You can also email ' + TO + ' directly.', 'error');
      }

      var payload = { name: name, email: email, topic: topicLabel, message: message };
      var request = WEB3FORMS_KEY
        ? fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(Object.assign({
              access_key: WEB3FORMS_KEY,
              subject: 'Portfolio: ' + subject,
              from_name: 'Portfolio contact form',
              replyto: email
            }, payload))
          })
        : fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(Object.assign({
              _subject: 'Portfolio: ' + subject,
              _replyto: email,
              _template: 'table',
              _captcha: 'false'
            }, payload))
          });

      request
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (String(data.success) === 'true') {
            form.reset();
            syncOther();
            setStatus('Thank you, ' + name + '! Your message has been sent. I will reply within 1 business day.', 'success');
            track('generate_lead', { form_id: form.id || (inModal ? 'popup-form' : 'hero-form'), lead_topic: topicLabel });
            if (inModal) setTimeout(function () { closeModal(); setStatus(''); }, 3500);
          } else if (!WEB3FORMS_KEY && /activat/i.test(data.message || '')) {
            // First-ever submission: FormSubmit emails TO an "Activate Form" link.
            openMailApp('Almost ready: check ' + TO + ' for the FormSubmit "Activate Form" email and click it. Until then your email app will open with the message ready to send.');
          } else {
            openMailApp();
          }
        })
        .catch(function () { openMailApp(); })
        .then(function () {
          button.disabled = false;
          button.textContent = submitLabel;
        });
    });
  }
  document.querySelectorAll('.va-form').forEach(setupForm);

  // Pop-up: opens once on page load (after a short pause). Once closed it stays closed until the page is refreshed.
  // The "Message me" buttons can still open it on demand.
  document.querySelectorAll('[data-open-popup]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (links) { links.classList.remove('open'); if (toggle) toggle.setAttribute('aria-expanded', 'false'); }
      openModal();
    });
  });
  if (modal) {
    modal.querySelector('.modal-close').addEventListener('click', closeModal);
    modal.addEventListener('mousedown', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    setTimeout(function () { if (!modalOpened) openModal(); }, 3500);
  }

  // Analytics events (picked up by Google Tag Manager)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('mailto:') === 0) track('contact_click', { method: 'email' });
    else if (href.indexOf('tel:') === 0) track('contact_click', { method: 'phone' });
    else if (a.dataset.profile) track('profile_click', { platform: a.dataset.profile });
    else if (href.indexOf('samples/') === 0) track('sample_view', { sample_name: href.split('/').pop().replace('.html', '') });
    else if (/\.pdf$/i.test(href)) track('file_download', { file_name: href.split('/').pop() });
  });

  // View-only sample viewer: opens a screenshot full size, with no download link
  var viewer = document.getElementById('sample-viewer');
  if (viewer) {
    var vImg = viewer.querySelector('img');
    var vCap = viewer.querySelector('figcaption');
    var vLast = null;
    function closeViewer() {
      if (viewer.hidden) return;
      viewer.hidden = true;
      document.body.classList.remove('modal-open');
      if (vLast && vLast.focus) vLast.focus({ preventScroll: true });
    }
    document.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        vLast = btn;
        vImg.src = btn.getAttribute('data-view');
        vImg.alt = (btn.querySelector('img') || {}).alt || '';
        vCap.textContent = btn.getAttribute('data-caption') || '';
        viewer.hidden = false;
        document.body.classList.add('modal-open');
        viewer.querySelector('.viewer-close').focus({ preventScroll: true });
        track('sample_view', { sample_name: 'data-management-sheet' });
      });
    });
    viewer.querySelector('.viewer-close').addEventListener('click', closeViewer);
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeViewer(); });
    // Discourage saving: no right-click menu or dragging on the preview image
    vImg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    vImg.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
})();