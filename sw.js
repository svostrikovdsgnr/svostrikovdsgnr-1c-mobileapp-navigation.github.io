// Область кэша ограничена этим проектом на GitHub Pages.
const prefix = 'navigation-' + self.registration.scope + '-';
const version = prefix + 'v2';
const shell = [
  './', './index.html', './app.css', './app.js', './catalog.js', './navigation.js',
  './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/roboto-latin-wght-normal.woff2', './fonts/roboto-cyrillic-wght-normal.woff2',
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
    "windows.svg"
  ].map(name => './assets/' + name)
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(shell.map(path => new Request(new URL(path, self.registration.scope), {cache:'reload'})));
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
