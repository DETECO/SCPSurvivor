const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const css = fs.readFileSync('css/archivo-paneles.css','utf8');
const base = fs.readFileSync('css/technical.css','utf8');
const hotfix = css.slice(css.indexOf('/* F1 responsive hotfix'));
const block = selector => {
  let start = hotfix.indexOf(selector + ' {');
  if(start<0) start=hotfix.indexOf(selector.replace('#operations-menu',':is(#operations-menu,#technical-pause)')+' {');
  assert.ok(start >= 0, selector);
  return hotfix.slice(start, hotfix.indexOf('}', start));
};
test('safe area inherited from main; Terminal stays within viewport', () => {
  assert.match(base,/main\{position:absolute;inset:env\(safe-area-inset-top\) env\(safe-area-inset-right\) env\(safe-area-inset-bottom\) env\(safe-area-inset-left\)/);
  const root = block('#technical-ready:has(#operations-menu [data-screen=settings]:not([hidden]))');
  assert.match(root,/height:100%; max-height:100%/);
  assert.match(root,/padding:6px/);
  assert.doesNotMatch(root,/100dvh|safe-area-inset/);
  assert.match(block('#operations-menu [data-screen=settings] .f1-terminal'),/grid-template-rows:max-content max-content minmax\(0,1fr\) max-content/);
});
test('header escapes HUD fixed height and pointer blocking; four tabs plus independent footer', () => {
  const header = block('#operations-menu .f1-terminal .f1-header');
  assert.match(header,/height:auto/);
  assert.match(header,/pointer-events:auto/);
  assert.match(block('#operations-menu .f1-terminal .f1-title'),/32px minmax\(0,1fr\) max-content/);
  assert.match(block('#operations-menu .f1-terminal .f1-exit'),/width:auto; min-width:48px/);
  assert.match(block('#operations-menu .f1-terminal .f1-tabs'),/repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(block('#operations-menu .f1-terminal .f1-tabs button'),/min-height:44px/);
  assert.match(block('#operations-menu .f1-terminal .f1-scroll'),/overflow-x:hidden; overflow-y:auto/);
  assert.match(block('#operations-menu .f1-terminal .f1-footer'),/height:auto/);
  assert.match(block('#operations-menu .f1-terminal .f1-actions button'),/min-height:44px/);
});
test('conservative geometry budget: portrait and landscape, safe area and Safari chrome', () => {
  // Budget only: no browser/DOM layout or actual safe-area measurements.
  const cases = [
    {w:390,h:844,top:47,bottom:34,left:0,right:0,short:false},
    {w:844,h:390,top:0,bottom:21,left:47,right:47,short:true},
    {w:844,h:320,top:0,bottom:21,left:47,right:47,short:true}
  ];
  for (const v of cases) {
    const innerWidth = v.w-v.left-v.right-12-2;
    const innerHeight = v.h-v.top-v.bottom-12-4;
    const tabWidth = (innerWidth-16-12)/4;
    // Reserve up to 3 lines of title/feedback, 54 px of tabs, and 80 px of actions.
    const bodyBudget = innerHeight-(v.short?82:96)-54-80;
    assert.ok(tabWidth>=78,JSON.stringify(v));
    assert.ok(bodyBudget>=65,JSON.stringify(v));
    console.log(`budget ${v.w}x${v.h}: tab ${tabWidth}px, scroll body >= ${bodyBudget}px (estimated)`);
  }
});
test('source and built HTML invalidate old stylesheet cache and identify the compiled bundle', () => {
  for (const name of ['dev.html','index.html']) assert.match(fs.readFileSync(name,'utf8'),/archivo-paneles\.css\?v=7/);
  assert.match(fs.readFileSync('index.html','utf8'),/app\.min\.js\?v=[0-9a-f]{10}/);
});

test('pause uses the same scroll contract in the existing safe-area viewport',()=>{assert.match(hotfix,/#f1-pause-host \.f1-terminal[^}]+grid-template-rows:max-content max-content minmax\(0,1fr\) max-content/);assert.match(hotfix,/:is\(#operations-menu,#technical-pause\) \.f1-terminal \.f1-header/);});
