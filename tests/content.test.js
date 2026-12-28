'use strict';
/**
 * 内容完整性校验
 * 65 个知识点 / 7 章 / 63 段语音是本项目的交付底数：任何一条对不上，页面就会出现空章节或哑巴知识点。
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

/** 从单文件里取出一个数组字面量并求值（只用于测试，不进入运行时） */
function readLiteral(name) {
  const at = html.indexOf(`const ${name}`);
  assert.ok(at > 0, `找不到 ${name}`);
  const start = html.indexOf('[', at);
  const end = html.indexOf('\n];', start);
  assert.ok(end > start, `${name} 没有正常结束`);
  return eval('(' + html.slice(start, end + 2) + ')');
}

const POINTS = readLiteral('POINTS');
const CHAPTERS = readLiteral('CHAPTERS');

test('知识点共 65 条', () => {
  assert.equal(POINTS.length, 65);
});

test('知识点 id 唯一', () => {
  assert.equal(new Set(POINTS.map((p) => p.id)).size, POINTS.length);
});

test('知识点名称唯一', () => {
  assert.equal(new Set(POINTS.map((p) => p.name)).size, POINTS.length);
});

test('章节号落在 1–7，且每章至少 3 个知识点', () => {
  const dist = {};
  POINTS.forEach((p) => {
    assert.ok(Number.isInteger(p.ch) && p.ch >= 1 && p.ch <= 7, `${p.id} 章节号非法：${p.ch}`);
    dist[p.ch] = (dist[p.ch] || 0) + 1;
  });
  for (let ch = 1; ch <= 7; ch++) {
    assert.ok((dist[ch] || 0) >= 3, `第 ${ch} 章只有 ${dist[ch] || 0} 个知识点`);
  }
});

test('难度分级取值受控', () => {
  const allowed = new Set(['了解', '理解', '会用', '掌握', '掌握（本章核心）', '掌握（本章总纲）']);
  POINTS.forEach((p) => assert.ok(allowed.has(p.lv), `${p.id} 的分级非法：${p.lv}`));
});

test('九个正文字段全部非空', () => {
  const fields = ['id', 'name', 'lv', 'talk', 'why', 'strict', 'up', 'down', 'pit'];
  POINTS.forEach((p) => {
    fields.forEach((k) => {
      assert.ok(typeof p[k] === 'string' && p[k].trim().length > 0, `${p.id} 缺少 ${k}`);
    });
  });
});

test('严格表述里没有占位文字', () => {
  POINTS.forEach((p) => {
    assert.doesNotMatch(p.strict, /TODO|待补|xxx|待填/i, `${p.id} 的严格表述是占位符`);
  });
});

test('七章目录与知识点章节号双向一致', () => {
  assert.equal(CHAPTERS.length, 7);
  CHAPTERS.forEach((c) => {
    assert.ok(typeof c.name === 'string' && c.name.trim().length > 0);
    assert.ok(POINTS.some((p) => p.ch === c.n), `第 ${c.n} 章没有知识点`);
  });
});

test('被引用的 63 段语音全部存在于 audio 目录', () => {
  const refs = [...new Set([...html.matchAll(/'([^']*\.mp3)'/g)].map((m) => m[1]))];
  assert.equal(refs.length, 63);
  refs.forEach((r) => {
    assert.ok(fs.existsSync(path.join(ROOT, r)), `音频缺失：${r}`);
  });
});

test('音频路径遵循「第 N 章 / 第 N 章 NN_名称」的命名约定', () => {
  const refs = [...new Set([...html.matchAll(/'([^']*\.mp3)'/g)].map((m) => m[1]))];
  refs.forEach((r) => {
    const m = r.match(/^audio\/第(\d)章\/第(\d)章(\d{2})_[^/]+\.mp3$/);
    assert.ok(m, `命名不合约定：${r}`);
    assert.equal(m[1], m[2], `章号不一致：${r}`);
  });
});

test('单文件自包含：无外部脚本、样式与网络地址', () => {
  assert.equal((html.match(/<script\s+src=/g) || []).length, 0);
  assert.equal((html.match(/<link[^>]+stylesheet/gi) || []).length, 0);
  assert.equal((html.match(/https?:\/\//g) || []).length, 0);
  assert.equal((html.match(/fetch\s*\(/g) || []).length, 0);
});

test('四个视图与声音开关齐备', () => {
  ['v-dash', 'v-know', 'v-drill', 'v-ref', 'snd', 'rail', 'main'].forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `缺少视图节点 #${id}`);
  });
  ['renderDash', 'renderKnow', 'renderDrill', 'renderRef', 'playAudio', 'buildQ'].forEach((fn) => {
    assert.ok(html.includes(`function ${fn}`), `缺少函数 ${fn}`);
  });
});
