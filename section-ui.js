import { sectionIds } from './catalog.js';
import { commands, label, breadcrumb, contains } from './navigation.js';
import { groups, colors, visiblePins, favoriteName, favoriteCommand, favoritePath, importantIds, displayed } from './preferences.js';
import { searchBar, highlight, empty, escapeText, join, img, action, tool, placeholderTool, close, back, rule, text, header, row, group, primary, picker, arrow, gripButton } from './ui.js';

export const swatch = color => `<span class="swatch" style="background:${colors[color] || 'var(--surface)'}"></span>`;
const caption = (name,sub) => `<span class="text">${name}<small>${sub}</small></span>`;
const hint = text => `<p class="hint">${text}</p>`;
export const menuPinsTitle='Настройка важных пунктов меню';
const intro = '<h2>Закрепленные пункты отображаются в общем меню и в отдельных разделах</h2>';

function cardText(title,subtitle) {
  return `<span class="card-name">${title}</span><span class="card-source">${subtitle}</span>`;
}
function cardContent(id,section) {
  if (!id) return cardText('Пункт не выбран','Подраздел');
  return cardText(label(id),section==='menu'?breadcrumb(id):commands[id].group);
}
function cardGroup(count,cards,viaFavorites,layout,hasPins=false) {
  const act=viaFavorites?'manageFavorites':'newPin';
  const hint=viaFavorites
    ? 'Закрепите нужные пункты в меню через «Избранное», чтобы они были под рукой'
    : 'Закрепите нужные пункты меню, чтобы они были под рукой';
  const control=tool('important-add',viaFavorites?'Добавить из избранного':'Новое закрепление',act)+
    (hasPins?tool('gear','Настройка закрепления','menuPins'):'');
  return group('Важные<span class="card-tools">'+control+'</span>',`<div class="important ${count>(layout==='four'?4:6)?'carousel':''}">${cards || action(act,hint,'card pin-hint')}</div>`);
}

export function menuImportant(state,section='menu',hidden=[],layout='four') {
  const ids=displayed(importantIds(state),layout).filter(id=>{
    const command=favoriteCommand(id);
    return !hidden.includes(command) && (section==='menu'||(commands[command]?.section || id)===section);
  });
  return cardGroup(ids.length,join(ids,id=>action('favorite:'+id,
    cardText(escapeText(favoriteName(id,state)),favoritePath(id)),'important-card favorite-card',
    `style="background:${colors[state.cardColors[id]] || 'var(--surface)'}"`)),true,layout);
}

export function important(state,section) {
  const menu=displayed(state.pins.menu,state.layout);
  const list=visiblePins({...state,pins:{menu}},section);
  const cards=join(list,({id,color})=>action('command:'+id,
    cardContent(id,list.length===1?'menu':section),'important-card',`style="background:${colors[color]}"`));
  return cardGroup(list.length,cards,false,state.layout,state.pins.menu.length>0);
}

export function sectionTitle(page) {
  const titles = {
    visibility:'Скрытие элементов списка', pins:'Настройка закрепления',
    pinOrder:'Настройка порядка закрепленных',
    pinEdit:page.original?'Изменение закрепления':'Новое закрепление'
  };
  return titles[page.key];
}

export function sectionHeader(page,state) {
  if (page.key==='visibilityEdit') {
    const all = page.draft.length===page.ids.length;
    return header(page.title,back(),action('toggleAll',all?'Показать все':'Скрыть все','cancel bulk'));
  }
  const tools = page.key!=='pins' ? '' : visiblePins(state,page.section).length>1
    ? tool('sort','Настроить порядок','pinOrder') : placeholderTool('sort','Настроить порядок');
  return header('',close(),tools)+`<h1 class="large-title">${sectionTitle(page)}</h1>`;
}

function visibilityRows(page) {
  const part = hidden => {
    const ids=page.ids.filter(id=>page.draft.includes(id)===hidden);
    const title=(hidden?'Скрыты':'Показаны в разделе')+' · '+ids.length;
    const rows=join(ids,id=>action('visibilityToggle:'+id,text(label(id))+img(hidden?'hidden':'visible','small'),
      'row',`aria-label="${hidden?'Показать':'Скрыть'} ${label(id)}"`));
    return group(title,rows || hint(hidden
      ? 'Нет скрытых пунктов. Нажмите на глаз рядом с пунктом, чтобы скрыть его.'
      : 'Все пункты скрыты. Нажмите на перечеркнутый глаз, чтобы вернуть пункт.'));
  };
  return part(false)+rule+part(true);
}

function pinOptions(page,state,section) {
  const pins=state.pins.menu;
  return groups(section).map(group=>({
    name:group.name,
    ids:group.ids.filter(id=>!state.hidden.includes(id) && (id===page.original || !pins.some(p=>p.id===id)))
  }));
}

function availableSections(page,state) {
  return sectionIds.filter(section=>pinOptions(page,state,section).some(group=>group.ids.length));
}

export function sectionBody(page,state) {
  const {key,section,id,color}=page;
  if (key==='visibility') return join(groups(section),({name,ids},i)=>{
    const hidden=ids.filter(id=>state.hidden.includes(id)).length;
    return action('visibilityEdit:'+i,caption(name,`Отображается: ${ids.length-hidden}, Скрыто: ${hidden}`)+arrow,'row');
  });
  if (key==='visibilityEdit') return visibilityRows(page);
  if (key==='pinEdit') {
    const value=id && label(id)+' / '+breadcrumb(id);
    return picker('Пункт списка','pinSections',value,'Выберите пункт')+
      picker('Цвет фона карточки','pinColors',color,'Выберите цвет фона карточки',color?swatch(color):'')+
      `<h2>Предпросмотр</h2><div class="important-card" style="background:${colors[color] || 'var(--surface)'}">${cardContent(id,section)}</div>`;
  }
  const list=visiblePins(state,'menu');
  const sorting=key==='pinOrder';
  const heading=sorting?'<h2>'+('Укажите порядок отображения закрепленных пунктов')+'</h2>':intro;
  if (!list.length) return heading;
  const items=sorting?page.draft:list.map(pin=>pin.id);
  const rows=join(items,id=>{
    const pin=list.find(item=>item.id===id);
    const content=swatch(pin.color)+caption(label(id),breadcrumb(id));
    if (!sorting) return action('pinEdit:'+id,content+img('edit-pin','small'),'row');
    return `<div class="option" data-item="${id}">${content}${gripButton(id,label(id))}</div>`;
  });
  return heading+'<div>'+rows+'</div>';
}

export function sectionFooter(page,state) {
  switch(page.key) {
    case 'visibilityEdit':
      return primary('visibilityApply','Применить',
        page.ids.some(id=>state.hidden.includes(id)!==page.draft.includes(id)));
    case 'pins':
      return primary('pinEdit','Добавить',availableSections(page,state).length>0);
    case 'pinEdit': {
      const prev=state.pins[page.section].find(pin=>pin.id===page.original);
      const changed=page.id!==prev?.id || page.color!==prev?.color;
      return primary('pinSave','Сохранить',!!page.id && !!page.color && changed)+
        (prev?primary('pinDelete',img('trash','small')+'Удалить из закрепленных',true,'danger'):'');
    }
    case 'pinOrder': return primary('pinReorder','Сохранить');
    default: return '';
  }
}

const commandPickers=['pick','groups','items','pinSections','pinGroups','pinItems'];
export const isCommandPicker=key=>commandPickers.includes(key);

// На каждом уровне поиск обращается ко всему каталогу допустимых команд.
export function pickerContent(layer,page,state,custom=[]) {
  const {key,section,index}=layer;
  const pins=key.startsWith('pin');
  const branch=id=>pins?pinOptions(page,state,id):groups(id);
  const select=pins?'pinChoose:':'pickCommand:';
  const q=layer.q?.trim();
  if (q) {
    const used=new Set(custom.map(item=>item.id).filter(id=>id!==page.original));
    const matches=join(sectionIds,id=>{
      const items=branch(id).flatMap(group=>group.ids).filter(item=>!used.has(item) &&
        (contains(label(item),q)||contains(breadcrumb(item),q)));
      return join(items,item=>action(select+item,img(id,'small')+
        text(highlight(label(item),q)+'<small>'+highlight(breadcrumb(item),q)+'</small>'),'row detail result'));
    });
    return matches || empty;
  }
  if (!section) return join(pins?availableSections(page,state):sectionIds,
    id=>row((pins?'pinGroups:':'pickSection:')+id,label(id),id,true));
  const list=branch(section);
  if (index===undefined) return join(list,({name,ids},i)=>
    ids.length?row((pins?'pinItems:':'pickGroup:')+i,name,null,true):'');
  return join(list[index].ids,id=>row(select+id,label(id)));
}

export function sectionSheet(layer,page,state,custom=[]) {
  if (isCommandPicker(layer.key)) {
    const {section,index}=layer;
    const title=!section?'Выберите раздел меню':index===undefined?label(section):groups(section)[index].name;
    return header(title,section?back():close())+searchBar('Поиск')+
      '<div class="sheet-body">'+pickerContent(layer,page,state,custom)+'</div>';
  }
  switch(layer.key) {
    case 'sectionSettings': return header('Настройка раздела',back())+
      row('section:visibility','Настройка скрытия элементов списка','eye');
    case 'pinColors': return header('Цвет фона карточки')+
      join(Object.keys(colors),color=>action('pinColor:'+color,swatch(color)+text(color),'row'));
  }
}

export function deleteDialog() {
  return `<div class="shade center"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Удаление закрепления">
    <h2>Удаление закрепления в списке</h2><p>Вы действительно хотите удалить закрепление?</p>
    ${primary('pinRemove','Да, удалить')}${primary('back','Нет, оставить',true,'secondary')}</div></div>`;
}
