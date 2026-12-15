import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, sectionIds, standard } from '../catalog.js';
import { commands, toggle, move, searchMenu, allowed, overflow, remainingSections, loadSettings, saveSettings } from '../navigation.js';

test('В каталоге сохранены все разделы, в том числе одноименные команды', () => {
  assert.equal(sectionIds.length, 6);
  assert.equal(Object.keys(commands).length, 132);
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
    assert.deepEqual(loadSettings().tabs,defaults);
    value='{"tabs":["unknown"]}';
    assert.deepEqual(loadSettings().tabs,defaults);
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
