'use strict';
/**
 * 图解校验
 * 26 张微积分图解全部是内联手绘 SVG：与暗色界面同一套线条、离线可用、无版权问题。
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const figStart = html.indexOf('FIGS[');
const figBlock = html.slice(figStart, html.indexOf('/* ----------', figStart + 10));

const figKeys = [...figBlock.matchAll(/FIGS\['([^']+)'\]/g)].map((m) => m[1]);
const pointIds = [...html.slice(html.indexOf('const POINTS')).matchAll(/\{id:'([^']+)'/g)].map((m) => m[1]);

test('每个图解键都对应一个真实知识点 id', () => {
  assert.ok(figKeys.length > 0);
  const dangling = figKeys.filter((k) => !pointIds.includes(k));
  assert.deepEqual(dangling, []);
});

test('图解共 26 张', () => {
  assert.equal(figKeys.length, 26);
});

test('图解统一由 SVG(320,140,…) 生成，保证同一画幅比例', () => {
  const calls = (figBlock.match(/SVG\(320,140/g) || []).length;
  assert.equal(calls, figKeys.length);
});

test('图解使用真实的几何元素绘制，而不是占位方块', () => {
  const elements = ['path', 'circle', 'line', 'polyline', 'polygon', 'rect', 'ellipse'];
  const total = elements.reduce((n, tag) => n + (figBlock.match(new RegExp(`<${tag}`, 'g')) || []).length, 0);
  assert.ok(total >= 20, `绘制元素只有 ${total} 个`);
  // 曲线 / 面积 / 坐标系三类绘图辅助是图解的地基，必须存在
  ['const SVG', 'fcurve', 'farea', 'panel'].forEach((needle) => {
    assert.ok(html.includes(needle), `缺少绘图辅助 ${needle}`);
  });
});

test('39 个知识点暂无配图，且与配图项不重叠', () => {
  const unfigured = pointIds.filter((id) => !figKeys.includes(id));
  assert.equal(unfigured.length, 39);
  assert.equal(new Set(unfigured).size, unfigured.length);
});

test('图解是内联字符串，不引用任何外部资源', () => {
  assert.doesNotMatch(figBlock, /https?:\/\//);
  assert.doesNotMatch(figBlock, /<image/);
  assert.doesNotMatch(figBlock, /xlink:href/);
});
