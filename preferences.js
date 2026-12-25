import { commands, commandId, breadcrumb, label } from './navigation.js';
import { sections, tiles, titles, standard } from './catalog.js';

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
  ...Object.fromEntries(standard.map(id=>[id,[titles[id],'Навигация',id]])),
  ...Object.fromEntries(tiles.map(([name,,,icon],i)=>['tile-'+i,[name,'Рабочий стол',icon]])),
  orderSettings:['Пункты нижнего меню','Сервис и настройки','panel','settings:order'],
  labelSettings:['Вид отображения подписей','Сервис и настройки','pencil','settings:labels'],
  cardSettings:['Настройки группы «Важные»','Сервис и настройки','pin','importantOptions'],
  appearance:['Настройки внешнего вида','Сервис и настройки','picture'],
  startPage:['Выбор начальной страницы','Сервис и настройки','home'],
  advanced:['Расширенные настройки','Сервис и настройки','tools'],
  help:['Справка','Сервис и настройки','help'],
  info:['О программе','Сервис и настройки','info'],
  signIn:['Войти на другом устройстве','Сервис и настройки','exit'],
  chatDesign:['Фронтенд + Дизайн + М...', 'Обсуждения','chat'],
  bot:['Ася (бот в помощь)','Обсуждения','user'],
  karpov:['Карпов Александр','Контакты','user'],
  darvish:['Дарвиш Басель','Контакты','user'],
  lakutin:['Лакутин Алексей','Контакты','user'],
  newTalk:['Новое обсуждение','Обсуждения','new-talk'],
  chatHistory:['История сообщений','Обсуждения','messages'],
  chatSettings:['Настройки обсуждений','Обсуждения','chat-settings'],
  contract:['Мои документы ГПХ за декабрь','Обсуждения'],
  project:['Мои документы по проекту','Обсуждения'],
  profileCard:['Карточка пользователя','Контакты'],
  documentCard:['Карточка документа','Документы'],
  videoCall:['Видеозвонок','Обсуждения'],
  task:[favorites.task,'Обсуждения'], contact:[favorites.contact,'Контакты']
};
export const favoriteName=(id,state)=>state?.names?.[id] || favorites[id] || objects[id]?.[0] || label(id);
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
  const removed=Array.isArray(saved?.removed)?saved.removed:[];
  for (const id of ids) if (!order.includes(id) && !removed.includes(id)) order.push(id);
  return {order,pinned:unique(saved?.pinned,id=>order.includes(id))};
}

function readPins(list) {
  const menu=[];
  for (const pin of Array.isArray(list)?list:[]) {
    if (typeof pin?.id==='string' && Object.hasOwn(commands,pin.id)
      && typeof pin.color==='string' && Object.hasOwn(colors,pin.color)
      && !menu.some(item=>item.id===pin.id)) {
      menu.push({id:pin.id,color:pin.color});
    }
  }
  return {menu};
}

const colorNames=Object.keys(colors);
const randomColor=()=>colorNames[Math.floor(Math.random()*colorNames.length)];
function readMenuFavorites(saved) {
  const state=readFavorites(saved,Object.keys(favorites));
  state.removed=Object.keys(favorites).filter(id=>!state.order.includes(id));
  state.names={};
  state.cardColors={};
  state.excluded=unique(saved?.excluded,id=>state.pinned.includes(id));
  for (const id of state.order) {
    const name=saved?.names?.[id];
    if (typeof name==='string' && name.trim()) state.names[id]=name.trim().slice(0,150);
  }
  for (const id of state.pinned) {
    const color=saved?.cardColors?.[id];
    state.cardColors[id]=typeof color==='string' && Object.hasOwn(colors,color)?color:randomColor();
  }
  return state;
}

export function removeFavorite(state,id) {
  state.order=state.order.filter(key=>key!==id);
  state.pinned=state.pinned.filter(key=>key!==id);
  state.excluded=state.excluded.filter(key=>key!==id);
  if (Object.hasOwn(favorites,id) && !state.removed.includes(id)) state.removed.push(id);
  delete state.names[id];
  delete state.cardColors[id];
}

export const importantIds=state=>state.pinned.filter(id=>!state.excluded.includes(id));
export const atLimit=(layout,count)=>layout==='limit' && count>=6;
export const displayed=(list,layout)=>layout==='limit'?list.slice(0,6):list;

// Булавка управляет порядком в избранном. Свайп позволяет скрыть карточку отдельно.
export function changeFavoritePin(state,id,layout,onlyCard=false) {
  if (!state.order.includes(id)) return false;
  const pinned=state.pinned.includes(id);
  const excluded=state.excluded.includes(id);
  if ((!pinned || (onlyCard && excluded)) && atLimit(layout,importantIds(state).length)) return false;
  state.excluded=state.excluded.filter(key=>key!==id);
  if (onlyCard && pinned) {
    if (!excluded) state.excluded.push(id);
  } else {
    toggleFavorite(state,id);
    if (pinned) delete state.cardColors[id];
    else state.cardColors[id]=randomColor();
  }
  return true;
}

export function favoritePath(id) {
  const command=favoriteCommand(id);
  return command?breadcrumb(command):favoriteSource(id);
}

export function loadPreferences() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Используем начальные значения. */ }
  const hidden = unique(saved?.hidden, id => Object.hasOwn(commands,id));
  const pins=readPins(saved?.pins?.menu);
  const layout=['four','six','limit'].includes(saved?.layout)?saved.layout:'four';
  const menuFavorites=readMenuFavorites(saved?.menuFavorites);
  const state={hidden,pins,layout,swipePin:saved?.swipePin===true,split:saved?.split!==false,searchIcons:saved?.searchIcons!==false,
    ...readFavorites(saved,['reports','email','task']),menuFavorites};
  // Сохраняем выданные при обновлении цвета до первого изменения пользователем.
  if (menuFavorites.pinned.some(id=>!saved?.menuFavorites?.cardColors?.[id])) savePreferences(state);
  return state;
}

export function savePreferences(state) {
  try {
    // Не перезаписываем архив прежнего эксперимента при смене действующих настроек.
    let legacy;
    try { legacy=JSON.parse(localStorage.getItem(key))?.combo; } catch { /* Поврежденное значение. */ }
    localStorage.setItem(key, JSON.stringify(legacy?{...state,combo:legacy}:state));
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
