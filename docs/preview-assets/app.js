const $ = (selector) => document.querySelector(selector);
const categories = ['All', '3D Modeling', 'Texturing', 'Animation', 'Graphic Design', 'Web Development'];
const page = document.body.dataset.page;
let projects = [];
let contact = {};
let editable = false;
let filter = 'All';
let editing = null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(label, href, className = 'button') {
  const node = element('a', label, className);
  node.href = href;
  if (href.startsWith('https:') || href.startsWith('/media/')) {
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
  }
  return node;
}

function button(label, action, className = 'button') {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

const iconBase = './preview-assets/icons/';
const appLogos = {
  '3ds Max': iconBase + 'max.webp',
  Maya: iconBase + 'maya.webp',
  ZBrush: iconBase + 'zbrush.webp',
  RizomUV: iconBase + 'rizom.webp',
  'Substance Painter': iconBase + 'painter.svg',
  Photoshop: iconBase + 'photoshop.svg',
  Illustrator: iconBase + 'illustrator.svg',
  'After Effects': iconBase + 'aftereffects.svg',
  Moho: iconBase + 'moho.webp',
  HTML: iconBase + 'html5.svg',
  CSS: iconBase + 'css3.svg',
  jQuery: iconBase + 'jquery.svg',
  'JavaScript (basic)': iconBase + 'javascript.svg',
  Django: iconBase + 'django.svg'
};

function showLogo(badge, source, fallback) {
  const img = element('img', '', 'brand-icon');
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('load', () => {
    badge.textContent = '';
    badge.append(img);
  }, {once:true});
  img.addEventListener('error', () => {
    badge.textContent = fallback;
  }, {once:true});
  img.src = source;
}

const groups = [
  ['3D & texturing', [
    ['3ds Max','3ds','#005b63','#8df2f5'], ['Maya','M','#064c56','#85fae9'],
    ['ZBrush','Z','#3b302a','#fbe3d4'], ['RizomUV','UV','#344b16','#d7ff80'],
    ['Substance Painter','Pt','#49182e','#ff9acf']
  ]],
  ['Design & animation', [
    ['Photoshop','Ps','#002642','#4dbaff'], ['Illustrator','Ai','#381900','#ffad44'],
    ['After Effects','Ae','#170e46','#c6acff'], ['Moho','Mo','#33205e','#d7bfff']
  ]],
  ['Front-end & web', [
    ['HTML','5','#7e301b','#ffd6c7'], ['CSS','3','#103b77','#bbdeff'],
    ['jQuery','jQ','#164b5f','#b3edff'], ['JavaScript (basic)','JS','#514407','#fff294'],
    ['Django','Dj','#123c2d','#c2ffde']
  ]]
];
for (const [title, tools] of groups) {
  const group = element('div', '', 'toolgroup');
  const list = element('div', '', 'tool-list');
  group.append(element('h3', title), list);
  for (const [name, initials, bg, fg] of tools) {
    const chip = element('span', '', name === '3ds Max' ? 'tool featured' : 'tool');
    const icon = element('b', initials);
    icon.setAttribute('aria-hidden', 'true');
    showLogo(icon, appLogos[name], initials);
    icon.style.setProperty('--icon-bg', bg);
    icon.style.setProperty('--icon-fg', fg);
    chip.append(icon, element('span', name));
    if (name === '3ds Max') chip.title = 'Primary software';
    list.append(chip);
  }
  $('#tools')?.append(group);
}
document.querySelectorAll('.spotlight-icon, .interest-icon[data-app]').forEach(badge => {
  showLogo(badge, appLogos[badge.dataset.app || '3ds Max'], badge.textContent);
});
const theme = $('#theme');
function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  theme.textContent = dark ? '☀' : '☾';
  theme.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
updateThemeButton();
theme.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
  updateThemeButton();
});

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function mediaURL(project, file) { return file.publicUrl; }

function renderProjects() {
  const list = $('#projects');
  list.replaceChildren();
  const visible = projects.filter(project => filter === 'All' || project.category === filter);
  const status = $('#work-status');
  status.dataset.loaded = 'true';
  status.hidden = Boolean(visible.length);
  status.textContent = projects.length ? 'No projects in this category yet.' : 'Projects will appear here as they’re published.';
  for (const project of visible) {
    const card = element('article', '', 'card');
    const cover = project.media.find(file => file.type.startsWith('image/'));
    const video = project.media.find(file => file.type.startsWith('video/'));
    if (cover) {
      const img = element('img', '', 'cover');
      img.src = mediaURL(project, cover);
      img.alt = project.title;
      img.loading = 'lazy';
      const coverButton = button('', () => openDetails(project), 'project-cover-button');
      coverButton.setAttribute('aria-label', 'View project: ' + project.title);
      coverButton.append(img);
      card.append(coverButton);
    } else if (video) {
      const clip = element('video', '', 'cover');
      clip.src = mediaURL(project, video);
      clip.preload = 'metadata';
      clip.controls = true;
      card.append(clip);
    } else {
      card.append(element('div', '', 'cover'));
    }
    const body = element('div', '', 'card-body');
    const controls = element('div', '', 'actions');
    controls.append(button('View project', () => openDetails(project)));
    if (editable) controls.append(button('Edit', () => openEditor(project)));
    body.append(element('span', project.category, 'category'), element('h3', project.title), controls);
    card.append(body);
    card.style.setProperty('--card-delay', Math.min(list.children.length, 6) * 45 + 'ms');
    list.append(card);
    attachTilt(card);
  }
  for (const control of $('#filters').children) {
    control.setAttribute('aria-pressed', String(control.textContent === filter));
  }
}

function openDetails(project) {
  $('#detail-title').textContent = project.title;
  const content = $('#detail-content');
  content.replaceChildren(element('span', project.category, 'category'));
  if (project.description) content.append(element('p', project.description));
  if (project.link) content.append(link('Open project link', project.link));
  for (const file of project.media) {
    const src = mediaURL(project, file);
    if (file.type.startsWith('image/')) {
      const img = element('img');
      img.alt = project.title;
      img.src = src;
      content.append(img);
    } else if (file.type.startsWith('video/')) {
      const video = element('video');
      video.controls = true;
      video.preload = 'metadata';
      video.src = src;
      content.append(video);
    } else {
      content.append(element('div', '', 'file-link'));
      content.lastChild.append(link('Open PDF · ' + file.name, src));
    }
  }
  $('#details').showModal();
}

function openEditor(project = null) {
  editing = project;
  const form = $('#edit-form');
  form.reset();
  form.querySelector('.notice').textContent = '';
  $('#editor-title').textContent = project ? 'Edit project' : 'Add project';
  $('#delete').hidden = !project;
  const files = $('#existing-media');
  files.replaceChildren();
  if (project) {
    for (const key of ['title', 'category', 'description', 'link']) form.elements[key].value = project[key];
    for (const file of project.media) {
      const label = element('label');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'remove';
      checkbox.value = file.id;
      label.append(checkbox, document.createTextNode('Remove ' + file.name));
      files.append(label);
    }
  }
  $('#editor').showModal();
}

function setBusy(form, busy) {
  for (const control of form.querySelectorAll('button, input, textarea, select')) control.disabled = busy;
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('cancel', event => {
    if (dialog.querySelector('button:disabled')) event.preventDefault();
  });
}
document.querySelectorAll('[data-close]').forEach(control => {
  control.addEventListener('click', () => document.getElementById(control.dataset.close).close());
});
const detailsDialog = $('#details');
let pressedBackdrop = false;
function outsideDetails(event) {
  if (event.target !== detailsDialog) return false;
  const bounds = detailsDialog.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX >= bounds.right ||
    event.clientY < bounds.top || event.clientY >= bounds.bottom;
}
detailsDialog?.addEventListener('pointerdown', event => {
  pressedBackdrop = outsideDetails(event);
});
detailsDialog?.addEventListener('click', event => {
  if (pressedBackdrop && outsideDetails(event)) detailsDialog.close();
  pressedBackdrop = false;
});
detailsDialog?.addEventListener('close', () => {
  pressedBackdrop = false;
  $('#detail-content').replaceChildren();
});
$('#add')?.addEventListener('click', () => openEditor());
for (const category of categories) {
  $('#filters')?.append(button(category, () => {
    filter = category;
    if ($('#work-status').dataset.loaded) renderProjects();
  }, ''));
}

$('#edit-form')?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const files = [...form.elements.media.files];
  const notice = form.querySelector('.notice');
  const remove = values.getAll('remove');
  if ((editing?.media.length || 0) - remove.length + files.length > 10 || files.some(file => file.size > (file.type.startsWith('video/') ? 500 : 15) * 1024 * 1024)) {
    notice.textContent = 'Use up to 10 files per project. Videos can be up to 500 MB each, and images or PDFs up to 15 MB each.';
    return;
  }
  setBusy(form, true);
  const staged = [];
  try {
    for (const [index, file] of files.entries()) {
      notice.textContent = 'Uploading file ' + (index + 1) + ' of ' + files.length + '…';
      if (file.type === 'video/mp4' || file.type === 'video/webm') {
        const headers = {'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name)};
        staged.push(await api('/api/upload', {method:'POST', headers, body:file}));
      } else {
        const body = new FormData();
        body.set('file', file);
        staged.push(await api('/api/upload', {method:'POST', body}));
      }
    }
    notice.textContent = 'Saving project…';
    const data = Object.fromEntries(['title', 'category', 'description', 'link'].map(key => [key, values.get(key)]));
    data.remove = remove;
    data.uploads = staged.map(file => file.id);
    const project = await api('/api/projects' + (editing ? '/' + editing.id : ''), {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
    });
    projects = [project, ...projects.filter(item => item.id !== project.id)];
    filter = 'All';
    renderProjects();
    $('#editor').close();
  } catch (error) {
    notice.textContent = error.message;
  } finally {
    setBusy(form, false);
  }
});

$('#delete')?.addEventListener('click', async () => {
  if (!editing || !confirm('Delete this project and its media?')) return;
  const form = $('#edit-form');
  setBusy(form, true);
  try {
    await api('/api/projects/' + editing.id, {method:'DELETE'});
    projects = projects.filter(project => project.id !== editing.id);
    renderProjects();
    $('#editor').close();
  } catch (error) {
    form.querySelector('.notice').textContent = error.message;
  } finally { setBusy(form, false); }
});

const contactIcons = {
  Phone:'M5 3h5l1 5-3 2c1.3 2.5 3.5 4.7 6 6l2-3 5 1v5c0 1-1 2-2 2C10 20 4 14 3 5c0-1 1-2 2-2Z',
  Email:'M3 5h18v14H3V5Zm0 1 9 7 9-7',
  Facebook:'M14 22v-8h3l.5-3H14V9c0-1 .4-2 2-2h2V4c-.8-.1-1.6-.2-2.5-.2C12.5 3.8 11 5.6 11 9v2H8v3h3v8',
  Instagram:'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm8 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm1.5-5h.01'
};

function contactIcon(label) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', contactIcons[label]);
  svg.append(path);
  return svg;
}

function renderContact() {
  const phone = contact.phone || '01927507468';
  const digits = phone.replace(/[^+\d]/g, '');
  const dial = digits.startsWith('01') ? '+88' + digits : digits;
  const links = $('#links');
  links.replaceChildren();
  const methods = [
    ['Phone', phone, 'tel:' + dial],
    ['Email', contact.email, contact.email && 'mailto:' + contact.email],
    ['Facebook', contact.facebook && 'View Facebook profile', contact.facebook],
    ['Instagram', contact.instagram && 'View Instagram profile', contact.instagram]
  ];
  for (const [label, detail, href] of methods) {
    const row = href ? link('', href, 'contact-method') : element('div', '', 'contact-method contact-unset');
    const icon = element('span', '', 'contact-method-icon');
    icon.append(contactIcon(label));
    const text = element('span', '', 'contact-method-text');
    text.append(element('strong', label), element('span', detail || 'Not added yet'));
    row.append(icon, text);
    links.append(row);
  }
}
$('#edit-contact')?.addEventListener('click', () => {
  const form = $('#contact-form');
  for (const key of ['phone', 'email', 'facebook', 'instagram']) form.elements[key].value = contact[key] || '';
  form.querySelector('.notice').textContent = '';
  $('#contact-editor').showModal();
});
$('#contact-form')?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  setBusy(form, true);
  try {
    contact = await api('/api/contact', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
    });
    renderContact();
    $('#contact-editor').close();
  } catch (error) {
    form.querySelector('.notice').textContent = error.message;
  } finally { setBusy(form, false); }
});


function attachTilt(card) {
  if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  card.addEventListener('pointermove', event => {
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    card.style.setProperty('--rotate-x', (-y * 8) + 'deg');
    card.style.setProperty('--rotate-y', (x * 10) + 'deg');
  });
  card.addEventListener('pointerleave', () => {
    card.style.removeProperty('--rotate-x');
    card.style.removeProperty('--rotate-y');
  });
}

function showAdminTab(name) {
  for (const tab of ['projects', 'contact', 'messages']) {
    const active = tab === name;
    $('#tab-' + tab).setAttribute('aria-pressed', String(active));
    $('#manage-' + tab).hidden = !active;
  }
}

if (page === 'admin') {
  $('#tab-projects').addEventListener('click', () => showAdminTab('projects'));
  $('#tab-contact').addEventListener('click', () => showAdminTab('contact'));
  $('#tab-messages').addEventListener('click', () => {
    showAdminTab('messages');
    loadMessages(true);
  });
  $('#more-messages').addEventListener('click', () => loadMessages(false));
}

if (page === 'portfolio') {
  projects = publicPortfolio.projects;
  renderProjects();
}
if (page === 'contact') {
  contact = publicPortfolio.contact;
  renderContact();
}


function submitJSON(form, path, onSuccess) {
  form?.addEventListener('submit', async event => {
    event.preventDefault();
    const notice = form.querySelector('.notice');
    const data = Object.fromEntries(new FormData(form));
    notice.textContent = 'Please wait…';
    setBusy(form, true);
    try {
      const result = await api(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
      onSuccess(notice, result);
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      setBusy(form, false);
    }
  });
}

const messageForm = $('#message-form');
if (location.protocol !== 'file:') {
  messageForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const notice = messageForm.querySelector('.notice');
    const fields = new FormData(messageForm);
    const emailForm = fetch(messageForm.action, {
      method:'POST', headers:{Accept:'application/json'}, body:fields,
      signal:AbortSignal.timeout(15000)
    }).then(async response => {
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw Error('Email delivery failed.');
    });
    notice.textContent = 'Sending your message…';
    setBusy(messageForm, true);
    try {
      await emailForm;
      messageForm.reset();
      notice.textContent = 'Your message was emailed.';
    } catch {
      notice.textContent = 'Your message could not be sent. Please try again.';
    } finally {
      setBusy(messageForm, false);
    }
  });
}
submitJSON($('#admin-login'), '/api/admin/login', () => location.assign('/admin'));

$('#admin-logout')?.addEventListener('click', async event => {
  const control = event.currentTarget;
  control.disabled = true;
  try {
    await api('/api/admin/logout', {method:'POST'});
    location.assign('/admin');
  } catch (error) {
    const status = $('#admin-status');
    status.hidden = false;
    status.textContent = error.message;
    control.disabled = false;
  }
});

let messageCursor = null;
let messagesLoading = false;
async function loadMessages(reset) {
  if (messagesLoading) return;
  const status = $('#messages-status');
  const list = $('#messages-list');
  const more = $('#more-messages');
  messagesLoading = true;
  more.disabled = true;
  status.textContent = 'Loading messages…';
  try {
    const query = !reset && messageCursor ? '?cursor=' + encodeURIComponent(messageCursor) : '';
    const {messages, cursor} = await api('/api/messages' + query);
    if (reset) list.replaceChildren();
    for (const message of messages) {
      const card = element('article', '', 'message-card');
      const date = new Date(message.createdAt).toLocaleString(undefined, {dateStyle:'medium',timeStyle:'short'});
      card.append(element('h3', message.subject), element('p', message.name + ' · ' + message.email + ' · ' + date, 'muted'));
      card.append(element('p', message.message));
      list.append(card);
    }
    messageCursor = cursor;
    more.hidden = !cursor;
    status.textContent = list.children.length ? '' : 'No messages yet.';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    more.disabled = false;
    messagesLoading = false;
  }
}

const hero = $('.hero');
if (hero && matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  hero.addEventListener('pointermove', event => {
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--tilt-x', (0.5 - (event.clientY - bounds.top) / bounds.height) * 8 + 'deg');
    hero.style.setProperty('--tilt-y', ((event.clientX - bounds.left) / bounds.width - 0.5) * 11 + 'deg');
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--tilt-x');
    hero.style.removeProperty('--tilt-y');
  });
}

const softwareOrbit = $('.software-orbit');
const outerRing = $('.hero-orbit');
if (softwareOrbit && outerRing) {
  const ringLayer = element('div', '', 'hero-ring-layer');
  outerRing.before(ringLayer);
  for (const ring of document.querySelectorAll('.hero-orbit')) ringLayer.append(ring);
  softwareOrbit.remove();
  const orbitNames = ['3ds Max', 'After Effects', 'Photoshop', 'Maya', 'Illustrator', 'Substance Painter'];
  const tiles = orbitNames.map(name => {
    const tile = element('span', '', 'orbit-tile');
    showLogo(tile, appLogos[name], name === '3ds Max' ? '3ds' : name.slice(0, 2));
    outerRing.append(tile);
    return tile;
  });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let previousTime;
  let angle = 0;

  function drawOrbit() {
    const radiusX = outerRing.clientWidth / 2;
    const radiusY = outerRing.clientHeight / 2;
    tiles.forEach((tile, index) => {
      const position = angle + index * Math.PI * 2 / tiles.length;
      tile.style.transform = 'translate(-50%, -50%) translate(' +
        Math.cos(position) * radiusX + 'px, ' + Math.sin(position) * radiusY + 'px)';
    });
  }


  function animateOrbit(now) {
    if (previousTime !== undefined) angle += Math.min(now - previousTime, 40) * 0.00051;
    previousTime = now;
    drawOrbit();
    frame = requestAnimationFrame(animateOrbit);
  }

  function updateOrbit() {
    cancelAnimationFrame(frame);
    previousTime = undefined;
    drawOrbit();
    if (!reducedMotion.matches) frame = requestAnimationFrame(animateOrbit);
  }

  reducedMotion.addEventListener('change', updateOrbit);
  addEventListener('resize', drawOrbit, {passive:true});
  updateOrbit();
}

// Ring path and project interactions
