import { commands, commandId } from './navigation.js';
import { sections, sectionIds } from './catalog.js';

const key = 'navigation:1c:sections:v1';
export const colors = {
  Красный:'#ffe7e5', Оранжевый:'#fff4e5', Сиреневый:'#f6e5ff',
  Желтый:'#fffbe5', Розовый:'#ffe5f9', Зеленый:'#e5ffec',
  Синий:'#e5f2ff', Фиолетовый:'#e6e5ff', Голубой:'#e5f8ff'
};
export const favorites = {
  reports:'Мои отчеты', email:'Почта', task:'Чат по задаче 999666 (Настройка в МК навигации)'
};

const unique = (values, valid) => [...new Set(Array.isArray(values) ? values.filter(value=>typeof value==='string' && valid(value)) : [])];

export function loadPreferences() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Используем начальные значения. */ }
  const hidden = unique(saved?.hidden, id => Object.hasOwn(commands,id));
  const pins = {};
  for (const section of sectionIds) {
    const list = saved?.pins?.[section];
    pins[section] = [];
    if (!Array.isArray(list)) continue;
    for (const pin of list) {
      if (typeof pin?.id==='string' && commands[pin.id]?.section === section
        && typeof pin.color==='string' && Object.hasOwn(colors,pin.color)
        && !pins[section].some(item=>item.id===pin.id)) {
        pins[section].push({id:pin.id,color:pin.color});
      }
    }
  }
  const valid = id => Object.hasOwn(favorites,id);
  const order = unique(saved?.order,valid);
  for (const id of Object.keys(favorites)) if (!order.includes(id)) order.push(id);
  return {hidden, pins, order, pinned:unique(saved?.pinned,valid)};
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

export function toggleFavorite(state,id) {
  state.pinned = state.pinned.includes(id) ? state.pinned.filter(key=>key!==id) : [id,...state.pinned];
}

export function reorderFavorites(state,order) {
  state.pinned = order.filter(id=>state.pinned.includes(id));
  state.order = order;
}
