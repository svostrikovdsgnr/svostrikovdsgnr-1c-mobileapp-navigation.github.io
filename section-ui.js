import { sectionIds } from './catalog.js';
import { commands, label } from './navigation.js';
import { groups, colors, visiblePins, favorites, favoriteSources } from './preferences.js';
import { join, img, action, tool, placeholderTool, close, back, rule, text, header, row, group, primary, picker, arrow, gripButton } from './ui.js';

const swatch = color => `<span class="swatch" style="background:${colors[color]}"></span>`;
const caption = (name,sub) => `<span class="text">${name}<small>${sub}</small></span>`;
const hint = text => `<p class="hint">${text}</p>`;
export const menuPinsTitle='Настройка закрепления важных пунктов меню';
const intro = section => section==='menu'
  ? '<h2>Закрепленные пункты из разных разделов появятся в группе «Важные» вверху меню</h2>'
  : `<h2>Закрепленные пункты показываются карточками вверху раздела «${label(section)}»</h2>`;

function cardText(title,subtitle) {
  return `<span class="card-name">${title}</span><span class="card-source">${subtitle}</span>`;
}
function cardContent(id,section) {
  const general=section==='menu';
  const source=general ? label(commands[id]?.section) : commands[id]?.group;
  return cardText(label(id) || 'Пункт не выбран',source || (general?'Раздел':'Подраздел'));
}
function cardGroup(count,cards,control='') {
  return group('Важные'+control,`<div class="important ${count>4?'carousel':''}">${cards}</div>`);
}
function pinHint(act,via) {
  return action(act,'Вы можете закрепить важные для вас пункты через '+via,'card pin-hint');
}

export function menuImportant({pinned},sheet=false) {
  const empty=pinned.length===0;
  const control=empty || sheet ? tool(empty?'important-add':'important-edit',
    empty?'Добавить из избранного':'Настроить важные пункты','manageFavorites') : '';
  if (empty) return cardGroup(0,pinHint('manageFavorites','Избранное'),control);
  return cardGroup(pinned.length,join(pinned,id=>action('favorite:'+id,
    cardText(favorites[id],favoriteSources[id]),'important-card favorite-card')),control);
}

export function important(state,section) {
  const list = visiblePins(state,section);
  const general=section==='menu';
  const control=general ? tool(list.length?'important-edit':'important-add',
    list.length?'Настроить важные пункты':'Добавить важные пункты','menuPins') : '';
  if (!list.length) return general
    ? cardGroup(0,pinHint('menuPins','«Сервис и настройки»'),control)
    : cardGroup(0,pinHint('sectionSettings','настройки списка'));
  const cards = join(list,({id,color})=>action('command:'+id,cardContent(id,section),'important-card',
    `style="background:${colors[color]}"`));
  return cardGroup(list.length,cards,control);
}

export function sectionTitle(page) {
  const titles = {
    visibility:'Скрытие элементов списка', pins:page.section==='menu'?menuPinsTitle:'Настройка закрепления',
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
  const pins=state.pins[page.section];
  return groups(section).map(group=>({
    name:group.name,
    ids:group.ids.filter(id=>!state.hidden.includes(id) && (id===page.original || !pins.some(p=>p.id===id)))
  }));
}

function availableSections(page,state) {
  const ids=page.section==='menu'?sectionIds:[page.section];
  return ids.filter(section=>pinOptions(page,state,section).some(group=>group.ids.length));
}

export function sectionBody(page,state) {
  const {key,section,id,color}=page;
  if (key==='visibility') return join(groups(section),({name,ids},i)=>{
    const hidden=ids.filter(id=>state.hidden.includes(id)).length;
    return action('visibilityEdit:'+i,caption(name,`Отображается: ${ids.length-hidden}, Скрыто: ${hidden}`)+arrow,'row');
  });
  if (key==='visibilityEdit') return visibilityRows(page);
  if (key==='pinEdit') {
    const general=section==='menu';
    const value=id && `${label(id)} — ${general?label(commands[id].section):commands[id].group}`;
    return picker(general?'Пункт меню':'Пункт списка',general?'pinSections':'pinGroups',value,'Выберите пункт')+
      picker('Цвет фона карточки','pinColors',color,'Выберите цвет фона карточки',color?swatch(color):'')+
      `<h2>Предпросмотр</h2><div class="important-card" style="background:${colors[color] || 'var(--surface)'}">${cardContent(id,section)}</div>`;
  }
  const list=visiblePins(state,section);
  const sorting=key==='pinOrder';
  const heading=sorting?'<h2>Укажите порядок отображения закрепленных пунктов</h2>':intro(section);
  if (!list.length) return heading;
  const items=sorting?page.draft:list.map(pin=>pin.id);
  return heading+'<div>'+join(items,id=>{
    const pin=list.find(item=>item.id===id);
    const {section:source,group}=commands[id];
    const subtitle=section==='menu' && label(source)!==group ? label(source)+' · '+group : group;
    const content=swatch(pin.color)+caption(label(id),subtitle);
    if (!sorting) return action('pinEdit:'+id,content+img('edit-pin','small'),'row');
    return `<div class="option" data-item="${id}">${content}${gripButton(id,label(id))}</div>`;
  })+'</div>';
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

export function sectionSheet(layer,page,state,hidePins) {
  switch(layer.key) {
    case 'sectionSettings': return header('Настройка раздела',back())+
      (hidePins?'':row('section:pins','Настройка закрепления','pin'))+
      row('section:visibility','Настройка скрытия элементов списка','eye');
    case 'pinSections': return header('Выберите раздел меню')+
      join(availableSections(page,state),id=>row('pinGroups:'+id,label(id),id,true));
    case 'pinGroups': {
      const heading=page.section==='menu'?header(label(layer.section),back()):header('Раздел');
      return heading+join(pinOptions(page,state,layer.section),({name,ids},i)=>
        ids.length?row('pinItems:'+i,name,null,true):'');
    }
    case 'pinItems': {
      const {name,ids}=pinOptions(page,state,layer.section)[layer.index];
      return header(name,back())+join(ids,id=>row('pinChoose:'+id,label(id)));
    }
    case 'pinColors': return header('Цвет фона карточки')+
      join(Object.keys(colors),color=>action('pinColor:'+color,swatch(color)+text(color),'row'));
  }
}

export function deleteDialog() {
  return `<div class="shade center"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Удаление закрепления">
    <h2>Удаление закрепления в списке</h2><p>Вы действительно хотите удалить закрепление?</p>
    ${primary('pinRemove','Да, удалить')}${primary('back','Нет, оставить',true,'secondary')}</div></div>`;
}
