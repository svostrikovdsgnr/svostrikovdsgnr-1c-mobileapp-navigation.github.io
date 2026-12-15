import { sections, sectionIds, titles, standard, defaults, tiles } from './catalog.js';
import { iconGroups, iconChoices } from './palette.js';
import { loadSettings, saveSettings, toggle, move, label, commands, commandId, remainingSections,
  overflow, searchMenu, normalize, contains, matches, allowed } from './navigation.js';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const settings = loadSettings();
let stack = [{ key: 'home' }];
let layers = [];
let timer;
const current = () => stack.at(-1);
const top = () => layers.at(-1);
const isSettings = key => ['order','labels','add'].includes(key);
const icons = { history: 'time', search: 'find', more: 'dots' };
const titlesByScreen = {
  labels: 'Вид отображения подписей', order: 'Настройка порядка пунктов',
  add: 'Добавить пункт в нижнее меню', config: 'Настройки нижнего меню приложения'
};
const join = (items, fn) => items.map(fn).join('');
const img = (name, cls = '') => {
  const ext = ['profile','asya','karpov','darvish'].includes(name) ? 'png' : 'svg';
  return `<img class="${cls}" alt="" draggable="false" src="./assets/${name}.${ext}">`;
};
const action = (act, content, cls='', attrs='') =>
  `<button type="button" data-act="${act}" class="${cls}" ${attrs}>${content}</button>`;
const tool = (icon, name, act) => action(act, img(icon), 'tool', `aria-label="${name}"`);
const placeholderTool = (icon, name) => `<button type="button" class="tool" aria-label="${name}" disabled>${img(icon)}</button>`;
const close = () => tool('close','Закрыть','back');
const back = () => tool('back','Назад','back');
const arrow = img('right');
const rule = '<hr>';
const text = title => `<span class="text">${title}</span>`;
const card = html => `<div class="card">${html}</div>`;
const header = (name, leading=close(), tools='') =>
  `<header>${leading}<h1>${name}</h1>${tools}</header>`;
const row = (act, name, icon, next=false) =>
  action(act, (icon ? img(icon,'small') : '') + text(name) + (next ? arrow : ''), 'row');
const group = (title, html) => `<section><h2>${title}</h2>${html}</section>`;
const genericIcon = (id, custom = settings.custom.find(item => item.id === id)?.icon) =>
  custom || (commands[id]?.group === 'Создать' ? 'tab-create' : 'square');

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
    join([...settings.tabs,'more'], id => {
      const selected = id === active;
      const contents = symbol(commands[id] ? genericIcon(id) : id,'tab',selected)
        + (labels ? `<span class="caption">${label(id)}</span>` : '');
      return preview ? `<span class="tab">${contents}</span>` :
        action('open:'+id,contents,'tab'+(selected?' active':''),`aria-label="${label(id)}" ${selected?'aria-current="page"':''}`);
    }) + '</nav>';
}

function highlighted(name) {
  const q = current().q?.trim();
  if (!q) return name;
  const start = normalize(name).indexOf(normalize(q));
  if (current().key==='order' && start!==0) return name;
  if (start < 0) return name;
  return name.slice(0,start) + '<mark>' + name.slice(start,start+q.length) + '</mark>' + name.slice(start+q.length);
}
function searchBar(hint, cancel=false, large=false) {
  return `<div class="searchbar ${large?'large':''}"><div class="search-field">
    ${img(large?'chat-search':'search')}<input type="search" placeholder="${hint}" aria-label="${hint}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    ${action('clear',img('clear'),'clear','aria-label="Очистить поиск"')}
    </div>${cancel?action('cancelSearch','Отменить','cancel'):''}</div>`;
}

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
function sectionRows(id, q) {
  return join(Object.entries(sections[id]), ([title, names], groupIndex) => {
    const rows = join(names, (name,index) => contains(name,q) || contains(title,q)
      ? row('command:'+commandId(id,groupIndex,index),highlighted(name)) : '');
    return rows && group(highlighted(title), rows);
  });
}
function sectionMenu(sheet=false) {
  const ids = remainingSections(settings.tabs);
  if (sheet && !settings.tabs.includes('home')) ids.unshift('home');
  if (!sheet && current().q?.trim()) {
    return join(searchMenu(current().q), ({section, titleMatch, items}) => {
      const title = row('open:'+section,highlighted(label(section)),section,true);
      const results = join(items,id=>row('command:'+id,highlighted(label(id))));
      if (titleMatch) return '<section>'+title+results+'</section>';
      return group(label(section),results);
    });
  }
  return join(ids, id=>row('open:'+id,label(id),id,!sheet));
}
function more(q) {
  if (q.trim()) return sectionMenu();
  return overflow(settings.tabs).map(ids => join(ids, id => {
    if (id === 'windows' && !matches(settings.tabs,defaults)) {
      return action('open:windows','<span class="number">'+img('window-count')+'1</span>'+text(label(id)),'row');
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
function found(q) {
  return join(sectionIds, id => {
    const rows = Object.entries(commands).filter(([,entry])=> entry.section===id && contains(entry.name,q));
    return rows.length ? group(label(id), join(rows, ([key,entry])=>row('command:'+key,highlighted(entry.name)))) : '';
  });
}
function orderRows(page) {
  const selected = page.draft;
  const searchMatch = id => normalize(label(id)).startsWith(normalize((page.q || '').trim()));
  const available = [...settings.custom.map(item=>item.id), ...standard]
    .filter(id=> !selected.includes(id) && searchMatch(id));
  const renderItem = id => {
    const checked = selected.includes(id);
    const locked = checked ? selected.length===1 : selected.length===4;
    const check = img(checked?'check-on':locked?'check-disabled':'check');
    const icon = commands[id] ? genericIcon(id) : id;
    let glyph = symbol(icon,checked?'order':'row');
    if (!checked && id==='windows') glyph=`<span class="number">${img(locked?'window-disabled':'window-count')}1</span>`;
    if (!checked && id==='team' && locked) glyph=img('order-team','small');
    const caption = text(highlighted(label(id)));
    const choice = action('toggle:'+id,check+`<span class="glyph">${glyph}</span>`+caption,'choice',
      `role="checkbox" aria-checked="${checked}" aria-label="${label(id)}" ${locked?'disabled':''}`);
    const grip = checked ? action('handle:'+id,img('handle'),'grip',
      `aria-label="Переместить ${label(id)}" title="Перетащите или нажмите для выбора позиции"`):'';
    return `<div class="option" data-item="${id}">${choice}${grip}</div>`;
  };
  const results = available.length ? join(available,renderItem) : page.q && !selected.some(searchMatch) ? empty : '';
  return `<h2>Выберите от 1 до 4 пунктов</h2><div class="chosen">${join(selected,renderItem)}</div>
    ${rule}<div class="available" role="region" aria-label="Доступные пункты">${results}</div>`;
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
function addForm(page) {
  const { id, icon } = page;
  const picker = (title, act, value, hint, prefix='') => `<div class="field"><p>${title}</p>
    ${action(act,prefix+text(value || hint)+img('down'),'select'+(value?'':' placeholder'))}</div>`;
  return picker('Пункт панели нижнего меню','pick',label(id),'Выберите пункт') +
    picker('Иконка для пункта','icons',iconChoices[icon],'Выберите иконку',icon?symbol(icon,'row'):'') +
    `<h2>Предпросмотр</h2><p>Если Вы не выберете иконку для пункта нижнего меню, то она подставится платформой автоматически</p>` +
    card(`<div class="sample">${symbol(genericIcon(id,icon),'tab')}<span>${label(id)||'Название пункта'}</span></div>`);
}
const primary = (act,title,enabled=true,kind='primary') =>
  action(act,title,'wide '+kind,enabled?'':'disabled');
function footer(page) {
  if (page.key==='order') {
    return primary('apply','Применить',allowed(page.draft) && !matches(page.draft,settings.tabs)) +
      primary('reset','Сбросить до настроек по-умолчанию', !matches(settings.tabs,defaults) || settings.custom.length>0, 'secondary');
  }
  if (page.key==='labels') return primary('apply','Применить',page.draft!==settings.labels);
  if (page.key==='add') return primary('add','Добавить',!!page.id);
  return '';
}

function sheetContent(layer) {
  const heading = (title,first=false) => header(title,first?close():back());
  switch (layer.key) {
    case 'menu': return sectionMenu(true);
    case 'service': return heading(titles.service) +
      row('list:Настройки внешнего вида','Настройки внешнего вида','picture') +
      row('list:Выбор начальной страницы','Выбор начальной страницы','home') +
      row('list:Расширенные настройки','Расширенные настройки','tools') +
      row('config','Настройка нижнего меню приложения','menu',true) + rule +
      row('list:Справка','Справка','help') + rule +
      row('list:О программе','О программе','info') + rule +
      row('list:Войти на другом устройстве','Войти на другом устройстве','exit');
    case 'config': return heading(titlesByScreen.config) +
      row('settings:order',titlesByScreen.order,'panel') + row('settings:labels',titlesByScreen.labels,'pencil');
    case 'people': return heading(titles.people) + row('open:chat','Обсуждения','chat') + row('list:Видеозвонки','Видеозвонки','people');
    case 'pick': return heading('Выберите раздел меню',true) +
      join(sectionIds,id=>row('pickSection:'+id,label(id),id,true));
    case 'groups': return heading(label(layer.section)) +
      join(Object.keys(sections[layer.section]), (title,index)=>row('pickGroup:'+index,title,null,true));
    case 'items': {
      const [title,names]=Object.entries(sections[layer.section])[layer.index];
      return heading(title) + join(names,(name,i)=>row('pickCommand:'+commandId(layer.section,layer.index,i),name));
    }
    case 'position': return heading('Переместить пункт',true) +
      join(current().draft,(_,i)=>row('position:'+i,'На позицию '+(i+1)));
  }
}
function iconSheet(layer) {
  const groups = join(iconGroups, ([title, items]) => {
    const buttons = join(Object.entries(items), ([id, name]) =>
      action('icon:'+id,img(id),'card',`aria-pressed="${layer.icon===id}" aria-label="${name}"`));
    return group(title, `<div class="palette">${buttons}</div>`);
  });
  return `<div class="shade picker"><div class="sheet icons" role="dialog" aria-modal="true" aria-label="Выберите иконку для раздела">
    <div class="sheet-head">
      ${action('expand','<span></span>','pull','aria-expanded="false" aria-label="Развернуть на весь экран"')}
      ${header('Выберите иконку для раздела')}
    </div>
    <div class="sheet-body">${groups}</div>
    <footer>${primary('choose','Выбрать',!!layer.icon)}</footer>
  </div></div>`;
}
function overlay(layer) {
  if (layer.key==='icons') return iconSheet(layer);
  if (layer.key==='confirm') {
    return `<div class="shade center"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Применение изменений">
      <h2>Применение изменений</h2><p>Для применения нового варианта нижнего меню требуется выполнить перезапуск</p>
      ${primary('restart','Перезапустить')}${primary('back','Отмена',true,'secondary')}</div></div>`;
  }
  const menu = layer.key==='menu';
  return `<div class="shade ${menu?'with-tabs':''}"><div role="dialog" aria-modal="true" class="sheet ${layer.key}">
    <div class="sheet-body">${sheetContent(layer)}</div>${menu?tabs('menu'):''}</div></div>`;
}

const empty = '<p class="empty">Ничего не найдено</p>';
function body(page) {
  const {key,q=''}=page;
  if (sections[key]) return sectionRows(key,q) || empty;
  switch (key) {
    case 'home': return desktop();
    case 'more': return more(q) || empty;
    case 'menu': return sectionMenu() || empty;
    case 'chat': return discussions(q) || empty;
    case 'search': return found(q) || empty;
    case 'order': return orderRows(page);
    case 'labels': return labelOptions(page);
    case 'add': return addForm(page);
    case 'list': return !q || contains('28.09.2026 Ежедневный отчет Пятница 08:00 08:20',q) ? reports() : empty;
    default: return reports();
  }
}
function toolbar(page) {
  const {key}=page;
  const gear=tool('gear','Настройки','config');
  const dots=tool('dots','Дополнительные действия','open:service');
  const find=tool('magnifier','Поиск','startSearch');
  if (page.search) return searchBar('Поиск',true);
  if (key==='home') return header(titles.home,'',placeholderTool('gear','Настройки')+placeholderTool('dots','Еще'));
  if (key==='list' || key==='add') {
    const tools=key==='list' ? find+tool('today','Календарь','demo')+dots : '';
    return header('',close(),tools)+`<h1 class="large-title">${page.title||titlesByScreen.add}</h1>`;
  }
  if (key==='order') return header(titlesByScreen.order,close(),find+tool('plus','Добавить пункт','new')+placeholderTool('dots','Еще'));
  if (key==='chat') return header(titles.chat,close(),find+gear) + searchBar('Поиск по темам и пользователям',false,true);
  if (sections[key]) return header(label(key),page.nested?back():close(),gear)+searchBar('Поиск по разделу');
  if (key==='menu') return header('Меню',back())+searchBar('Поиск по разделам и пунктам');
  if (key==='search') return header('Поиск') + searchBar('Поиск');
  return header(titlesByScreen[key] || label(key)) + (key==='more' && !settings.tabs.includes('menu')?searchBar('Поиск по разделам и пунктам'):'');
}
function flash(title, detail='') {
  clearTimeout(timer);
  notice.innerHTML=`<strong>${title}</strong>${detail?text(detail):''}`;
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
  const layer=top();
  const fab=['home','list','chat'].includes(key) ? action('demo',img('fab'),'fab','aria-label="Создать"'):'';
  const bottom=editing ? `<footer>${footer(page)}</footer>` : tabs(page.active);
  document.title=page.title || label(key) || titlesByScreen[key];
  app.innerHTML=`<div class="page ${key}" ${layer?'inert':''}>
    <div class="topbar">${toolbar(page)}</div><main>${body(page)}</main>${fab}${bottom}</div>` + (layer ? overlay(layer):'');
  resize();
  const input=app.querySelector('input');
  if (input) {
    input.value=page.q || '';
    if (focus) input.focus({preventScroll:true});
  }
  scrollArea().scrollTop=page.scroll || 0;
  if (layer) {
    const sheet=app.querySelector('.sheet-body');
    if (sheet) sheet.scrollTop=layer.scroll || 0;
    if (layer.key==='icons') {
      sheet.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
    }
    app.querySelector('.shade button')?.focus({preventScroll:true});
  }
}
function push(page) {
  rememberScroll();
  layers=[];
  stack.push(page);
  render(page.key==='search');
}
function show(key, data={}) {
  rememberScroll();
  if (top()) top().scroll=app.querySelector('.sheet-body')?.scrollTop || 0;
  layers.push({key,...data});
  render();
}
function goBack() {
  if (layers.length) layers.pop();
  else if (current().search) {
    Object.assign(current(),{search:false,q:'',scroll:0});
  } else if (stack.length>1) {
    const page=stack.pop();
    if (['order','labels'].includes(page.key)) layers=page.returnTo;
  }
  render();
}
function home() {
  stack=[{key:'home',active:settings.tabs.includes('home')?'home':null}];
  layers=[];
  render();
}
function openItem(id) {
  if (id==='home') return home();
  if (id==='menu' && settings.tabs.includes(id)) {
    if (top()?.key==='menu') return goBack();
    return show('menu');
  }
  if (id==='service'||id==='people') return show(id);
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
  // Переключение вкладки закрывает предыдущую ветку, крестик возвращает на рабочий стол.
  if (id==='more') {
    const index=stack.findIndex(p=>p.key==='more');
    if (index!==-1) {
      stack=stack.slice(0,index+1);
      layers=[];
      return render();
    }
    return push(page);
  }
  stack=[stack[0],page];
  layers=[];
  render(id==='search');
}
function updateOrder(draft) {
  const page=current();
  rememberScroll();
  page.draft=draft;
  render();
}
function dispatch(act) {
  const [type,arg]=act.split(':');
  const page=current();
  notice.replaceChildren();
  switch(type) {
    case 'back': case 'cancelSearch': return goBack();
    case 'open': return openItem(arg);
    case 'list': return push({key:'list',title:arg,active:page.active});
    case 'command': return push({key:'list',title:label(arg),active:page.active});
    case 'demo': return flash('В прототипе доступна только навигация');
    case 'config': return show('config');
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
      settings.tabs=top().reset?[...defaults]:[...page.draft];
      if (top().reset) settings.custom=[];
      save();
      return home();
    case 'startSearch':
      if (app.querySelector('input')) return app.querySelector('input').focus();
      page.search=true;
      page.scroll=0;
      return render(true);
    case 'clear':
      page.q='';
      page.scroll=0;
      return render(true);
    case 'toggle': return updateOrder(toggle(page.draft,arg));
    case 'handle': return show('position',{id:arg});
    case 'position': {
      const id=layers.pop().id;
      return updateOrder(move(page.draft,page.draft.indexOf(id),Number(arg)));
    }
    case 'new': return push({key:'add',icon:''});
    case 'pick': return show('pick');
    case 'pickSection': return show('groups',{section:arg});
    case 'pickGroup': return show('items',{section:top().section,index:Number(arg)});
    case 'pickCommand':
      page.id=arg;
      layers=[];
      return render();
    case 'icons':
      return show('icons',{icon:page.icon});
    case 'expand': return setExpanded(!top().expanded);
    case 'icon': {
      top().icon=arg;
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
      settings.custom=settings.custom.filter(item=>item.id!==page.id);
      settings.custom.unshift({id:page.id,icon:page.icon});
      save();
      stack.pop();
      current().scroll=0;
      return render();
  }
}

app.addEventListener('input',event=>{
  if (!event.target.matches('input')) return;
  const page=current();
  page.q=event.target.value;
  const main=app.querySelector('main');
  main.innerHTML=body(page);
  scrollArea().scrollTop=page.scroll=0;
});
app.addEventListener('submit',event=>event.preventDefault());
app.addEventListener('keydown',event=>{
  if (event.key==='Enter' && event.target.matches('input')) event.target.blur();
  if (event.key==='Escape') {
    event.preventDefault();
    dispatch('back');
  }
  const grip=event.target.closest('.grip');
  if (grip && ['ArrowUp','ArrowDown'].includes(event.key)) {
    event.preventDefault();
    const items=current().draft;
    const id=grip.parentElement.dataset.item;
    const i=items.indexOf(id);
    updateOrder(move(items,i,i+(event.key==='ArrowUp'?-1:1)));
    app.querySelector('[data-item="'+id+'"] .grip').focus();
  }
});
let ignoreClick=false;
app.addEventListener('click',event=>{
  if (ignoreClick && event.detail) return;
  if (event.target.matches('.shade')) {
    if (top().key==='confirm') return goBack();
    layers=[];
    return render();
  }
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
  if (handle && !event.target.closest('.tool')) {
    const picker=handle.parentElement;
    drag={picker,y:event.clientY,height:picker.offsetHeight,id:event.pointerId};
    event.target.setPointerCapture(event.pointerId);
  } else if (grip) {
    const row=grip.parentElement;
    const from=current().draft.indexOf(row.dataset.item);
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
  if (dismiss) {
    layers=[];
    return render();
  }
  updateOrder(move(current().draft,from,to));
}
app.addEventListener('pointerup',endDrag);
app.addEventListener('pointercancel',endDrag);

// На iOS прокрутка листа передается браузеру раньше pointerup.
let sheetTouch;
app.addEventListener('touchstart',event=>{
  const sheet=event.target.closest('.sheet-body');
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
    layers=[];
    render();
  }
  sheetTouch=null;
},{passive:true});

// Одно состояние для системной кнопки «Назад» без URL отдельных экранов.
function interceptBack() {
  if (!history.state?.navigation) history.pushState({navigation:true},'');
}
app.addEventListener('click',()=>{
  if (stack.length>1 || layers.length) interceptBack();
});
window.addEventListener('popstate',()=>{
  if (stack.length===1 && !layers.length) return;
  goBack();
  if (stack.length>1 || layers.length) interceptBack();
});
// В установленном приложении visualViewport может быть ниже окна на высоту
// статус-бара. Используем его размеры только при открытой клавиатуре.
const root = document.documentElement;
const standalone = matchMedia('(display-mode: standalone)');
function resize() {
  const viewport = window.visualViewport;
  root.classList.toggle('standalone', standalone.matches || navigator.standalone === true);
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
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
window.visualViewport?.addEventListener('scroll',resize);
document.addEventListener('focusin',resize);
document.addEventListener('focusout',()=>requestAnimationFrame(resize));
resize();
home();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(()=>flash('Офлайн-режим недоступен'));
}
