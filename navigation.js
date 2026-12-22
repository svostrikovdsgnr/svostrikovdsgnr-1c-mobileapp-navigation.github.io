import { defaults, sections, sectionIds, standard, titles } from './catalog.js';
import { iconChoices, legacyIcons } from './palette.js';

const storageKey = 'navigation:1c:v1';
export const commands = {};
for (const section of sectionIds) {
  Object.entries(sections[section]).forEach(([group, names], groupIndex) => {
    names.forEach((name, index) => {
      commands[commandId(section, groupIndex, index)] = { section, group, name };
    });
  });
}
export function commandId(section, groupIndex, index) {
  // В v3 на позиции 14 начинались сохраненные команды от «Бронирование помещений».
  // Новая строка в середине списка не должна менять их идентификаторы в нижнем меню.
  if (section==='main' && groupIndex===0 && index>=14) {
    if (index===14) return 'item-main-video';
    index--;
  }
  return `item-${section}-${groupIndex}-${index}`;
}
export const label = id => commands[id]?.name ?? titles[id];
export const matches = (a, b) => a.join() === b.join();
export const normalize = value => value.toLowerCase().replaceAll('ё', 'е');
export const contains = (name, q) => normalize(name).includes(normalize(q.trim()));
// В обычном режиме «Еще» не входит в сохраненный список и всегда идет последним.
// Явный идентификатор в списке означает, что пользователь управляет его позицией.
export const tabOrder = ids => ids.includes('more') ? ids : [...ids,'more'];
export const allowed = ids => ids.length >= 1 && tabOrder(ids).length <= 5 && new Set(ids).size === ids.length;

export function toggleMore(ids) {
  if (!ids.includes('more')) return tabOrder(ids);
  return ids.length===1 ? ['menu'] : ids.filter(id=>id!=='more');
}

function replaceTab(ids, original, replacement) {
  if (replacement) return ids.map(id=>id===original ? replacement : id);
  const rest=ids.filter(id=>id!==original);
  return rest.length ? rest : ['menu'];
}

// Сохраняем правку команды сразу, не применяя остальные изменения порядка.
export function editCustom(settings, draft, original, entry) {
  const index=settings.custom.findIndex(item=>item.id===original);
  if (index<0) return draft;
  if (entry) {
    if (!Object.hasOwn(commands,entry.id) ||
        settings.custom.some(item=>item.id===entry.id && item.id!==original)) return draft;
    settings.custom[index]=entry;
  } else settings.custom.splice(index,1);
  settings.tabs=replaceTab(settings.tabs,original,entry?.id);
  return replaceTab(draft,original,entry?.id);
}

export function loadSettings() {
  const settings = { tabs: tabOrder(defaults), labels: true, custom: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return settings;
    const known = new Set([...standard,'more']);
    for (const entry of saved.custom ?? []) {
      if (!entry || typeof entry.id !== 'string') continue;
      const icon = Object.hasOwn(legacyIcons,entry.icon) ? legacyIcons[entry.icon] : entry.icon;
      if (Object.hasOwn(commands, entry.id) && !known.has(entry.id) &&
          (!icon || (typeof icon === 'string' && Object.hasOwn(iconChoices, icon)))) {
        known.add(entry.id);
        settings.custom.push({id:entry.id,icon});
      }
    }
    if (Array.isArray(saved.tabs) && allowed(saved.tabs) && saved.tabs.every(id => known.has(id))) {
      // До v10 отсутствие more было значением по умолчанию.
      settings.tabs = saved.showMore === false ? saved.tabs : tabOrder(saved.tabs);
    }
    settings.labels = saved.labels !== false;
  } catch { /* Хранилище недоступно или содержит устаревшие данные. */ }
  return settings;
}
export function saveSettings(settings) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({...settings, showMore:settings.tabs.includes("more")}));
    return true;
  } catch { return false; }
}
export function toggle(tabs, id) {
  if (id==='more') return tabs;
  const next = tabs.filter(other => other !== id);
  if (!tabs.includes(id)) {
    // По умолчанию оставляем «Еще» последней, сохраняя ручную перестановку.
    const index = tabs.at(-1)==='more' ? tabs.length-1 : tabs.length;
    next.splice(index,0,id);
  }
  return allowed(next) ? next : tabs;
}
export function move(tabs, from, to) {
  if (to < 0 || to >= tabs.length || from === to) return tabs;
  const next = [...tabs];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
// Поиск по всем разделам, включая вынесенные в нижнее меню.
export function searchMenu(query, hidden=[]) {
  const q = query.trim();
  if (!q) return [];
  return sectionIds.map(section => ({
    section,
    titleMatch: contains(label(section), q),
    items: Object.keys(commands).filter(id =>
      commands[id].section === section && !hidden.includes(id) && contains(commands[id].name, q))
  })).filter(result => result.titleMatch || result.items.length);
}
export function remainingSections(tabs) {
  return sectionIds.filter(id => !tabs.includes(id));
}
export function overflow(tabs) {
  const items = tabs.includes('menu') ? [] : ['menu'];
  const hidden = defaults.slice(1).filter(id => !tabs.includes(id));
  const actions = items.length
    ? ['windows', ...hidden, 'history', 'star', 'people']
    : [...hidden, 'windows', 'star', 'history', 'people'];
  // В сгруппированном меню разделы остаются доступны и без собственных вкладок.
  return [items, actions, ['service', 'exit'], ['profile']]
    .map(group => group.filter(id => !tabs.includes(id))).filter(group => group.length);
}


export function breadcrumb(id) {
  const {group,section}=commands[id];
  return group+' / '+label(section);
}

// До ввода запроса каталог команд не показываем. Идентификатор учитывает весь путь.
export function matchingCommands(query, excluded=[]) {
  const q=query.trim();
  if (!q) return [];
  const skip=new Set(excluded);
  return Object.keys(commands).filter(id=>!skip.has(id) && contains(label(id),q));
}
