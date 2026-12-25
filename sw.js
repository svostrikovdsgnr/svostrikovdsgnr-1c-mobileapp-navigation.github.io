// Область кэша ограничена этим проектом на GitHub Pages.
const prefix = 'navigation-' + self.registration.scope + '-';
const version = prefix + 'v13';
const shell = [
  './assets/pinned.svg','./assets/swipe-pin.svg','./assets/swipe-unpin.svg',
  './assets/remove-favorite.svg','./assets/move-up.svg','./assets/move-down.svg','./assets/no-color.svg',
  './assets/pie-chart.svg','./assets/color-selected.svg','./assets/search-other.svg',
  './', './index.html', './app.css', './app.js', './catalog.js', './navigation.js', './palette.js',
  './preferences.js', './ui.js', './section-ui.js', './panels.js',
  './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/roboto-latin-wght-normal.woff2', './fonts/roboto-cyrillic-wght-normal.woff2',
  ...[
    '1-8809', '1-8778', '1-8811', '1-8807', '1-8803', '1-8801', '1-8927', '1-8901', '1-8776',
    '1-8780', '1-8921', '1-8782', '1-8919', '1-8925', '1-8897', '1-8887', '1-8895', '1-8889',
    '1-8805', '1-8893', '1-8899', '1-8815', '1-8813', '1-8819', '1-8817', '1-8821', '1-8891',
    '1-8823', '1-8837', '1-8825', '1-8827', '1-8829', '1-8831', '1-8833', '1-8835', '1-8839',
    '1-8841', '1-8843', '1-8789', '1-8795', '1-8791', '1-8793', '1-8845', '1-8869', '1-8871',
    '1-8851', '1-8875', '1-8873', '1-8877', '1-8879', '1-8881', '1-8867', '1-8883', '1-8885',
    '1-8797', '1-8799', '1-8903', '1-8905', '1-8907', '1-8911', '1-8913', '1-8847', '1-8923',
    '1-8849', '1-8853', '1-8855', '1-8857', '1-8859', '1-8861', '1-8863', '1-8865', '1-8917',
    '1-8915', '1-8785', '1-8787', '1-8909', '1-8929', '1-8931', '1-8933', '1-8935', '1-8937',
    '1-8939', '1-8941', '276-381', '1-8459', '1-8482', '1-8469', '1-8477', '1-8484', '1-8461',
    '1-8480', '1-8456', '1-8474', '1-8487', '1-8463', '1-8467', '1-8465', '1-8472', '1-8382',
    '1-8390', '1-8393', '1-8386', '1-8376', '1-8378', '1-8380', '1-8384', '1-8388', '277-3',
    '1-8352', '1-8354', '1-8357', '1-8360', '1-8371', '1-8365', '1-8363', '1-8367', '1-8369',
    '1-8373', '277-5', '1-8413', '1-8411', '1-8445', '1-8443', '1-8399', '1-8401', '1-8417',
    '1-8419', '1-8453', '1-8451', '1-8403', '1-8405', '1-8433', '1-8431', '1-8429', '1-8435',
    '1-8439', '1-8437', '1-8441', '1-8407', '1-8409', '1-8425', '1-8427', '1-8423', '1-8397',
    '1-8447', '1-8449', '1-8415', '1-8421'
  ].map(id => './assets/palette/' + id + '.svg'),
  ...[
    "absent.svg",
    "add-circle.svg",
    "alert.svg",
    "anonymous.svg",
    "asya.png",
    "back.svg",
    "box.svg",
    "brush.svg",
    "building.svg",
    "busy.svg",
    "calendar.svg",
    "cart.svg",
    "cassette.svg",
    "chat-active.svg",
    "chat-search.svg",
    "chat.svg",
    "check-disabled.svg",
    "check-on.svg",
    "check.svg",
    "clear-dim.svg",
    "clear.svg",
    "clip.svg",
    "close.svg",
    "control.svg",
    "darvish.png",
    "docs.svg",
    "dots.svg",
    "down.svg",
    "edit.svg",
    "exit.svg",
    "fab.svg",
    "filter.svg",
    "find.svg",
    "folder.svg",
    "forum.svg",
    "gear.svg",
    "group.svg",
    "handle.svg",
    "help.svg",
    "home.svg",
    "info.svg",
    "karpov.png",
    "magnifier.svg",
    "mail.svg",
    "main.svg",
    "medical.svg",
    "menu-active.svg",
    "menu.svg",
    "more-active.svg",
    "new-mail.svg",
    "new.svg",
    "online.svg",
    "options.svg",
    "order-alert.svg",
    "order-chat.svg",
    "order-create.svg",
    "order-home.svg",
    "order-mail.svg",
    "order-menu.svg",
    "order-search.svg",
    "order-study.svg",
    "order-team.svg",
    "order-windows.svg",
    "outgoing.svg",
    "panel.svg",
    "pencil.svg",
    "people.svg",
    "picture.svg",
    "plus.svg",
    "profile.png",
    "radio-on.svg",
    "radio.svg",
    "read.svg",
    "right.svg",
    "school.svg",
    "search.svg",
    "selected-team.svg",
    "service.svg",
    "small-down.svg",
    "star.svg",
    "stats.svg",
    "study.svg",
    "tab-alert.svg",
    "tab-chat.svg",
    "tab-create.svg",
    "tab-home.svg",
    "tab-info.svg",
    "tab-mail.svg",
    "tab-menu.svg",
    "tab-more.svg",
    "tab-search.svg",
    "tab-study.svg",
    "tab-team.svg",
    "tasks.svg",
    "team.svg",
    "time.svg",
    "today.svg",
    "tools.svg",
    "user.svg",
    "window-count.svg",
    "window-disabled.svg",
    "pin.svg",
    "eye.svg",
    "visible.svg",
    "hidden.svg",
    "sort.svg",
    "edit-pin.svg",
    "trash.svg",
    "close-window.svg",
    "pin-tilt.svg",
    "sort-active.svg",
    "clear-alerts.svg",
    "new-talk.svg",
    "call.svg",
    "messages.svg",
    "chat-settings.svg",
    "account-info.svg",
    "account-status.svg",
    "sign-out.svg",
    "account.png",
    "important-add.svg",
    "important-edit.svg",
    "switch-on.svg",
    "check-fixed.svg",
    "order-more.svg",
    "more-switch.svg",
    "custom-edit.svg",
    "windows.svg"
  ].map(name => './assets/' + name)
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    // Загружаем библиотеку порциями, чтобы не занимать все соединения при установке.
    for (let i=0; i<shell.length; i+=16) {
      await cache.addAll(shell.slice(i,i+16).map(path =>
        new Request(new URL(path, self.registration.scope), {cache:'reload'})));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const match = await cache.match(request, {ignoreSearch:true});
    return match || fetch(request);
  })());
});
