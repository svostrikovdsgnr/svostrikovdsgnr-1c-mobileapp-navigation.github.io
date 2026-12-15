export const join = (items, fn) => items.map(fn).join('');
export const img = (name, cls = '') => {
  const ext = ['profile','asya','karpov','darvish'].includes(name) ? 'png' : 'svg';
  return `<img class="${cls}" alt="" draggable="false" src="./assets/${name}.${ext}">`;
};
export const action = (act, content, cls='', attrs='') =>
  `<button type="button" data-act="${act}" class="${cls}" ${attrs}>${content}</button>`;
export const tool = (icon, name, act) => action(act, img(icon), 'tool', `aria-label="${name}"`);
export const placeholderTool = (icon, name) => `<button type="button" class="tool" aria-label="${name}" disabled>${img(icon)}</button>`;
export const close = () => tool('close','Закрыть','back');
export const back = () => tool('back','Назад','back');
export const arrow = img('right');
export const rule = '<hr>';
export const text = title => `<span class="text">${title}</span>`;
export const card = html => `<div class="card">${html}</div>`;
export const header = (name, leading=close(), tools='') =>
  `<header>${leading}<h1>${name}</h1>${tools}</header>`;
export const row = (act, name, icon, next=false) =>
  action(act, (icon ? img(icon,'small') : '') + text(name) + (next ? arrow : ''), 'row');
export const group = (title, html) => `<section><h2>${title}</h2>${html}</section>`;
export const primary = (act,title,enabled=true,kind='primary') =>
  action(act,title,'wide '+kind,enabled?'':'disabled');
export const picker = (title, act, value, hint, prefix='') => `<div class="field"><p>${title}</p>
    ${action(act,prefix+text(value || hint)+img('down'),'select'+(value?'':' placeholder'))}</div>`;
export const empty = '<p class="empty">Ничего не найдено</p>';
export const gripButton = (id,name) => action('handle:'+id,img('handle'),'grip',
      `aria-label="Переместить ${name}" title="Перетащите или нажмите для выбора позиции"`);

