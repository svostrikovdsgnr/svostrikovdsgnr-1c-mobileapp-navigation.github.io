import { titles } from './catalog.js';
import { objects, hasFavorite, favoriteName, favoriteCommand } from './preferences.js';
import { commands, breadcrumb, contains, label, normalize, searchMenu } from './navigation.js';
import { action, back, close, empty, group, header, img, join, placeholderTool, primary,
  row, rule, text, tool, searchBar, highlight, escapeText } from './ui.js';

const person='Овчаренко Евгений Викторович';
const statuses=['Доступен','Занят','Отошел','Не беспокоить','Не в сети'];

export function createSession() {
  const entry=title=>({title,time:'12:22'});
  return {
    recent:['Мои документы','Календарь','Мои отчеты','Задачи мне'],
    today:['Мои отчеты','Почта'].map(entry),
    yesterday:['Шаблоны писем','Видеозвонок'].map(entry),
    status:statuses[0], notification:true
  };
}

export function rememberQuery(session,value) {
  const q=value.trim();
  if (!q) return;
  session.recent=[q,...session.recent.filter(item=>normalize(item)!==normalize(q))].slice(0,12);
}

export function rememberVisit(session,title) {
  const time=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  session.today=[{title,time},...session.today.filter(item=>item.title!==title)].slice(0,50);
}

export function sectionResults(q,hidden) {
  return join(searchMenu(q,hidden),({section,items,titleMatch})=>{
    const title=titleMatch?row('resultSection:'+section,highlight(label(section),q),section,true):'';
    const rows=join(items,id=>row('command:'+id,highlight(label(id),q)));
    return title ? '<section>'+title+rows+'</section>' : group(label(section),rows);
  });
}

export function commandIcon(id) {
  const {group,name,section}=commands[id];
  if (group==='Создать') return 'add-circle';
  if (group==='Сервис') return 'tools';
  if (group==='Отчеты' || /отч[её]т/i.test(name)) return 'pie-chart';
  if (group==='Информация') return 'info';
  if (group==='Прочее') return 'search-other';
  return section;
}

function searchRows(layer,session,hidden,favorites) {
  const q=layer.q.trim();
  const recent=join(session.recent,(value,index)=>!q || contains(value,q)?
    row('recent:'+index,highlight(value,q),'time'):'');
  if (!q) return '<h2>История</h2>'+recent;
  const adding=layer.adding;
  const matches=(name,path)=>contains(name,q)||contains(path,q);
  const result=(id,name,path,icon,act)=>{
    const exists=adding && favorites && hasFavorite(favorites,id);
    const title=highlight(name,q)+'<small>'+highlight(path,q)+'</small>';
    const plus=adding && !exists?img('important-add','small'):'';
    return action(adding?'addFavorite:'+id:act,img(icon,'small')+text(title)+plus,
      'row detail result',exists?'disabled aria-label="Уже в избранном"':'');
  };
  const items=Object.keys(commands).filter(id=>!hidden.includes(id) && matches(label(id),breadcrumb(id)));
  const nav=join(items,id=>result(id,label(id),breadcrumb(id),commandIcon(id),'command:'+id));
  const other=join(Object.entries(objects),([id,[name,path,icon]])=>{
    if (!matches(name,path)) return '';
    const glyph=({search:'find',history:'time',more:'order-more',profile:'user'})[icon] || icon ||
      (path==='Контакты'?'user':id==='contract'?'info':id==='project'?'team':id==='videoCall'?'call':path==='Документы'?'docs':'chat');
    return result(id,name,path,glyph,'object:'+id);
  });
  const aliases=join(Object.entries(favorites?.names || {}),([id,name])=>{
    const target=favoriteCommand(id);
    return !hidden.includes(target) && contains(name,q) && !contains(favoriteName(id),q)
      ? result(id,name,'Избранное','star','favorite:'+id):'';
  });
  return [nav && group('Пункты навигации',nav),
    (recent || other || aliases) && group('Другие совпадения',recent+other+aliases)].filter(Boolean).join(rule) || empty;
}

function historyRows(layer,session) {
  const day=(name,items,key)=>{
    const rows=join(items,({title,time},index)=>contains(title,layer.q)
      ?action(key+':'+index,text(highlight(title,layer.q))+`<time>${time}</time>`,'row'):'');
    return rows ? `<h2>${name}</h2>${rows}`:'';
  };
  return day('Сегодня',session.today,'today')+day('Вчера',session.yesterday,'yesterday') || empty;
}

export function panelRows(layer,session,hidden,favorites) {
  if (layer.key==='search') return searchRows(layer,session,hidden,favorites);
  if (layer.key==='history') return historyRows(layer,session);
  if (!session.notification) return '<p class="empty">Нет оповещений</p>';
  return action('list:'+person,img('asya','avatar')+
    `<span><strong>${person}</strong><span>Текст сообщения</span><time>12:22</time></span>`,'notification');
}

export function tallPanel(layer,session,hidden,content) {
  const {key,direct}=layer;
  let heading;
  if (key==='search') heading=searchBar(layer.adding?'Поиск по приложению':'Поиск',true);
  else if (key==='history') heading=header(titles.history,direct?close():back())+searchBar('Поиск по истории');
  else heading=header(titles.alert,direct?close():back(),
    session.notification?tool('clear-alerts','Очистить оповещения','clearAlerts'):placeholderTool('clear-alerts','Очистить оповещения'));
  return `<div class="shade"><div class="sheet tall ${key}" role="dialog" aria-modal="true" aria-label="${titles[key]}">
    ${heading}<div class="sheet-body">${content ?? panelRows(layer,session,hidden)}</div></div></div>`;
}

export function confirmClear() {
  return `<div class="shade center"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Очистить оповещения">
    <h2>Очистить оповещения?</h2><p>Все оповещения будут удалены.</p>
    ${primary('deleteAlerts','Очистить')}${primary('back','Отмена',true,'secondary')}</div></div>`;
}

export function discussionPanel(direct) {
  return header(titles.people,direct?close():back())+
    row('open:chat','Обсуждения','chat')+
    row('list:Новое обсуждение','Новое обсуждение','new-talk')+
    row('list:Видеозвонок','Видеозвонок','call')+rule+
    row('list:История сообщений','История сообщений','messages')+
    row('list:Настройки','Настройки','chat-settings');
}

export function accountPanel(session) {
  const field=`<div class="select">${img('account-info')}#####</div>`;
  return `<div class="account-info">${img('account')}<div><strong>${person}</strong><p>ОвчаренкоЕВ</p></div></div>
    ${field}${field}
    <label class="select">${img('account-status')}
      <select aria-label="Статус">${join(statuses,s=>`<option ${session.status===s?'selected':''}>${s}</option>`)}</select>
      ${img('down')}
    </label>`+primary('logout',img('sign-out')+'Завершить работу и выйти',true,'danger');
}
