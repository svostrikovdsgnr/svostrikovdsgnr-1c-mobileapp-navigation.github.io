import { sectionIds } from './catalog.js';
import { commands, label, breadcrumb } from './navigation.js';
import { groups, colors, visiblePins, favoriteName, favoriteSource, favoriteCommand, favoritePath, comboFavorites } from './preferences.js';
import { join, img, action, tool, placeholderTool, close, back, rule, text, header, row, group, primary, picker, arrow, gripButton } from './ui.js';

const swatch = color => `<span class="swatch" style="background:${colors[color] || 'var(--surface)'}"></span>`;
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
function cardGroup(count,cards,viaFavorites,combined=false) {
  const act=viaFavorites?'manageFavorites':'menuPins';
  const hint=combined?'Закрепите пункты в избранном или добавьте их в настройке важных пунктов меню':viaFavorites
    ? 'Закрепите нужные пункты в меню через «Избранное», чтобы они были под рукой'
    : 'Закрепите нужные пункты меню, чтобы они были под рукой';
  const control=tool('important-add',viaFavorites?'Добавить из избранного':'Настроить важные пункты',act);
  return group('Важные'+control,`<div class="important ${count>4?'carousel':''}">${cards || action(combined?'manageFavorites':act,hint,'card pin-hint')}</div>`);
}

export function menuImportant({pinned},section='menu',hidden=[]) {
  const ids=pinned.filter(id=>{
    const command=favoriteCommand(id);
    return !hidden.includes(command) && (section==='menu'||commands[command]?.section===section);
  });
  return cardGroup(ids.length,join(ids,id=>{
    const subtitle=section==='menu'?favoriteSource(id):commands[favoriteCommand(id)].group;
    return action('favorite:'+id,cardText(favoriteName(id),subtitle),'important-card favorite-card');
  }),true);
}

export function important(state,section) {
  const list=visiblePins(state,section);
  const combined=state.combined;
  const ids=combined?comboFavorites(state,section):[];
  const fromFavorites=join(ids,id=>action('favorite:'+id,
    cardText(favoriteName(id),favoritePath(id)),'important-card favorite-card',
    `style="background:${colors[combined.cardColors[id]] || 'var(--surface)'}"`));
  const manual=join(list,({id,color})=>action('command:'+id,
    cardContent(id,combined || list.length===1?'menu':section),'important-card',`style="background:${colors[color]}"`));
  return cardGroup(list.length+ids.length,fromFavorites+manual,false,!!combined);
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
  const locked=state.combined?.pinned.map(favoriteCommand) || [];
  return groups(section).map(group=>({
    name:group.name,
    ids:group.ids.filter(id=>!locked.includes(id) && !state.hidden.includes(id) && (id===page.original || !pins.some(p=>p.id===id)))
  }));
}

function availableSections(page,state) {
  return sectionIds.filter(section=>pinOptions(page,state,section).some(group=>group.ids.length));
}

function comboSettings(state,manual) {
  const ids=comboFavorites(state);
  const add=tool('important-add','Перейти в избранное','manageFavorites');
  const rows=join(ids,id=>{
    const name=favoriteName(id);
    const color=action('favoriteColor:'+id,swatch(state.combined.cardColors[id])+caption(name,favoritePath(id)),
      'row',`aria-label="Цвет карточки ${name}"`);
    const unpin=action('favoritePin:'+id,img('pin','small'),'tool',
      `aria-label="Открепить ${name}"`);
    return `<div class="favorite-setting">${color}${unpin}</div>`;
  });
  const help=ids.length?'Нажмите на пункт, чтобы выбрать цвет. Булавка снимает закрепление и оставляет пункт в избранном.'
    :'Нажмите «+» и закрепите пункт в избранном.';
  return group('Из избранного'+add,rows+hint(help))+rule+
    group('Добавленные вручную',manual || hint('Нажмите «Добавить», чтобы закрепить пункт без добавления в избранное.'));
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
  const heading=sorting?'<h2>'+(state.combined?'Порядок пунктов, добавленных вручную':'Укажите порядок отображения закрепленных пунктов')+'</h2>':intro;
  if (!list.length && !state.combined) return heading;
  const items=sorting?page.draft:list.map(pin=>pin.id);
  const rows=join(items,id=>{
    const pin=list.find(item=>item.id===id);
    const content=swatch(pin.color)+caption(label(id),breadcrumb(id));
    if (!sorting) return action('pinEdit:'+id,content+img('edit-pin','small'),'row');
    return `<div class="option" data-item="${id}">${content}${gripButton(id,label(id))}</div>`;
  });
  if (state.combined && !sorting) return comboSettings(state,rows);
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

export function sectionSheet(layer,page,state) {
  switch(layer.key) {
    case 'sectionSettings': return header('Настройка раздела',back())+
      row('section:visibility','Настройка скрытия элементов списка','eye');
    case 'pinSections': return header('Выберите раздел меню')+
      join(availableSections(page,state),id=>row('pinGroups:'+id,label(id),id,true));
    case 'pinGroups': {
      const heading=header(label(layer.section),back());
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
