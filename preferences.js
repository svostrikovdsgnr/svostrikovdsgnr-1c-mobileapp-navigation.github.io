import { commands, commandId } from './navigation.js';
import { sections, sectionIds } from './catalog.js';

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

const unique = (values, valid) => [...new Set(Array.isArray(values) ? values.filter(value=>typeof value==='string' && valid(value)) : [])];

function readFavorites(saved,ids) {
  const valid = id => ids.includes(id);
  const order = unique(saved?.order,valid);
  for (const id of ids) if (!order.includes(id)) order.push(id);
  return {order,pinned:unique(saved?.pinned,valid)};
}

export function loadPreferences() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Используем начальные значения. */ }
  const hidden = unique(saved?.hidden, id => Object.hasOwn(commands,id));
  const pins = {};
  // У общего меню свой порядок карточек, в нем доступны команды любого раздела.
  for (const section of [...sectionIds,'menu']) {
    const list = saved?.pins?.[section];
    pins[section] = [];
    if (!Array.isArray(list)) continue;
    for (const pin of list) {
      if (typeof pin?.id==='string' && Object.hasOwn(commands,pin.id)
        && (section==='menu' || commands[pin.id].section===section)
        && typeof pin.color==='string' && Object.hasOwn(colors,pin.color)
        && !pins[section].some(item=>item.id===pin.id)) {
        pins[section].push({id:pin.id,color:pin.color});
      }
    }
  }
  // Сохраняем прежний набор и порядок для первого сценария.
  return {hidden, pins, ...readFavorites(saved,['reports','email','task']),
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
  return state.pins[section].filter(pin=>!state.hidden.includes(pin.id));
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
