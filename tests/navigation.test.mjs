import { groups, loadPreferences, savePreferences, addFavorite, hasFavorite, visiblePins, reorderFavorites, toggleFavorite, changeFavoritePin, removeFavorite, colors, importantIds, atLimit, favoriteName, favoritePath, favoriteOrder } from '../preferences.js';
import { createSession, panelRows, rememberQuery, rememberVisit, tallPanel } from '../panels.js';
import { important, menuImportant, pickerContent, sectionSheet } from '../section-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, sectionIds, standard } from '../catalog.js';
import { commands, matchingCommands, breadcrumb, toggle, toggleMore, tabOrder, editCustom, move, searchMenu, allowed, overflow, remainingSections, loadSettings, saveSettings } from '../navigation.js';

test('В каталоге сохранены все разделы, в том числе одноименные команды', () => {
  assert.equal(sectionIds.length, 6);
  assert.equal(Object.keys(commands).length, 133);
  assert.equal(commands['item-main-0-9'].name, 'Мои отчеты');
  assert.equal(commands['item-docs-0-2'].name, 'Мои документы');
  assert.equal(commands['item-time-0-0'].name, 'Мои отчеты');
  assert.equal(commands['item-time-1-0'].group, 'Создать');
});

test('Нельзя выбрать пятый пункт, снять последний или дублировать выбранный', () => {
  assert.deepEqual(toggle(defaults, 'mail'), defaults);
  assert.deepEqual(toggle(['menu'], 'menu'), ['menu']);
  assert.equal(allowed(['mail','mail']), false);
  assert.deepEqual(toggle(['search','menu'],'mail'), ['search','menu','mail']);
});

test('Перетаскивание в обе стороны сохраняет все вкладки и исходный массив', () => {
  const moved = move(defaults, 0, 2);
  assert.deepEqual(moved, ['search','chat','menu','alert']);
  assert.deepEqual(move(moved, 2, 0), defaults);
  assert.deepEqual(move(defaults, 0, -1), defaults);
});

test('Еще показывает скрытое меню и команды, исключая закрепленные пункты', () => {
  assert.deepEqual(overflow(defaults)[0], ['windows','star','history','people']);
  assert.equal(overflow(['menu','chat','search'])[0][0], 'alert');
  const tabs = ['mail','team','search','chat'];
  assert.deepEqual(overflow(tabs)[0], ['menu']);
  assert.deepEqual(remainingSections(tabs), ['main','docs','time','user']);
  assert.deepEqual(overflow(tabs)[1], ['windows','alert','history','star','people']);
  for (const id of standard) {
    assert.equal(overflow([id]).flat().includes(id), false);
    assert.equal([id,...overflow([id]).flat()].includes('service'), true);
  }
});

test('Настройки переживают перезапуск, поврежденные данные не блокируют запуск', () => {
  let value;
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true, value:{
    getItem:()=>value, setItem:(_,data)=>{ value=data; }
  }});
  try {
    const next = { tabs:['item-time-0-0','docs'], labels:false, custom:[{id:'item-time-0-0',icon:'school'}] };
    assert.equal(saveSettings(next),true);
    const migrated = loadSettings();
    assert.deepEqual(migrated, {...next, custom:[{id:'item-time-0-0',icon:'palette/1-8849'}]});
    saveSettings(migrated);
    assert.deepEqual(loadSettings(),migrated);
    value='bad json';
    assert.deepEqual(loadSettings().tabs,tabOrder(defaults));
    value='{"tabs":["unknown"]}';
    assert.deepEqual(loadSettings().tabs,tabOrder(defaults));
  } finally {
    if (previous) Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
});

test('Поиск находит разделы и команды без учета регистра', () => {
  const result = searchMenu('  ЗАд  ');
  assert.deepEqual(result.find(r=>r.section==='main').items.map(id=>commands[id].name),
    ['Задачи мне','Задачи от меня','Задачи подчиненных']);
  assert(result.some(r=>r.section==='team'));
  assert(searchMenu('доку').some(r=>r.section==='docs' && r.titleMatch && r.items.length));
  assert.deepEqual(searchMenu('     '), []);
  assert.deepEqual(searchMenu('несуществующий пункт'), []);
});

test('В выборе иконок пять групп и два вида плюса', async () => {
  const {iconGroups,iconChoices}=await import('../palette.js');
  const {statSync}=await import('node:fs');
  assert.equal(iconGroups.length,5);
  assert.equal(Object.keys(iconChoices).length,150);
  assert(iconChoices['add-circle'] && iconChoices.new);
  for (const key of Object.keys(iconChoices)) {
    assert(statSync(new URL('../assets/'+key+'.svg',import.meta.url)).size>0, key);
  }
});

test('Вставка видеозвонка сохраняет прежние идентификаторы команд', () => {
  const ids=groups('main')[0].ids;
  assert.equal(ids.length,22);
  assert.equal(commands[ids[14]].name,'Начать видеозвонок (распознавание речи)');
  assert.equal(commands['item-main-0-14'].name,'Бронирование помещений');
  assert.equal(commands['item-main-0-20'].name,'Форум');
  assert.equal(new Set(ids).size,ids.length);
});

test('Скрытие действует на карточки и поиск только в выбранном разделе', () => {
  const state=loadPreferences();
  const id='item-main-0-6';
  state.pins.menu=[{id,color:'Желтый'}];
  state.hidden=[id];
  assert.deepEqual(visiblePins(state,'main'),[]);
  const found=searchMenu('мои документы',state.hidden).flatMap(item=>item.items);
  assert(!found.includes(id));
  assert(found.includes('item-docs-0-2'));
  state.hidden=[];
  assert.equal(visiblePins(state,'main')[0].color,'Желтый');
});

test('Важные пункты дублируются в сетке до четырех, затем в карусели', () => {
  const state=loadPreferences();
  assert.match(important(state,'main'),/Закрепите нужные пункты меню/);
  state.pins.menu=groups('main')[0].ids.slice(0,4).map(id=>({id,color:'Красный'}));
  assert.doesNotMatch(important(state,'main'),/carousel/);
  state.pins.menu.push({id:'item-main-0-4',color:'Синий'});
  assert.match(important(state,'main'),/carousel/);
  assert.match(important(state,'team'),/pin-hint/);
});

test('Порядок избранного и закрепления не изменяют карточки разделов', () => {
  const state=loadPreferences();
  reorderFavorites(state,['email','reports','task']);
  toggleFavorite(state,'task');
  assert.deepEqual(favoriteOrder(state),['task','email','reports']);
  toggleFavorite(state,'reports');
  assert.deepEqual(favoriteOrder(state),['reports','task','email']);
  toggleFavorite(state,'reports');
  toggleFavorite(state,'task');
  assert.deepEqual(favoriteOrder(state),['email','reports','task']);
  assert.deepEqual(state.pins.menu,[]);
});

test('Хранилище сохраняет настройки и отбрасывает некорректные закрепления', () => {
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const values=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>values.get(key), setItem:(key,value)=>values.set(key,value)
  }});
  try {
    const state=loadPreferences();
    state.hidden=['item-main-0-7'];
    state.pins.menu=[{id:'item-time-0-0',color:'Синий'},{id:'item-main-0-8',color:'Розовый'}];
    toggleFavorite(state,'task');
    assert(savePreferences(state));
    assert.deepEqual(loadPreferences(),state);
    state.pins.menu.push({id:'unknown',color:'Розовый'},state.pins.menu[0],{id:'item-user-0-0',color:'нет'});
    savePreferences(state);
    assert.deepEqual(loadPreferences().pins.menu,state.pins.menu.slice(0,2));
  } finally {
    if (prev) Object.defineProperty(globalThis,'localStorage',prev);
    else delete globalThis.localStorage;
  }
});

test('Общие карточки следуют порядку закрепления и исчезают после открепления', () => {
  const state=loadPreferences();
  const fav=state.menuFavorites;
  assert.equal(favoriteOrder(fav).length,9);
  assert.match(menuImportant(fav),/через «Избранное»/);
  const ids=['reports','task','daily','email','contact'];
  for (const id of ids) toggleFavorite(fav,id,true);
  assert.deepEqual(favoriteOrder(fav).slice(0,5),ids);
  assert.match(menuImportant(fav),/carousel/);
  toggleFavorite(fav,'task',true);
  assert.doesNotMatch(menuImportant(fav),/carousel|favorite:task"/);
  reorderFavorites(fav,['email',...favoriteOrder(fav).filter(id=>id!=='email')]);
  assert.equal(fav.pinned[0],'email');
  assert.deepEqual(state.pinned,[]);
  assert.doesNotMatch(important(state,'main'),/favorite-card/);
});

test('В шторке раздела доступно только скрытие', () => {
  const sheet=sectionSheet({key:'sectionSettings'},{key:'main'},loadPreferences());
  assert.doesNotMatch(sheet,/section:pins/);
  assert.match(sheet,/section:visibility/);
});

test('Важные показывают подсказки при удалении или скрытии последней карточки', () => {
  const state=loadPreferences();
  const fav=state.menuFavorites;
  assert.match(menuImportant(fav),/important-add/);
  assert.match(menuImportant(fav,'time'),/important-add/);
  toggleFavorite(fav,'reports',true);
  assert.match(menuImportant(fav),/important-add/);
  assert.doesNotMatch(menuImportant(fav,'time'),/important-edit|pin-hint/);
  toggleFavorite(fav,'reports',true);
  assert.match(menuImportant(fav),/pin-hint/);
  const id='item-main-0-6';
  state.pins.menu=[{id,color:'Синий'}];
  assert.doesNotMatch(important(state,'main'),/pin-hint/);
  state.hidden.push(id);
  assert.match(important(state,'main'),/data-act="menuPins"/);
});

test('История поиска хранит текст, повторные запросы переходят наверх', () => {
  const data=createSession();
  const layer={key:'search',q:''};
  rememberQuery(data,'Календарь');
  assert.equal(data.recent[0],'Календарь');
  rememberQuery(data,'<b>тест</b>');
  assert.match(panelRows(layer,data,[]),/&lt;b&gt;тест/);
  assert.doesNotMatch(panelRows(layer,data,[]),/<b>тест/);
  layer.q='зАд';
  const html=panelRows(layer,data,['item-main-0-1']);
  assert.doesNotMatch(html,/command:item-main-0-1"/);
  assert.match(html,/command:item-main-0-2"/);
});

test('Просмотры в истории фильтруются по названиям и группируются по дням', () => {
  const data=createSession();
  const layer={key:'history',q:''};
  rememberVisit(data,'Заметки');
  rememberVisit(data,'Заметки');
  assert.equal(data.today.filter(item=>item.title==='Заметки').length,1);
  assert.match(panelRows(layer,data,[]),/Сегодня.*Заметки.*Вчера/);
  layer.q='шаблоны';
  assert.doesNotMatch(panelRows(layer,data,[]),/Сегодня/);
  assert.match(panelRows(layer,data,[]),/Вчера/);
});

test('История и оповещения учитывают точку входа', () => {
  const data=createSession();
  for (const key of ['alert','history']) {
    assert.match(tallPanel({key,q:'',direct:true},data,[]),/aria-label="Закрыть"/);
    assert.match(tallPanel({key,q:'',direct:false},data,[]),/aria-label="Назад"/);
  }
  data.notification=false;
  assert.match(panelRows({key:'alert'},data,[]),/Нет оповещений/);
});
test('«Еще» можно переместить или оставить единственным, снять нельзя', () => {
  const five=toggleMore(defaults);
  assert.deepEqual(tabOrder(defaults),five);
  assert.equal(allowed(five),true);
  assert.equal(allowed([...defaults,'mail']),false);
  assert.deepEqual(toggle(five,'mail'),five);
  assert.deepEqual(toggle(five,'more'),five);
  const first=move(five,4,0);
  assert.deepEqual(tabOrder(first),['more',...defaults]);
  assert.deepEqual(toggleMore(first),defaults);
  const only=defaults.reduce(toggle,first);
  assert.deepEqual(only,['more']);
  assert.deepEqual(toggleMore(only),['menu']);
  assert.ok(overflow(only).flat().includes('service'));
  assert.ok(overflow(only).flat().includes('menu'));
});

test('Новые и прежние варианты панели загружаются без дублирования «Еще»', () => {
  for (const tabs of [['more'],['more',...defaults],['mail','more','team'],defaults]) {
    const saved=JSON.stringify({tabs});
    const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved}});
    try {
      assert.deepEqual(loadSettings().tabs,tabOrder(tabs));
      assert.equal(tabOrder(loadSettings().tabs).filter(id=>id==='more').length,1);
    } finally {
      if (previous) Object.defineProperty(globalThis,'localStorage',previous);
      else delete globalThis.localStorage;
    }
  }
});

test('Правки команды сохраняют ее позиции в панели и в несохраненном порядке', () => {
  const id='item-main-0-9', next='item-time-1-0', other='item-docs-0-2';
  const settings={tabs:['menu',id],custom:[{id},{id:other}]};
  const draft=[id,'more','mail'];
  assert.deepEqual(editCustom(settings,draft,id,{id:other}),draft);
  assert.deepEqual(settings.custom,[{id},{id:other}]);
  const edited=editCustom(settings,draft,id,{id:next,icon:'new'});
  assert.deepEqual(edited,[next,'more','mail']);
  assert.deepEqual(settings.tabs,['menu',next]);
  assert.deepEqual(settings.custom,[{id:next,icon:'new'},{id:other}]);
  assert.deepEqual(editCustom(settings,edited,next,null),['more','mail']);
  assert.deepEqual(settings.tabs,['menu']);
  assert.deepEqual(settings.custom,[{id:other}]);
});

test('Удаление последней команды оставляет доступ к меню', () => {
  const id='item-main-0-9';
  const settings={tabs:[id],custom:[{id}]};
  assert.deepEqual(editCustom(settings,[id,'more'],id,null),['more']);
  assert.deepEqual(settings.tabs,['menu']);
});

test('Общая настройка предлагает шесть разделов, затем группу и видимые команды', () => {
  const state=loadPreferences();
  const page={key:'pinEdit',section:'menu'};
  const sheet=layer=>sectionSheet(layer,page,state,true);
  const first=sheet({key:'pinSections'});
  for (const section of sectionIds) assert.ok(first.includes('pinGroups:'+section));
  const main=sheet({key:'pinGroups',section:'main'});
  for (const title of ['Главное','Создать','Сервис','Информация']) assert.ok(main.includes(title));
  const items={key:'pinItems',section:'main',index:0};
  assert.match(sheet(items),/pinChoose:item-main-0-9"/);
  state.hidden=['item-main-0-1'];
  state.pins.menu.push({id:'item-main-0-9',color:'Синий'});
  assert.doesNotMatch(sheet(items),/pinChoose:item-main-0-(1|9)"/);
  page.original='item-main-0-9';
  assert.match(sheet(items),/pinChoose:item-main-0-9"/);
});

test('Общие карточки различают одноименные команды, сохраняют цвет и учитывают скрытие', () => {
  const state=loadPreferences();
  assert.match(important(state,'menu'),/newPin/);
  state.pins.menu=[{id:'item-main-0-9',color:'Синий'},{id:'item-time-0-0',color:'Желтый'}];
  const cards=important(state,'menu');
  assert.match(cards,/command:item-main-0-9.*#e5f2ff.*Главное/);
  assert.match(cards,/command:item-time-0-0.*#fffbe5.*Учет времени/);
  assert.match(important(state,'main'),/command:item-main-0-9/);
  assert.doesNotMatch(important(state,'main'),/command:item-time-0-0/);
  assert.match(important(state,'time'),/Учет времени \/ Учет времени/);
  assert.deepEqual(state.menuFavorites.pinned,[]);
  state.hidden=['item-main-0-9'];
  assert.doesNotMatch(important(state,'menu'),/command:item-main-0-9/);
  assert.match(important(state,'menu'),/command:item-time-0-0/);
  state.hidden=[];
  assert.equal(important(state,'menu'),cards);
});


test('Пустые карточки ведут сразу к закреплению нужного уровня', () => {
  const state=loadPreferences();
  for (const section of sectionIds) {
    assert.match(important(state,section),/data-act="newPin" class="card pin-hint"/);
    assert.doesNotMatch(important(state,section),/sectionSettings/);
  }
  assert.match(important(state,'menu'),/data-act="newPin" class="card pin-hint"/);
  assert.match(menuImportant(state.menuFavorites),/data-act="manageFavorites" class="card pin-hint"/);
});


test('Поиск только при вводе текста, без дублей и с обратным путем',()=>{
  assert.deepEqual(matchingCommands(' '),[]);
  assert.deepEqual(matchingCommands('мои отчёты',['item-main-0-9']),['item-time-0-0']);
  assert.equal(breadcrumb('item-time-1-0'),'Создать / Учет времени');
  assert.equal(breadcrumb('item-mail-2-0'),'Создать / Почта');
  assert.deepEqual(toggle(['menu','more'],'mail'),['menu','mail','more']);
});

test('Поиск иконок по имени и ключевым словам',async()=>{
  const {searchIcons}=await import('../palette.js');
  for (const query of ['создать','добавить','ПЛЮС','+']) {
    assert.ok(searchIcons(query).includes('new'));
    assert.ok(searchIcons(query).includes('add-circle'));
    assert.ok(!searchIcons(query).includes('palette/1-8809'));
  }
  assert.deepEqual(searchIcons('плюс в круге'),['add-circle']);
  assert.equal(searchIcons('').length,150);
});

test('Добавление команды в избранное и закрепление выполняются отдельно',()=>{
  const state=loadPreferences(),fav=state.menuFavorites;
  assert(hasFavorite(fav,'item-time-1-0'));
  const id='item-main-0-6';
  assert(addFavorite(fav,id));
  assert(!addFavorite(fav,id));
  assert(!addFavorite(fav,'invalid'));
  assert.equal(favoriteOrder(fav)[0],id);
  assert.deepEqual(fav.pinned,[]);
  toggleFavorite(fav,id,true);
  assert.match(menuImportant(fav,'main'),/Мои документы/);
  assert.doesNotMatch(menuImportant(fav,'docs'),/favorite:item-main/);
  assert.doesNotMatch(menuImportant(fav,'menu',[id]),/favorite:item-main/);
  assert.doesNotMatch(important(state,'menu'),/Мои документы/);
  toggleFavorite(fav,id,true);
  assert(hasFavorite(fav,id));
  assert.match(menuImportant(fav),/pin-hint/);
});

test('Снятие карточки сохраняет булавку и цвет, возврат не меняет порядок избранного', () => {
  const state=loadPreferences().menuFavorites;
  for (const id of ['reports','daily']) assert.ok(changeFavoritePin(state,id,'four'));
  const color=state.cardColors.daily;
  assert.ok(colors[color]);
  assert.equal(favoriteOrder(state)[0],'daily');
  assert.equal(favoritePath('daily'),'Создать / Учет времени');
  changeFavoritePin(state,'daily','four',true);
  assert.deepEqual(importantIds(state),['reports']);
  assert.equal(favoriteOrder(state)[0],'daily');
  assert.doesNotMatch(menuImportant(state),/favorite:daily/);
  changeFavoritePin(state,'daily','four',true);
  assert.equal(state.cardColors.daily,color);
  assert.deepEqual(importantIds(state),['daily','reports']);
  changeFavoritePin(state,'daily','four');
  assert.ok(state.order.includes('daily'));
  assert.ok(!state.pinned.includes('daily'));
});

test('Лимит действует и для булавки, и для возврата карточки в важные', () => {
  const state=loadPreferences().menuFavorites;
  for (const id of state.order.slice(0,6)) assert.ok(changeFavoritePin(state,id,'limit'));
  assert.equal(changeFavoritePin(state,'daily','limit'),false);
  assert.equal(atLimit('limit',6),true);
  assert.equal(atLimit('six',6),false);
  changeFavoritePin(state,'reports','limit',true);
  assert.ok(changeFavoritePin(state,'daily','limit'));
  assert.equal(changeFavoritePin(state,'reports','limit',true),false);
  assert.equal(importantIds(state).length,6);
  assert.equal(state.pinned.length,7);
});

test('Оба способа используют порог 4 или 6 и сохраняют лишние карточки при смене режима', () => {
  const state=loadPreferences();
  const fav=state.menuFavorites;
  for (let i=0;i<7;i++) {
    state.pins.menu.push({id:'item-main-0-'+i,color:'Синий'});
    changeFavoritePin(fav,fav.order[i],'six');
    for (const [layout,max] of [['four',4],['six',6],['limit',6]]) {
      state.layout=layout;
      for (const html of [important(state,'menu'),menuImportant(fav,'menu',[],layout)]) {
        assert.equal(html.includes('carousel'),layout!=='limit' && i>=max);
        assert.equal(html.match(/important-card/g).length,layout==='limit'?Math.min(6,i+1):i+1);
      }
    }
  }
});

test('Удаление исходного избранного и пользовательское название сохраняются после загрузки', () => {
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let saved;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>saved,setItem:(_,value)=>{saved=value;}
  }});
  try {
    const state=loadPreferences(), fav=state.menuFavorites;
    changeFavoritePin(fav,'reports','four');
    changeFavoritePin(fav,'daily','four');
    fav.names.daily='<b>Отчет</b>';
    removeFavorite(fav,'reports');
    Object.assign(state,{layout:'six',split:false,searchIcons:false});
    assert.ok(savePreferences(state));
    const restored=loadPreferences();
    assert.deepEqual(restored,state);
    assert.equal(favoriteName('daily',restored.menuFavorites),'<b>Отчет</b>');
    assert.doesNotMatch(menuImportant(restored.menuFavorites),/<b>|reports/);
    assert.ok(!restored.menuFavorites.order.includes('reports'));
  } finally {
    if (prev) Object.defineProperty(globalThis,'localStorage',prev);
    else delete globalThis.localStorage;
  }
});

test('Глобальный поиск и выбор избранного используют те же совпадения без флажков', () => {
  const fav=loadPreferences().menuFavorites;
  const results=adding=>panelRows({key:'search',q:'отчЁт',adding},createSession(),[],fav);
  const plain=results(false),add=results(true);
  assert.equal(plain.match(/<mark>/g).length,add.match(/<mark>/g).length);
  assert.match(plain,/command:item-time-0-0/);
  assert.match(add,/addFavorite:item-time-0-0/);
  assert.match(add,/Уже в избранном/);
  assert.doesNotMatch(add,/check-on|role="checkbox"/);
  assert.match(add,/pie-chart.svg/);
  assert.match(add,/add-circle.svg/);
});

test('Во всех шести шторках можно выбрать конкретную одноименную команду из другого раздела',()=>{
  const state=loadPreferences();
  for (const key of ['pick','groups','items','pinSections','pinGroups','pinItems']) {
    const pins=key.startsWith('pin');
    const layer={key,q:'мои отчёты',section:'docs',index:1};
    const page={key:pins?'pinEdit':'add'};
    const html=sectionSheet(layer,page,state);
    assert.match(html,/type="search"/);
    assert.match(html,/Главное \/ Главное/);
    assert.match(html,/Учет времени \/ Учет времени/);
    assert.match(html,new RegExp((pins?'pinChoose':'pickCommand')+':item-time-0-0'));
    assert.equal(html.match(/<mark>/g).length,2);
    assert.match(pickerContent({...layer,q:'нет такой команды'},page,state),/Ничего не найдено/);
  }
});

test('Поиск учитывает занятые позиции и оставляет текущую команду при редактировании',()=>{
  const state=loadPreferences(), id='item-time-0-0';
  const layer={key:'pick',q:'отчет'};
  assert.doesNotMatch(pickerContent(layer,{},state,[{id}]),/pickCommand:item-time-0-0/);
  assert.match(pickerContent(layer,{original:id},state,[{id}]),/pickCommand:item-time-0-0/);
  state.hidden.push(id);
  assert.doesNotMatch(pickerContent({key:'pinGroups',q:'отчет'},{},state),/pinChoose:item-time-0-0/);
});

test('Управление всеми карточками доступно и из пустого раздела после первого сохранения',()=>{
  const state=loadPreferences();
  assert.equal(state.swipePin,false);
  assert.doesNotMatch(important(state,'main'),/menuPins/);
  state.pins.menu.push({id:'item-time-0-0',color:'Синий'});
  assert.match(important(state,'main'),/newPin.*menuPins/);
  assert.doesNotMatch(menuImportant(state.menuFavorites),/newPin|menuPins/);
});
