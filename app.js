import { createSession, rememberQuery, rememberVisit, tallPanel, panelRows, sectionResults,
  accountPanel, discussionPanel, confirmClear, commandIcon } from './panels.js';
import { escapeText, searchBar, highlight, join, img, action, tool, placeholderTool, close, back, rule, text, card, header, row, group, primary, picker, empty, gripButton } from './ui.js';
import { sections, titles, standard, defaults, tiles } from './catalog.js';
import { searchIcons, iconChoices } from './palette.js';
import { loadSettings, saveSettings, toggle, toggleMore, tabOrder, editCustom, move, label, commands, remainingSections,
  overflow, matchingCommands, breadcrumb, contains, matches, allowed } from './navigation.js';

import { loadPreferences, savePreferences, visiblePins, groups, favoriteName, objects, colors, changeFavoritePin, removeFavorite, atLimit, importantIds, addFavorite, favoriteOrder,
  toggleFavorite, reorderFavorites } from './preferences.js';
import { swatch, important, menuImportant, menuPinsTitle, sectionTitle, sectionBody, sectionHeader, sectionFooter,
  sectionSheet, pickerContent, isCommandPicker, deleteDialog } from './section-ui.js';

let session=createSession();
const panels=['search','history','alert'];
const preferences = loadPreferences();
let pinMode;
const byFavorites = () => pinMode==='favorites';
const favoriteState = () => byFavorites()?preferences.menuFavorites:preferences;
const favoriteTitle = id => favoriteName(id,favoriteState());
const limitMessage = () => flash('Максимальное количество важных пунктов — 6');
function showModes() {
  pinMode=undefined;
  windows.clear();
  layers=[];
  stack=[];
  document.title='Вариант закрепления';
  app.innerHTML=`<main class="mode-picker">
    <h1>Вариант закрепления</h1>
    ${primary('mode:general','Закрепление через отдельные настройки')}
    ${primary('mode:favorites','Закрепление через избранное')}
  </main>`;
  resize();
}
function persist() {
  if (!savePreferences(preferences)) flash('Настройки действуют до закрытия страницы');
}
const sectionPages=['pins','visibility','visibilityEdit','pinEdit','pinOrder'];

// Окна живут до закрытия страницы. Храним сам экран, включая поиск и прокрутку.
const windows = new Map();
const windowKey = page => page.key==='list' ? 'list-'+page.title : page.key;
function rememberWindow(page) {
  if (isSettings(page.key) || ['home','more','menu','search'].includes(page.key)) return;
  // Раздел, из которого открыли форму, остается в стеке для возврата.
  // В шторке достаточно самой формы.
  const parent=stack.at(-2);
  if (page.key==='list' && sections[parent?.key]) windows.delete(windowKey(parent));
  const id=windowKey(page);
  windows.delete(id);
  windows.set(id,page);
}
function windowRows() {
  const rows=join([...windows.values()].reverse(),(page,index)=>{
    const title=page.title || label(page.key);
    return `<div class="window-row">${row('resume:'+index,title)}${tool('close-window','Закрыть '+title,'closeWindow:'+index)}</div>`;
  });
  return rows+row('open:home',titles.home,'home');
}
function selectWindow(index,remove) {
  const page=[...windows.values()].reverse()[index];
  if (remove) {
    windows.delete(windowKey(page));
    stack=stack.filter(item=>windowKey(item)!==windowKey(page));
  } else {
    stack=[stack[0],{...page,nested:false,returnTo:undefined}];
    layers=[];
  }
  render();
}

function swipeRow(content,actions,wide=false,leading='') {
  if (!actions && !leading) return content;
  const left=leading?`<div class="swipe-actions leading">${leading}</div>`:'';
  const right=actions?`<div class="swipe-actions trailing">${actions}</div>`:'';
  return `<div class="swipe${wide?' wide-actions':''}">${left}${right}
    <div class="swipe-content">${content}</div></div>`;
}
function customSwipe(content,id) {
  return swipeRow(content,action('editCustom:'+id,'Редактировать')+action('askRemove:'+id,'Удалить','remove'),true);
}
function favoriteRows(layer) {
  const state=favoriteState();
  const rows=join(favoriteOrder(state).filter(id=>contains(favoriteTitle(id),layer.q)), id=>{
    const pinned=state.pinned.includes(id);
    const name=escapeText(favoriteTitle(id)).replaceAll('"','&quot;');
    const attrs=`aria-label="${pinned?'Открепить':'Закрепить'} ${name}" aria-pressed="${pinned}"`;
    const glyph=img(pinned?'pinned':'pin-tilt','small');
    const pin=preferences.swipePin?`<span class="pin-tool" role="img" aria-label="${pinned?'Закреплено':'Не закреплено'}">${glyph}</span>`
      :action('favoritePin:'+id,glyph,'pin-tool',attrs);
    const leading=preferences.swipePin?action('favoritePin:'+id,img(pinned?'swipe-unpin':'swipe-pin'),'',attrs):'';
    const status=byFavorites() && pinned ? (state.excluded.includes(id)?img('no-color','small'):swatch(state.cardColors[id])):'';
    const item=`<div class="option" data-item="${id}">${pin}${row('favorite:'+id,highlight(favoriteTitle(id),layer.q))}${layer.sorting?gripButton(id,name):status}</div>`;
    return layer.sorting?item:swipeRow(item,byFavorites()?action('favoriteMore:'+id,'Еще'):'',false,leading);
  });
  return rows || empty;
}

function favoriteActions({id}) {
  const state=favoriteState();
  const pinned=state.pinned.includes(id);
  const included=pinned && !state.excluded.includes(id);
  const list=pinned?state.pinned:state.order.filter(key=>!state.pinned.includes(key));
  const pos=list.indexOf(id);
  const moveButton=(dir,title,disabled)=>action('moveFavorite:'+dir,img('move-'+dir,'small')+text(title),'row',disabled?'disabled':'');
  return header('Еще')+row('findFavorite','Искать везде «'+escapeText(favoriteTitle(id))+'»')+rule+
    moveButton('up','Переместить вверх',pos===0)+moveButton('down','Переместить вниз',pos===list.length-1)+rule+
    (included?action('favoriteColor',swatch(state.cardColors[id])+text('Изменить цвет'),'row'):'')+
    (pinned?row('favoriteCard',included?'Убрать из «Важные»':'Добавить в «Важные»',included?'no-color':'add-circle')+rule:'')+
    row('renameFavorite','Изменить представление','custom-edit')+row('removeFavorite','Удалить из избранного','remove-favorite');
}
function renameDialog() {
  return `<div class="shade center"><div role="dialog" aria-modal="true" aria-label="Изменить представление" class="dialog rename">
    <h2>Изменить представление</h2><input type="text" maxlength="150" aria-label="Представление" autocomplete="off">
    ${primary('saveName','Сохранить')}${primary('back','Отмена',true,'secondary')}</div></div>`;
}
function favoriteSheet(layer) {
  const add=byFavorites()?tool('plus','Добавить в избранное','favoriteSearch'):'';
  const sort=tool(layer.sorting?'sort-active':'sort','Настроить порядок','favoriteSort');
  return `<div class="shade"><div class="sheet star" role="dialog" aria-modal="true" aria-label="${titles.star}">
    ${header(titles.star,layer.direct?close():back(),add+sort)}${searchBar('Поиск по избранному')}
    <div class="sheet-body">${favoriteRows(layer)}</div></div></div>`;
}
function sortable() {
  const layer=layers.find(item=>item.key==='star');
  return layer ? {draft:favoriteOrder(favoriteState()).filter(id=>contains(favoriteTitle(id),layer.q))} : current();
}

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const settings = loadSettings();
let stack = [];
let layers = [];
let timer;
const current = () => stack.at(-1);
const top = () => layers.at(-1);
const isSettings = key => ['order','labels','add','custom',...sectionPages].includes(key);
const icons = { history: 'time', search: 'find' };
const titlesByScreen = {
  labels: 'Вид отображения подписей', order: 'Пункты нижнего меню',
  custom: 'Добавленные пункты',
  add: 'Добавить пункт в нижнее меню'
};
const genericIcon = (id, custom = settings.custom.find(item => item.id === id)?.icon) =>
  custom || (commands[id]?.group === 'Создать' ? 'tab-create' :
    label(id)==='Почта' ? 'mail' : 'square');

function symbol(name, context, active=false) {
  if (name === 'square') return '<span class="square"></span>';
  if (name === 'profile') return img('profile','avatar');
  if (context === 'tab') {
    if (active && ['menu','more','chat'].includes(name)) return img(name+'-active');
    if (['menu','more','chat','alert','search','mail','home','team','info'].includes(name)) name='tab-'+name;
    else if (name === 'school') name='tab-study';
    else name = icons[name] || name;
    return `<span class="tab-icon">${img(name)}</span>`;
  }
  if (context === 'order') {
    if (['menu','search','chat','alert','mail','home','windows'].includes(name)) name='order-'+name;
    else if (name === 'team') name='selected-team';
    else if (name === 'school') name='order-study';
  } else if (name === 'school') name='study';
  else if (name === 'tab-create') name='order-create';
  return img(icons[name] || name, 'small');
}

function tabs(active, labels=settings.labels, preview=false) {
  return `<nav aria-label="Нижнее меню" class="${labels?'':'compact'} ${preview?'preview':''}">` +
    join(tabOrder(settings.tabs), id => {
      const selected = id === active;
      const contents = symbol(commands[id] ? genericIcon(id) : id,'tab',selected)
        + (labels ? `<span class="caption">${label(id)}</span>` : '');
      return preview ? `<span class="tab">${contents}</span>` :
        action('open:'+id,contents,'tab'+(selected?' active':''),`aria-label="${label(id)}" ${selected?'aria-current="page"':''}`);
    }) + '</nav>';
}

const highlighted=(name,query=current().q)=>highlight(name,query);

function desktop() {
  return `<div class="tiles">${join(tiles, ([title,caption,count,icon,tone]) =>
    action('list:'+title,`<span>${title}<span class="count">${caption}: <b class="${tone||''}">${count}</b></span></span>${img(icon)}`,'tile'))}</div>`;
}
function reports() {
  return `<div class="report-tools">${tool('filter','Отборы','demo')}${tool('options','Еще','demo')}</div>` +
    `<div class="reports">${Array.from({length:10},()=>card(`
      <div><small>Дата</small>28.09.2026</div><div><small>Всего часов</small>08:20</div>
      <div><small>Тип</small>Ежедневный отчет</div><div><small>День недели</small>Пятница</div>
      <div><small>Рабочих часов</small><span class="badge">08:00</span></div>`)).join('')}</div>`;
}
function sectionRows(id,q) {
  return join(groups(id),({name,ids})=>{
    const visible=ids.filter(key=>!preferences.hidden.includes(key));
    const rows=join(visible,(key,i)=>contains(label(key),q)||contains(name,q)
      ? action('command:'+key,text(highlight(label(key),q)),'row section-item'+(i===0?' priority':'')):'');
    return rows && group(highlight(name,q),rows);
  });
}
function menuCards(section='menu') {
  const scope=preferences.split?section:'menu';
  return byFavorites()
    ? menuImportant(favoriteState(),scope,preferences.hidden,preferences.layout)
    : important(preferences,scope);
}
function sectionMenu(sheet=false, query=current().q) {
  if (query?.trim()) return sectionResults(query,preferences.hidden);
  const ids = remainingSections(settings.tabs);
  if ((sheet || settings.tabs.includes('more')) && !settings.tabs.includes('home')) ids.unshift('home');
  const cards=sheet?menuCards()+rule:'';
  return cards + join(ids, id=>row('open:'+id,label(id),id,!sheet));
}
function more(q) {
  if (q.trim()) return sectionMenu();
  const cards=settings.tabs.includes('menu')?'':menuCards()+rule;
  return cards + overflow(settings.tabs).map(ids => join(ids, id => {
    if (id === 'windows' && !matches(tabOrder(settings.tabs),tabOrder(defaults))) {
      return action('open:windows','<span class="number">'+img('window-count')+(windows.size+1)+'</span>'+text(label(id)),'row');
    }
    return row('open:'+id,label(id),icons[id] || id, ['menu','people','service'].includes(id));
  })).join(rule);
}
function discussions(q) {
  const chats = [
    ['group','Фронтенд + Дизайн + М...'], ['karpov','Карпов Александр','online'],
    ['asya','Ася (бот в помощь)'], ['darvish','Дарвиш Басель','busy'], ['anonymous','Лакутин Алексей']
  ];
  return join(chats, ([avatar,name,status],i)=>contains(name,q) ? action('list:'+name,
    `<span class="face">${img(avatar,'avatar')}${status?img(status,'status'):''}</span>
     ${text(highlighted(name))}${i<2 ? img('read'):''}`, 'row discussion'):'');
}
const withPath=(title,path)=>text(title+'<small>'+path+'</small>');
const resultGroup=(title,rows)=>rows?group(title,rows):'';
function addResult(id,q) {
  const icon=preferences.searchIcons?img(commandIcon(id),'small'):'';
  const path=commands[id].group===label(commands[id].section)?commands[id].group:breadcrumb(id);
  return action('new:'+id,icon+withPath(highlight(label(id),q),path)+img('important-add','small'),'row detail result');
}

function orderRows(page) {
  const selected=page.draft;
  const q=page.q?.trim() || '';
  const custom=settings.custom.map(item=>item.id);
  const available=id=>!selected.includes(id) && contains(label(id),q);
  const renderItem = id => {
    const checked = selected.includes(id);
    const locked = checked ? id==='more' || selected.length===1 : tabOrder(selected).length===5;
    const check = img(id==='more'?'check-fixed':checked?'check-on':locked?'check-disabled':'check');
    const icon = commands[id] ? genericIcon(id) : id;
    let glyph = id==='more'?img('order-more'):symbol(icon,checked?'order':'row');
    if (!checked && id==='windows') glyph=`<span class="number">${img(locked?'window-disabled':'window-count')}${windows.size+1}</span>`;
    if (!checked && id==='team' && locked) glyph=img('order-team','small');
    const detail=!checked && commands[id];
    const title=highlight(label(id),q);
    const caption=detail?withPath(title,breadcrumb(id)):text(title);
    const choice = action('toggle:'+id,check+`<span class="glyph">${glyph}</span>`+caption,detail?'choice detail':'choice',
      `role="checkbox" aria-checked="${checked}" aria-label="${label(id)}" ${locked?'disabled':''}`);
    const grip = checked ? gripButton(id,label(id)):'';
    const item=`<div class="option" data-item="${id}">${choice}${grip}</div>`;
    return commands[id]?customSwipe(item,id):item;
  };
  const results=[
    resultGroup('Добавленные мной',join(custom.filter(available),renderItem)),
    resultGroup('Доступные по умолчанию',join(standard.filter(available),renderItem)),
    resultGroup('Другие пункты навигации',join(matchingCommands(q,custom),
      id=>addResult(id,q)))
  ].filter(Boolean).join(rule);
  const hint=selected.includes('more')?'Выберите от 1 до 5 пунктов':'Выберите от 1 до 4 пунктов';
  return `<h2>${hint}</h2><div class="chosen">${join(selected,renderItem)}</div>
    ${rule}<div class="available" role="region" aria-label="Доступные пункты">${results || (selected.some(id=>contains(label(id),q))?'':empty)}</div>`;
}
function labelOptions(page) {
  return `<h2>Вы можете настроить отображение подписей у нижнего меню приложения</h2>` +
    join([true,false], on => {
      const selected = on === page.draft;
      return action('labels:'+on,`<span class="radio-line">${img(selected?'radio-on':'radio')}
        <span>${on?'С подписями':'Без подписей'}<span class="description">${on?'Для упрощенного считывания пунктов':'Для более компактного нижнего меню'}</span></span></span>
        ${tabs(null,on,true)}`,'card radio-card',`role="radio" aria-checked="${selected}"`);
    });
}
function customItems() {
  if (!settings.custom.length) return '<p class="empty">Добавленных пунктов пока нет</p>';
  return join(settings.custom,({id})=>customSwipe(action('editCustom:'+id,
    symbol(genericIcon(id),'row')+withPath(label(id),breadcrumb(id))+img('edit-pin'),'row detail'),id));
}
function switchRow(act,title,enabled,icon) {
  const control=enabled?img('switch-on'):'<span class="switch-off"></span>';
  return action(act,(icon?img(icon,'small'):'')+text(title)+control,'row',
    `role="switch" aria-checked="${enabled}" aria-label="${title}"`);
}
function orderOptions() {
  return header('Еще')+row('custom','Редактировать добавленные пункты','custom-edit')+
    switchRow('toggleMore','Пункт ЕЩЕ',current().draft.includes('more'),'more-switch')+
    switchRow('toggleIcons','Иконки при поиске',preferences.searchIcons,'more-switch');
}
function lowerSettings() {
  return row('settings:order',titlesByScreen.order,'panel')+row('settings:labels',titlesByScreen.labels,'pencil');
}
function importantOptions() {
  return header('Настройки группы «Важные»',back())+
    switchRow('toggleSplit','Разделять в разделах',preferences.split)+
    join([['four','4шт + Карусель'],['six','6шт + Карусель'],['limit','6шт Максимум']],
      ([key,name])=>switchRow('layout:'+key,name,preferences.layout===key));
}
function confirmRemoval() {
  return `<div class="shade center"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Удаление пункта">
    <h2>Удаление пункта</h2><p>Удалить «${label(top().id || current().original)}» из добавленных пунктов и нижнего меню?</p>
    ${primary('removeCustom','Удалить')}${primary('back','Отмена',true,'secondary')}</div></div>`;
}
function addForm(page) {
  const { id, icon } = page;
  return picker('Пункт панели нижнего меню','pick',id && label(id)+' / '+label(commands[id].section),'Выберите пункт') +
    picker('Иконка для пункта','icons',iconChoices[icon],'Выберите иконку',icon?symbol(icon,'row'):'') +
    `<h2>Предпросмотр</h2><p>Можно выбрать иконку или оставить стандартную</p>` +
    card(`<div class="sample">${symbol(genericIcon(id,icon),'tab')}<span>${label(id)||'Название пункта'}</span></div>`);
}
function footer(page) {
  if (sectionPages.includes(page.key)) return sectionFooter(page,preferences);
  if (page.key==='order') {
    return primary('apply','Применить',allowed(page.draft) && !matches(page.draft,settings.tabs)) +
      primary('reset','Сбросить до настроек по-умолчанию', !matches(settings.tabs,tabOrder(defaults)) || settings.custom.length>0, 'secondary');
  }
  if (page.key==='labels') return primary('apply','Применить',page.draft!==settings.labels);
  if (page.key==='add' && page.original) {
    const prev=settings.custom.find(item=>item.id===page.original);
    const changed=prev.id!==page.id || (prev.icon||'')!==page.icon;
    return primary('saveCustom','Сохранить',changed) +
      primary('deleteCustom',img('trash')+'Удалить',true,'danger');
  }
  if (page.key==='add') return primary('add','Добавить',!!page.id);
  return '';
}

function sheetContent(layer) {
  const heading = (title,first=false) => header(title,first?close():back());
  switch (layer.key) {
    case 'windows': return heading(titles.windows,layer.direct)+windowRows();
    case 'orderOptions': return orderOptions();
    case 'quick': return header('Настройки нижнего меню')+lowerSettings();
    case 'importantOptions': return importantOptions();
    case 'favoriteMore': return favoriteActions(layer);
    case 'favoriteColor': return header('Цвет фона карточки',back())+
      join(Object.keys(colors),color=>action('setColor:'+color,swatch(color)+text(color)+
        (favoriteState().cardColors[layer.id]===color?img('color-selected'):'') ,'row'));
    case 'service': return heading(titles.service) +
      row('list:Настройки внешнего вида','Настройки внешнего вида','picture') +
      row('list:Выбор начальной страницы','Выбор начальной страницы','home') +
      row('list:Расширенные настройки','Расширенные настройки','tools') +
      lowerSettings()+
      (!byFavorites()?row('menuPins',menuPinsTitle,'pin'):'') +
      row('modes','Вариант закрепления','pin',true) + rule +
      row('list:Справка','Справка','help') + rule +
      row('list:О программе','О программе','info') + rule +
      row('list:Войти на другом устройстве','Войти на другом устройстве','exit')+rule+
      row('importantOptions','Настройки группы «Важные»',null,true)+
      switchRow('toggleSwipePin','Закреплять свайпом в Избранном',preferences.swipePin);
    case 'people': return discussionPanel(layer.direct);
    case 'profile': return accountPanel(session);
    case 'position': return heading('Переместить пункт',true) +
      join(sortable().draft,(_,i)=>row('position:'+i,'На позицию '+(i+1)));
    default: return sectionSheet(layer,current(),preferences);
  }
}
function iconButtons(layer) {
  const choices=searchIcons(layer.q);
  if (!choices.length) return empty;
  return `<div class="palette">${join(choices,id=>
    action('icon:'+id,img(id),'card',`aria-pressed="${layer.icon===id}" aria-label="${iconChoices[id]}"`))}</div>`;
}
function iconSheet(layer) {
  return `<div class="shade picker"><div class="sheet icons ${layer.expanded?'expanded':''}" role="dialog" aria-modal="true" aria-label="Выберите иконку для раздела">
    <div class="sheet-head">
      ${action('expand','<span></span>','pull',`aria-expanded="${!!layer.expanded}" aria-label="${layer.expanded?'Свернуть':'Развернуть на весь экран'}"`)}
      ${header('Выберите иконку для раздела')}
    </div>
    ${searchBar('Поиск')}
    <div class="sheet-body">${iconButtons(layer)}</div>
    <footer>${primary('choose','Выбрать',!!layer.icon)}</footer>
  </div></div>`;
}
function overlay(layer) {
  if (panels.includes(layer.key)) return tallPanel(layer,session,preferences.hidden,panelRows(layer,session,preferences.hidden,favoriteState()));
  if (layer.key==='clearAlerts') return confirmClear();
  if (layer.key==='star') return favoriteSheet(layer);
  if (layer.key==='renameFavorite') return renameDialog();
  if (layer.key==='deleteCustom') return confirmRemoval();
  if (layer.key==='pinDelete') return deleteDialog();
  if (layer.key==='menu') {
    return `<div class="shade with-tabs"><div role="dialog" aria-modal="true" aria-label="Меню" class="sheet menu ${layer.expanded?'expanded':''}">
      ${searchBar('Поиск по разделам',true,false,'chat-search')}
      <div class="sheet-body">${sectionMenu(true,layer.q) || empty}</div>${tabs('menu')}</div></div>`;
  }
  if (layer.key==='icons') return iconSheet(layer);
  if (isCommandPicker(layer.key)) return `<div class="shade"><div role="dialog" aria-modal="true"
      class="sheet chooser ${layer.key} ${layer.expanded?'expanded':''}">
    ${sectionSheet(layer,current(),preferences,settings.custom)}</div></div>`;
  if (layer.key==='confirm') {
    return `<div class="shade center"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Применение изменений">
      <h2>Применение изменений</h2><p>Для применения нового варианта нижнего меню требуется выполнить перезапуск</p>
      ${primary('restart','Перезапустить')}${primary('back','Отмена',true,'secondary')}</div></div>`;
  }
  return `<div class="shade"><div role="dialog" aria-modal="true" class="sheet ${layer.key}">
    <div class="sheet-body">${sheetContent(layer)}</div></div></div>`;
}

function body(page) {
  const {key,q=''}=page;
  if (sectionPages.includes(key)) return sectionBody(page,preferences);
  if (sections[key]) {
    const rows=sectionRows(key,q);
    if (q.trim()) return rows || empty;
    return menuCards(key) +
      (rows || '<p class="empty">Все пункты скрыты. Вернуть их можно в настройках раздела.</p>');
  }
  switch (key) {
    case 'home': return desktop();
    case 'more': return more(q) || empty;
    case 'menu': return sectionMenu() || empty;
    case 'chat': return discussions(q) || empty;
    case 'order': return orderRows(page);
    case 'labels': return labelOptions(page);
    case 'custom': return customItems();
    case 'add': return addForm(page);
    case 'list': return !q || contains('28.09.2026 Ежедневный отчет Пятница 08:00 08:20',q) ? reports() : empty;
    default: return reports();
  }
}
function toolbar(page) {
  const {key}=page;
  const gear=tool('gear','Настройки','open:service');
  const dots=tool('dots','Дополнительные действия','open:service');
  const find=tool('magnifier','Поиск','startSearch');
  if (sectionPages.includes(key)) return sectionHeader(page,preferences);
  if (page.search) return searchBar('Поиск',true);
  if (key==='home') return header(titles.home,'',placeholderTool('gear','Настройки')+placeholderTool('dots','Еще'));
  if (key==='list' || key==='add' || key==='custom') {
    const tools=key==='list' ? find+tool('today','Календарь','demo')+dots : '';
    return header('',close(),tools)+`<h1 class="large-title">${page.title||titlesByScreen[key]}</h1>`;
  }
  if (key==='order') return header(titlesByScreen.order,close(),find+tool('plus','Добавить пункт','new')+tool('dots','Еще','orderOptions'));
  if (key==='chat') return header(titles.chat,page.nested?back():close(),find+gear) + searchBar('Поиск по темам и пользователям',false,true);
  if (sections[key]) return header(label(key),page.nested?back():close(),tool('gear','Настройки раздела','sectionSettings'))
    + searchBar('Поиск по разделу');
  if (key==='menu') return header('Меню',back())+searchBar('Поиск по разделам и пунктам');
  return header(titlesByScreen[key] || label(key)) + (key==='more' && !settings.tabs.includes('menu')?searchBar('Поиск по разделам'):'');
}
function flash(title, detail='') {
  clearTimeout(timer);
  notice.innerHTML=`<div><strong>${escapeText(title)}</strong>${detail?text(escapeText(detail)):''}</div>`;
  timer=setTimeout(()=>notice.replaceChildren(),3000);
}
function save() {
  if (!saveSettings(settings)) flash('Настройки действуют до закрытия страницы');
}
const scrollArea = () => app.querySelector('.available') || app.querySelector('main');
function rememberScroll() {
  const main=scrollArea();
  if (main) current().scroll=main.scrollTop;
}
function render(focus=false) {
  const page=current();
  const {key}=page;
  const editing=isSettings(key);
  if (!top()) rememberWindow(page);
  const layer=top();
  const overFavorites=['favoriteMore','favoriteColor','renameFavorite'].includes(layer?.key);
  const backdrop=overFavorites && app.querySelector('.star')?.closest('.shade');
  const sameSheet=layer && app.querySelector('.sheet')?.classList.contains(layer.key);
  const fab=['home','list','chat'].includes(key) ? action('demo',img('fab'),'fab','aria-label="Создать"'):'';
  const bottom=key==='custom' ? '' : editing ? `<footer>${footer(page)}</footer>` : tabs(page.active);
  document.title=page.title || label(key) || titlesByScreen[key] || sectionTitle(page);
  app.innerHTML=`<div class="page ${key}" ${layer?'inert':''}>
    <div class="topbar">${toolbar(page)}</div><main>${body(page)}</main>${fab}${bottom}</div>` + (layer ? overlay(layer):'');
  resize();
  const input=app.querySelector('.page input');
  if (input) {
    input.value=page.q || '';
    if (focus && !layer) input.focus({preventScroll:true});
  }
  scrollArea().scrollTop=page.scroll || 0;
  if (layer) {
    if (sameSheet) app.querySelector('.sheet').style.animation='none';
    const sheet=app.querySelector('.sheet-body');
    if (sheet) sheet.scrollTop=layer.scroll || 0;
    if (layer.key==='icons' && !focus) {
      sheet.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
    }
    const search=app.querySelector('.shade input');
    if (search) search.value=layer.q || '';
    if (focus && search) search.focus({preventScroll:true});
    else app.querySelector('.shade button')?.focus({preventScroll:true});
    if (backdrop) {
      backdrop.inert=true;
      backdrop.classList.add('backdrop');
      backdrop.setAttribute('aria-hidden','true');
      backdrop.querySelectorAll('[data-act]').forEach(button=>button.removeAttribute('data-act'));
      backdrop.querySelector('input')?.remove();
      app.append(backdrop);
      backdrop.querySelector('.sheet-body').scrollTop=layers.find(item=>item.key==='star').scroll || 0;
    }
  }
}
function push(page) {
  rememberScroll();
  if (page.key==='list') rememberVisit(session,page.title);
  if (panels.includes(top()?.key) || top()?.key==='people' || (top()?.key==='menu' && top().q?.trim())) {
    top().scroll=app.querySelector('.sheet-body').scrollTop;
    if (top().key==='search') rememberQuery(session,top().q);
    page.returnTo=layers;
  }
  layers=[];
  stack.push(page);
  render();
}
function show(key, data={}) {
  rememberScroll();
  if (top()) top().scroll=app.querySelector('.sheet-body')?.scrollTop || 0;
  layers.push({key,...data});
  render(key==='search' || key==='renameFavorite');
}
function goBack() {
  if (!pinMode) return;
  if (layers.length) layers.pop();
  else if (current().search) {
    Object.assign(current(),{search:false,q:'',scroll:0});
  } else if (stack.length>1) {
    const page=stack.pop();
    windows.delete(windowKey(page));
    if (page.returnTo) layers=page.returnTo;
  } else return showModes();
  render();
}
function home() {
  stack=[{key:'home',active:settings.tabs.includes('home')?'home':null}];
  layers=[];
  render();
}
function openItem(id) {
  if (['windows','star','people','profile',...panels].includes(id)) {
    if (top()?.key==='menu') layers=[];
    return show(id,{direct:settings.tabs.includes(id),q:''});
  }
  if (id==='chat' && top()?.key==='people') {
    return push({key:id,active:settings.tabs.includes('people')?'people':'more',nested:true});
  }
  if (id==='home') return home();
  if (id==='menu' && settings.tabs.includes(id)) {
    if (top()?.key==='menu') return goBack();
    return show('menu',{q:''});
  }
  if (id==='service') return show(id);
  const nested=['menu','more'].includes(current().key) && !settings.tabs.includes('menu')
    && !!sections[id] && (!settings.tabs.includes(id) || !!current().q?.trim());
  const active=settings.tabs.includes(id) ? id :
    (id==='more' || nested || current().key==='more' || id==='menu')?'more':null;
  if (id===current().key || current().pin===id) {
    layers=[];
    current().scroll=0;
    return render();
  }
  const page = commands[id] ? {key:'list',title:label(id),pin:id,active} : {key:id,active,nested};
  if (nested || (current().key==='more' && !settings.tabs.includes(id) && id!=='more')) return push(page);
  // Переход по вкладке меняет стек возврата, открытые окна остаются в списке.
  if (id==='more') {
    const index=stack.findIndex(p=>p.key==='more');
    if (index!==-1) {
      stack=stack.slice(0,index+1);
      layers=[];
      return render();
    }
    return push(page);
  }
  rememberScroll();
  stack=[stack[0],page];
  layers=[];
  render();
}
function updateOrder(draft) {
  if (top()?.key==='star') {
    const queue=[...draft];
    const order=favoriteOrder(favoriteState()).map(id=>draft.includes(id)?queue.shift():id);
    reorderFavorites(favoriteState(),order);
    persist();
    return render();
  }
  const page=current();
  rememberScroll();
  page.draft=draft;
  render();
}
function dismissSheet() {
  const layer=top();
  if (layer.fromImportant || layer.adding ||
      ['confirm','clearAlerts','deleteCustom','favoriteMore','favoriteColor','renameFavorite','importantOptions','quick'].includes(layer.key)) {
    return goBack();
  }
  layers=[];
  render();
}
function dispatch(act) {
  const [type,arg]=act.split(':');
  const page=current();
  notice.replaceChildren();
  switch(type) {
    case 'mode':
      if (!['general','favorites'].includes(arg)) return;
      pinMode=arg;
      return home();
    case 'modes': return showModes();
    case 'cancelSearch':
      if (top()?.key==='menu') {
        Object.assign(top(),{q:'',expanded:false,scroll:0});
        return render();
      }
      return goBack();
    case 'back': return goBack();
    case 'open': return openItem(arg);
    case 'recent':
      top().q=session.recent[arg];
      top().scroll=0;
      return render(true);
    case 'resultSection':
      return push({key:arg,nested:true,active:top()?.key==='menu'?'menu':page.active});
    case 'today': case 'yesterday':
      return push({key:'list',title:session[type][arg].title,active:page.active});
    case 'clearAlerts': return show('clearAlerts');
    case 'deleteAlerts':
      session.notification=false;
      return goBack();
    case 'logout':
      session=createSession();
      return showModes();
    case 'list': return push({key:'list',title:arg,active:page.active});
    case 'command': return push({key:'list',title:label(arg),active:top()?.key==='menu'?'menu':page.active});
    case 'resume': return selectWindow(Number(arg),false);
    case 'closeWindow': return selectWindow(Number(arg),true);
    case 'object':
      if (objects[arg]?.[3]) return dispatch(objects[arg][3]);
      if (standard.includes(arg)) {
        rememberQuery(session,top().q);
        layers=[];
        return openItem(arg);
      }
      return push({key:'list',title:objects[arg][0],active:page.active});
    case 'favorite': {
      if (objects[arg]?.[3]) return dispatch(objects[arg][3]);
      if (standard.includes(arg)) { layers=[]; return openItem(arg); }
      const origin=top()?.key==='star'?'star':'menu';
      return push({key:'list',title:favoriteName(arg),returnTo:layers,active:settings.tabs.includes(origin)?origin:page.active});
    }
    case 'manageFavorites': return show('star',{direct:false,q:'',fromImportant:true});
    case 'favoriteSearch': if (byFavorites()) return show('search',{q:'',adding:true}); return;
    case 'addFavorite': {
      if (!top()?.adding) return;
      if (!addFavorite(favoriteState(),arg)) return flash('Этот пункт уже в избранном');
      rememberQuery(session,top().q);
      layers.pop();
      Object.assign(top(),{q:'',sorting:false,scroll:0});
      persist();
      return render();
    }
    case 'favoritePin':
      if (byFavorites()) {
        if (!changeFavoritePin(favoriteState(),arg,preferences.layout)) return limitMessage();
      } else toggleFavorite(favoriteState(),arg);
      top().scroll=0;
      persist();
      return render();
    case 'favoriteMore': return show(type,{id:arg});
    case 'findFavorite': {
      const q=favoriteTitle(layers.pop().id);
      return show('search',{q});
    }
    case 'moveFavorite': {
      const {id}=layers.pop();
      const list=favoriteOrder(favoriteState());
      const from=list.indexOf(id);
      reorderFavorites(favoriteState(),move(list,from,from+(arg==='up'?-1:1)));
      persist();
      return render();
    }
    case 'favoriteCard':
      if (!changeFavoritePin(favoriteState(),top().id,preferences.layout,true)) return limitMessage();
      persist();
      return goBack();
    case 'removeFavorite':
      removeFavorite(favoriteState(),top().id);
      persist();
      return goBack();
    case 'renameFavorite': return show(type,{id:top().id,q:favoriteTitle(top().id)});
    case 'saveName': {
      const name=top().q.trim();
      if (!name) return flash('Введите название');
      favoriteState().names[top().id]=name;
      layers.pop();
      persist();
      return goBack();
    }
    case 'favoriteColor': return show(type,{id:top().id});
    case 'setColor':
      favoriteState().cardColors[top().id]=arg;
      layers.pop();
      persist();
      return goBack();
    case 'favoriteSort':
      top().sorting=!top().sorting;
      return render();
    case 'newPin':
    case 'menuPins':
      if (byFavorites()) return;
      if (type==='newPin' || !preferences.pins.menu.length) {
        if (atLimit(preferences.layout,preferences.pins.menu.length)) return limitMessage();
        return push({key:'pinEdit',section:'menu',returnTo:layers});
      }
      return push({key:'pins',section:'menu',returnTo:layers});
    case 'sectionSettings': return show('sectionSettings');
    case 'section':
      if (arg!=='visibility') return;
      return push({key:arg,section:page.key});
    case 'visibilityEdit': {
      const {name,ids}=groups(page.section)[arg];
      return push({key:type,section:page.section,ids,title:name,draft:ids.filter(id=>preferences.hidden.includes(id))});
    }
    case 'visibilityToggle':
      rememberScroll();
      page.draft=page.draft.includes(arg)?page.draft.filter(id=>id!==arg):[...page.draft,arg];
      return render();
    case 'toggleAll':
      page.draft=page.draft.length===page.ids.length?[]:[...page.ids];
      page.scroll=0;
      return render();
    case 'visibilityApply':
      preferences.hidden=preferences.hidden.filter(id=>!page.ids.includes(id)).concat(page.draft);
      goBack();
      flash('Изменение применено','Настройки видимости пунктов сохранены');
      return persist();
    case 'pinEdit': {
      if (!arg && atLimit(preferences.layout,preferences.pins.menu.length)) return limitMessage();
      const pin=preferences.pins[page.section].find(pin=>pin.id===arg);
      return push({key:type,section:page.section,original:arg,...pin});
    }
    case 'pinOrder':
      return push({key:type,section:page.section,draft:visiblePins(preferences,page.section).map(pin=>pin.id)});
    case 'pinSections': case 'pinColors': case 'pinDelete': return show(type);
    case 'pinGroups': return show(type,{section:arg || page.section});
    case 'pinItems': return show(type,{section:top().section,index:Number(arg)});
    case 'pinChoose': case 'pinColor':
      if (type==='pinChoose') page.id=arg;
      else page.color=arg;
      layers=[];
      return render();
    case 'pinSave': case 'pinRemove': {
      const pins=preferences.pins[page.section];
      const index=pins.findIndex(pin=>pin.id===page.original);
      if (type==='pinRemove') {
        layers=[];
        pins.splice(index,1);
      } else {
        const pin={id:page.id,color:page.color};
        if (index===-1) pins.unshift(pin);
        else pins[index]=pin;
      }
      persist();
      return goBack();
    }
    case 'pinReorder': {
      const pins=preferences.pins[page.section];
      const sorted=page.draft.map(id=>pins.find(pin=>pin.id===id));
      preferences.pins[page.section]=pins.map(pin=>preferences.hidden.includes(pin.id)?pin:sorted.shift());
      persist();
      return goBack();
    }
    case 'demo': return flash('В прототипе доступна только навигация');
    case 'importantOptions': case 'orderOptions': case 'deleteCustom': return show(type);
    case 'toggleSwipePin': case 'toggleIcons': case 'toggleSplit': case 'layout': {
      if (type==='toggleSwipePin') preferences.swipePin=!preferences.swipePin;
      if (type==='toggleIcons') preferences.searchIcons=!preferences.searchIcons;
      if (type==='toggleSplit') preferences.split=!preferences.split;
      if (type==='layout') {
        preferences.layout=arg;
        if (arg==='limit' && (byFavorites()?importantIds(favoriteState()):preferences.pins.menu).length>6)
          flash('Показаны первые 6 карточек','Остальные доступны в режимах с каруселью');
      }
      persist();
      return render();
    }
    case 'askRemove': return show('deleteCustom',{id:arg});
    case 'toggleMore':
      page.draft=toggleMore(page.draft);
      return render();
    case 'custom': return push({key:'custom'});
    case 'editCustom': {
      const item=settings.custom.find(item=>item.id===arg);
      return push({key:'add',original:arg,id:arg,icon:item.icon||'',title:'Изменение добавленного пункта'});
    }
    case 'saveCustom': case 'removeCustom': {
      const order=stack.find(item=>item.key==='order');
      const entry=type==='saveCustom'?{id:page.id,icon:page.icon}:null;
      const direct=top()?.id;
      order.draft=editCustom(settings,order.draft,direct || page.original,entry);
      layers=[];
      save();
      return direct?render():goBack();
    }
    case 'settings': return push({key:arg,returnTo:layers,draft:arg==='labels'?settings.labels:[...settings.tabs]});
    case 'labels':
      rememberScroll();
      page.draft=arg==='true';
      return render();
    case 'apply':
      if (page.key==='labels') {
        rememberScroll();
        settings.labels=page.draft;
        render();
        flash('Изменение применено','Новый вид отображения пунктов нижнего меню применен');
        return save();
      }
      if (allowed(page.draft)) show('confirm');
      return;
    case 'reset': return show('confirm',{reset:true});
    case 'restart':
      settings.tabs=top().reset?tabOrder(defaults):[...page.draft];
      if (top().reset) settings.custom=[];
      save();
      return home();
    case 'startSearch':
      if (app.querySelector('input')) return app.querySelector('input').focus();
      page.search=true;
      page.scroll=0;
      return render(true);
    case 'clear':
      if (isCommandPicker(top()?.key) || ['star','search','history','menu','icons'].includes(top()?.key)) {
        top().scroll=0;
        top().q='';
        return render(true);
      }
      page.q='';
      page.scroll=0;
      return render(true);
    case 'toggle': {
      const draft=toggle(page.draft,arg);
      if (page.search && draft.length>page.draft.length) {
        Object.assign(page,{search:false,q:'',scroll:0,draft});
        return render();
      }
      return updateOrder(draft);
    }
    case 'handle': return show('position',{id:arg});
    case 'position': {
      const id=layers.pop().id;
      const {draft}=sortable();
      return updateOrder(move(draft,draft.indexOf(id),Number(arg)));
    }
    case 'new':
      return push({key:'add',icon:'',id:arg,title:arg?'Добавить пункт в список':titlesByScreen.add});
    case 'pick': return show('pick');
    case 'pickSection': return show('groups',{section:arg});
    case 'pickGroup': return show('items',{section:top().section,index:Number(arg)});
    case 'pickCommand':
      if (arg!==page.original && settings.custom.some(item=>item.id===arg)) {
        return flash('Этот пункт уже добавлен','Выберите другой пункт');
      }
      page.id=arg;
      layers=[];
      return render();
    case 'icons':
      return show('icons',{icon:page.icon,q:''});
    case 'expand': return setExpanded(!top().expanded);
    case 'icon': {
      top().icon=arg;
      app.querySelector('.icons input')?.blur();
      app.querySelector('.palette [aria-pressed="true"]')?.setAttribute('aria-pressed','false');
      app.querySelector('[data-act="icon:'+arg+'"]').setAttribute('aria-pressed','true');
      app.querySelector('.icons .wide').disabled=false;
      return;
    }
    case 'choose':
      page.icon=top().icon;
      return goBack();
    case 'add':
      if (!commands[page.id]) return;
      if (settings.custom.some(item=>item.id===page.id)) return;
      settings.custom.unshift({id:page.id,icon:page.icon});
      save();
      stack.pop();
      Object.assign(current(),{scroll:0,q:'',search:false});
      render();
      return flash('«'+label(page.id)+'» добавлен в список пунктов','Новый пункт добавлен в группу «Добавленные мной»');
  }
}

app.addEventListener('change',event=>{
  if (event.target.matches('.profile select')) session.status=event.target.value;
});
app.addEventListener('focusin',event=>{
  if (event.target.matches('.icons input')) return setExpanded(true);
  if (!event.target.matches('.sheet.menu input,.chooser input') || top().expanded) return;
  const sheet=event.target.closest('.sheet');
  const height=sheet.offsetHeight;
  top().expanded=true;
  sheet.classList.add('expanded');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sheet.animate([{height:height+'px'},{height:getComputedStyle(sheet).height}],
      {duration:220,easing:'ease-out'});
  }
});
app.addEventListener('input',event=>{
  if (!event.target.matches('input')) return;
  if (top()?.key==='renameFavorite') {
    top().q=event.target.value;
    app.querySelector('[data-act="saveName"]').disabled=!top().q.trim();
    return;
  }
  const page=current();
  if (event.target.closest('.sheet')) {
    const layer=top();
    layer.q=event.target.value;
    const sheet=app.querySelector('.sheet-body');
    if (isCommandPicker(layer.key)) sheet.innerHTML=pickerContent(layer,page,preferences,settings.custom);
    else if (layer.key==='menu') sheet.innerHTML=sectionMenu(true,layer.q) || empty;
    else if (layer.key==='icons') sheet.innerHTML=iconButtons(layer);
    else sheet.innerHTML=layer.key==='star'?favoriteRows(layer):panelRows(layer,session,preferences.hidden,favoriteState());
    sheet.scrollTop=layer.scroll=0;
    return;
  }
  page.q=event.target.value;
  const main=app.querySelector('main');
  main.innerHTML=body(page);
  scrollArea().scrollTop=page.scroll=0;
});
app.addEventListener('submit',event=>event.preventDefault());
app.addEventListener('keydown',event=>{
  if (event.key==='Enter' && event.target.matches('input')) {
    if (top()?.key==='renameFavorite') return dispatch('saveName');
    if (top()?.key==='search') rememberQuery(session,top().q);
    event.target.blur();
  }
  if (event.key==='Escape') {
    event.preventDefault();
    dispatch('back');
  }
  if ((event.key==='ContextMenu' || event.key==='F10' && event.shiftKey) && event.target.closest('nav:not(.preview)')) {
    event.preventDefault();
    return show('quick');
  }
  const grip=event.target.closest('.grip');
  if (grip && ['ArrowUp','ArrowDown'].includes(event.key)) {
    event.preventDefault();
    const items=sortable().draft;
    const id=grip.parentElement.dataset.item;
    const i=items.indexOf(id);
    updateOrder(move(items,i,i+(event.key==='ArrowUp'?-1:1)));
    app.querySelector('[data-item="'+id+'"] .grip').focus();
  }
});
// Горизонтальный жест не перехватывает вертикальную прокрутку и перетаскивание за ручку.
let swipe, hold;
function cancelHold() {
  clearTimeout(hold?.timer);
  hold=null;
}
function reveal(element,side) {
  element.classList.toggle('revealed',!!side);
  element.classList.toggle('show-pin',side===1);
  element.style.removeProperty('--shift');
}
app.addEventListener('contextmenu',event=>{
  if (event.target.closest('nav:not(.preview),.swipe')) event.preventDefault();
});
app.addEventListener('pointerdown',event=>{
  cancelHold();
  if (!event.isPrimary || event.button!==0) return;
  const row=event.target.closest('.swipe') || event.target.closest('.star .option');
  const open=app.querySelector('.swipe.revealed');
  if (open && (open!==row || event.target.closest(".grip"))) reveal(open,false);
  const nav=event.target.closest('nav:not(.preview)');
  const start={id:event.pointerId,x:event.clientX,y:event.clientY};
  if (nav) {
    hold={...start,timer:setTimeout(()=>{
      cancelHold();
      if (!nav.isConnected) return;
      ignoreClick=true;
      show('quick');
    },520)};
  } else if (row && !event.target.closest('.swipe-actions,.grip')) {
    const left=row.querySelector('.leading')?.offsetWidth || 0;
    const right=row.querySelector('.trailing')?.offsetWidth || 0;
    const side=row!==open?0:row.classList.contains('show-pin')?1:-1;
    swipe={...start,row,side,left,right};
  }
});
app.addEventListener('pointermove',event=>{
  if (hold && Math.hypot(event.clientX-hold.x,event.clientY-hold.y)>10) cancelHold();
  if (event.pointerId!==swipe?.id) return;
  const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;
  if (!swipe.moving) {
    if (Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>6) {swipe=null;return;}
    if (Math.abs(dx)<8) return;
    swipe.row.setPointerCapture(event.pointerId);
    swipe.row.classList.add('swiping');
    swipe.moving=true;
    drag=null;
    sheetTouch=null;
  }
  swipe.row.style.setProperty('--shift',Math.min(swipe.left,Math.max(-swipe.right,dx+swipe.side*(swipe.side>0?swipe.left:swipe.right)))+'px');
});
function finishGesture(event) {
  cancelHold();
  if (event.pointerId!==swipe?.id) return;
  const {row,side,left,right,x,moving}=swipe;
  swipe=null;
  if (!moving && !side) return;
  row.classList.remove('swiping');
  const dx=event.clientX-x;
  let next=0;
  if (event.type==='pointercancel') next=side;
  else if (moving) {
    if (side) next=dx*side< -28?0:side;
    else if (dx>28 && left) next=1;
    else if (dx< -28 && right) next=-1;
  }
  reveal(row,next);
  ignoreClick=true;
}
app.addEventListener('pointerup',finishGesture);
app.addEventListener('pointercancel',finishGesture);
window.addEventListener('blur',cancelHold);
let ignoreClick=false;
app.addEventListener('click',event=>{
  if (ignoreClick && event.detail) return;
  if (event.target.matches('.shade')) return dismissSheet();
  if (event.target.matches('.sheet.menu .search-field,.chooser .search-field')) event.target.querySelector('input').focus();
  const btn=event.target.closest('button[data-act]');
  if (btn && !btn.disabled) dispatch(btn.dataset.act);
});

// Перемещение с захватом указателя поддерживает касание, перо и мышь.
function setExpanded(expanded) {
  const sheet=app.querySelector('.icons');
  if (!sheet) return;
  top().expanded=expanded;
  sheet.classList.toggle('expanded',expanded);
  sheet.style.removeProperty('height');
  sheet.classList.remove('resizing');
  const pull=sheet.querySelector('.pull');
  pull.setAttribute('aria-expanded',expanded);
  pull.setAttribute('aria-label',expanded?'Свернуть':'Развернуть на весь экран');
}
let drag;
app.addEventListener('pointerdown',event=>{
  ignoreClick=false;
  if (!event.isPrimary || event.button!==0) return;
  const grip=event.target.closest('.grip');
  const handle=event.target.closest('.sheet-head');
  const sheet=event.target.closest('.sheet-body');
  if (handle && !event.target.closest('.tool, .searchbar')) {
    const picker=handle.parentElement;
    drag={picker,y:event.clientY,height:picker.offsetHeight,id:event.pointerId};
    event.target.setPointerCapture(event.pointerId);
  } else if (grip) {
    const row=grip.closest(".swipe") || grip.parentElement;
    const from=sortable().draft.indexOf(grip.parentElement.dataset.item);
    drag={row,from,to:from,y:event.clientY,height:row.offsetHeight,id:event.pointerId};
    grip.setPointerCapture(event.pointerId);
  } else if (sheet && !sheet.closest(".icons") && sheet.scrollTop===0) {
    drag={sheet,y:event.clientY,id:event.pointerId};
  }
});
app.addEventListener('pointermove',event=>{
  if (event.pointerId!==drag?.id) return;
  const diff=event.clientY-drag.y;
  if (drag.picker) {
    if (Math.abs(diff)<4 && !drag.moved) return;
    drag.moved=true;
    drag.picker.classList.add('resizing');
    drag.picker.style.height=Math.max(200,drag.height-diff)+'px';
    return;
  }
  if (drag.sheet) {
    drag.dismiss=diff>70 && drag.sheet.scrollTop===0;
    return;
  }
  if (!drag.moved && Math.abs(diff)<4) return;
  drag.moved=true;
  const {row,height,from}=drag;
  const rows=[...row.parentElement.children];
  drag.to=Math.max(0,Math.min(rows.length-1,from+Math.round(diff/height)));
  row.classList.add('moving');
  rows.forEach((item,i)=>{
    const offset=i===from?diff:i>from && i<=drag.to?-height:i<from && i>=drag.to?height:0;
    item.style.transform='translateY('+offset+'px)';
  });
});
function endDrag(event) {
  if (event.pointerId!==drag?.id) return;
  const {moved,from,to,dismiss,picker,y}=drag;
  drag=null;
  if (!moved && !dismiss) return;
  ignoreClick=true;
  if (picker) {
    const distance=event.type==='pointercancel'?0:event.clientY-y;
    if (distance>90 && !top().expanded) return goBack();
    return setExpanded(Math.abs(distance)>30?distance<0:!!top().expanded);
  }
  if (event.type==='pointercancel') return render();
  if (dismiss) return dismissSheet();
  updateOrder(move(sortable().draft,from,to));
}
app.addEventListener('pointerup',endDrag);
app.addEventListener('pointercancel',endDrag);

// На iOS прокрутка листа передается браузеру раньше pointerup.
let sheetTouch;
app.addEventListener('touchstart',event=>{
  const sheet=event.target.closest('.grip')?null:event.target.closest('.sheet-body');
  sheetTouch = sheet && sheet.scrollTop<=0
    ? {sheet,y:event.touches[0].clientY,x:event.touches[0].clientX} : null;
},{passive:true});
app.addEventListener('touchend',event=>{
  if (!sheetTouch || !sheetTouch.sheet.isConnected) return;
  const {clientX,clientY}=event.changedTouches[0];
  if (sheetTouch.sheet.closest('.icons')) {
    if (Math.abs(clientX-sheetTouch.x)<65) {
      if (sheetTouch.y-clientY>55 && !top().expanded) setExpanded(true);
      else if (clientY-sheetTouch.y>75 && sheetTouch.sheet.scrollTop<=0) {
        if (top().expanded) setExpanded(false);
        else goBack();
      }
    }
    sheetTouch=null;
    return;
  }
  if (clientY-sheetTouch.y>75 && Math.abs(clientX-sheetTouch.x)<55 && sheetTouch.sheet.scrollTop<=0) {
    dismissSheet();
  }
  sheetTouch=null;
},{passive:true});

// Одно состояние для системной кнопки «Назад» без URL отдельных экранов.
function interceptBack() {
  if (!history.state?.navigation) history.pushState({navigation:true},'');
}
app.addEventListener('click',()=>{
  if (pinMode) interceptBack();
});
window.addEventListener('popstate',()=>{
  if (!pinMode) return;
  goBack();
  if (pinMode) interceptBack();
});
// При запуске и возврате из фона iOS может менять размеры окна в несколько этапов.
const root = document.documentElement;
const standalone = matchMedia('(display-mode: standalone)');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
root.classList.toggle('ios', ios);
function resize() {
  const viewport = window.visualViewport;
  const installed=standalone.matches || navigator.standalone === true;
  root.classList.toggle('standalone', installed);
  if (ios && installed) {
    // На iPhone screen может возвращать портретные размеры даже после поворота.
    const landscape=screen.orientation?.type?.startsWith('landscape') ??
      (Math.abs(window.orientation)===90 || window.innerWidth>window.innerHeight);
    const deviceHeight=(landscape?Math.min:Math.max)(screen.width,screen.height);
    if (deviceHeight) root.style.setProperty('--device-height',deviceHeight+'px');
    if (viewport?.height && viewport.scale===1) {
      root.style.setProperty('--visible-height',viewport.height+'px');
    }
  }
  const keyboard = document.activeElement?.matches('input') && viewport &&
    viewport.scale === 1 && viewport.height < root.clientHeight - 100;
  if (keyboard) {
    root.style.setProperty('--height', viewport.height+'px');
    root.style.setProperty('--offset', viewport.offsetTop+'px');
  } else {
    root.style.removeProperty('--height');
    root.style.removeProperty('--offset');
  }
  root.classList.toggle('keyboard', !!keyboard);
}
standalone.addEventListener('change',resize);
window.addEventListener('pageshow',resize);
window.addEventListener('orientationchange',()=>requestAnimationFrame(resize));
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) resize(); });
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
window.visualViewport?.addEventListener('scroll',resize);
document.addEventListener('focusin',resize);
document.addEventListener('focusout',()=>requestAnimationFrame(resize));
showModes();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(()=>flash('Офлайн-режим недоступен'));
}
