import { commands, commandId, breadcrumb, label } from './navigation.js';
import { sections } from './catalog.js';

const key = 'navigation:1c:sections:v1';
export const colors = {
  Красный:'#ffe7e5', Оранжевый:'#fff4e5', Сиреневый:'#f6e5ff',
  Желтый:'#fffbe5', Розовый:'#ffe5f9', Зеленый:'#e5ffec',
  Синий:'#e5f2ff', Фиолетовый:'#e6e5ff', Голубой:'#e5f8ff'
};
export const favorites = {
  events:'Мои мероприятия', files:'Файлы', reports:'Мои отчеты', tasks:'Задачи мне', email:'Почта',
  task:'Чат по задаче 999666 (Настройка в МК навигации)', daily:'Ежедневный отчет',
  calendar:'Запись календаря', contact:'Овчаренко Евгений Викторович'
};
export const favoriteSources = {
  events:'Совместная работа', files:'Документы', reports:'Учет времени', tasks:'Главное',
  email:'Почта', task:'Обсуждения', daily:'Учет времени', calendar:'Совместная работа', contact:'Обсуждения'
};

// Сохраненные идентификаторы исходного избранного сопоставляем с точными путями.
const aliases = {
  events:'item-team-0-6', files:'item-docs-0-3', reports:'item-time-0-0',
  tasks:'item-main-0-1', email:'item-mail-0-0', daily:'item-time-1-0', calendar:'item-team-2-1'
};
export const objects = {
  contract:['Мои документы ГПХ за декабрь','Обсуждения'],
  project:['Мои документы по проекту','Обсуждения'],
  profileCard:['Карточка пользователя','Контакты'],
  documentCard:['Карточка документа','Документы'],
  videoCall:['Видеозвонок','Обсуждения'],
  task:[favorites.task,'Обсуждения'], contact:[favorites.contact,'Контакты']
};
export const favoriteName=id=>favorites[id] || objects[id]?.[0] || label(id);
export const favoriteSource=id=>favoriteSources[id] || objects[id]?.[1] || breadcrumb(id);
export const favoriteCommand=id=>aliases[id] || (commands[id] ? id : null);
export function hasFavorite(state,id) {
  return state.order.some(key=>key===id || favoriteCommand(key)===id);
}
export function addFavorite(state,id) {
  if (!(Object.hasOwn(commands,id)||Object.hasOwn(objects,id)) || hasFavorite(state,id)) return false;
  state.order.unshift(id);
  return true;
}

const unique = (values, valid) => [...new Set(Array.isArray(values) ? values.filter(value=>typeof value==='string' && valid(value)) : [])];

function readFavorites(saved,ids) {
  const valid = id => ids.includes(id) || Object.hasOwn(commands,id) || Object.hasOwn(objects,id);
  const order = unique(saved?.order,valid);
  for (const id of ids) if (!order.includes(id)) order.push(id);
  return {order,pinned:unique(saved?.pinned,id=>order.includes(id))};
}

// У трех сценариев отдельные списки. В комбо булавка и строка настроек
// используют один и тот же pinned, ручные карточки хранятся отдельно.
function readPins(list, excluded=[]) {
  const menu=[];
  for (const pin of Array.isArray(list)?list:[]) {
    if (typeof pin?.id==='string' && Object.hasOwn(commands,pin.id)
      && typeof pin.color==='string' && Object.hasOwn(colors,pin.color)
      && !excluded.includes(pin.id) && !menu.some(item=>item.id===pin.id)) {
      menu.push({id:pin.id,color:pin.color});
    }
  }
  return {menu};
}

function readCombo(saved) {
  const combo=readFavorites(saved,Object.keys(favorites));
  combo.pins=readPins(saved?.pins?.menu,combo.pinned.map(favoriteCommand));
  combo.cardColors={};
  for (const id of combo.pinned) {
    const color=saved?.cardColors?.[id];
    if (typeof color==='string' && Object.hasOwn(colors,color)) combo.cardColors[id]=color;
  }
  return combo;
}

export function favoritePath(id) {
  const command=favoriteCommand(id);
  return command?breadcrumb(command):favoriteSource(id);
}

export function comboFavorites(state,section='menu') {
  return state.combined.pinned.filter(id=>{
    const command=favoriteCommand(id);
    return !state.hidden.includes(command) && (section==='menu'||commands[command]?.section===section);
  });
}

export function toggleComboPin(combo,id) {
  if (!combo.order.includes(id)) return false;
  if (combo.pins.menu.some(pin=>pin.id===favoriteCommand(id))) return false;
  toggleFavorite(combo,id,true);
  if (!combo.pinned.includes(id)) delete combo.cardColors[id];
  return true;
}

export function loadPreferences() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Используем начальные значения. */ }
  const hidden = unique(saved?.hidden, id => Object.hasOwn(commands,id));
  const pins=readPins(saved?.pins?.menu);
  const combo=readCombo(saved?.combo);
  return {hidden, pins, combo, ...readFavorites(saved,['reports','email','task']),
    menuFavorites:readFavorites(saved?.menuFavorites,Object.keys(favorites))};
}

export function savePreferences(state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch { return false; }
}

export function groups(section) {
  return Object.entries(sections[section]).map(([name,items],index)=>({
    name, ids:items.map((_,i)=>commandId(section,index,i))
  }));
}

export function visiblePins(state, section) {
  return state.pins.menu.filter(pin=>!state.hidden.includes(pin.id)
    && (section==='menu'||commands[pin.id].section===section));
}

export function favoriteOrder({order,pinned}) {
  return [...pinned,...order.filter(id=>!pinned.includes(id))];
}

export function toggleFavorite(state,id,append=false) {
  if (state.pinned.includes(id)) state.pinned=state.pinned.filter(key=>key!==id);
  else if (append) state.pinned.push(id);
  else state.pinned.unshift(id);
}

export function reorderFavorites(state,order) {
  state.pinned = order.filter(id=>state.pinned.includes(id));
  state.order = order;
}
