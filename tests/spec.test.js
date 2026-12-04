const {test} = require('node:test');
const assert = require('node:assert/strict');
const {normalize} = require('../plugin/PrototypeBridge.sketchplugin/Contents/Sketch/spec');
const sample = require('../examples/pocket-flow.json');
function basic() { return {version:1, project:'test', nodes:[{id:'screen',type:'artboard',parent:'$page',frame:{x:0,y:0,width:390,height:844}}]}; }
test('sample expands reusable components, overrides, tokens and navigation without mutating input', () => {
  const before = JSON.stringify(sample);
  const result = normalize(sample);
  const label = result.nodes.find(n => n.id === 'home.cta.label');
  assert.equal(label.text, 'Open Weekend Fund');
  assert.equal(label.style.textColor, '#FFFFFF');
  assert.equal(label.parent, 'home.cta');
  assert.equal(result.nodes.filter(n => n.type === 'artboard').length, 4);
  assert.equal(JSON.stringify(sample), before);
});
test('sorts children behind parents regardless of declaration order', () => {
  const s=basic(); s.nodes.unshift({id:'label',type:'text',parent:'screen',text:'Hello'});
  assert.deepEqual(normalize(s).nodes.map(n=>n.id), ['screen','label']);
});
test('rejects parent cycles and unsupported parent types', () => {
  const s=basic(); s.nodes.push({id:'one',type:'group',parent:'two'}, {id:'two',type:'group',parent:'one'});
  assert.throws(()=>normalize(s), /cycle/);
  s.nodes=[{id:'one',type:'text',parent:'$page'}]; assert.throws(()=>normalize(s), /Only artboards/);
});
test('rejects duplicate IDs, missing references and unknown properties', () => {
  let s=basic(); s.nodes.push({...s.nodes[0]}); assert.throws(()=>normalize(s), /duplicate/);
  s=basic(); s.nodes[0].flow='missing'; assert.throws(()=>normalize(s), /Flow/);
  s=basic(); s.nodes[0].typo=true; assert.throws(()=>normalize(s), /unknown property/);
  s=basic(); s.start='missing'; assert.throws(()=>normalize(s), /start/);
});
test('rejects unsafe paths, invalid geometry, styles, and template overrides', () => {
  let s=basic(); s.nodes[0].id='../screen'; assert.throws(()=>normalize(s), /Invalid/);
  s=basic(); s.nodes[0].frame.width=-1; assert.throws(()=>normalize(s), /dimensions/);
  s=basic(); s.styles={bad:{fontSize:0}}; assert.throws(()=>normalize(s), /fontSize/);
  s=JSON.parse(JSON.stringify(sample)); s.nodes.find(n=>n.type==='component').overrides.missing={text:'x'};
  assert.throws(()=>normalize(s), /Unknown component override/);
});
test('asset nodes resolve only declared local assets with supported fit', () => {
  const s=basic(); s.assets={art:{path:'assets/intro.webp',monochrome:true}}; s.fonts=['fonts/body.otf'];
  s.nodes.push({id:'art',type:'image',parent:'screen',asset:'art',fit:'contain',frame:{x:0,y:0,width:100,height:100}});
  assert.equal(normalize(s).assets.art.monochrome,true);
  s.nodes[1].asset='missing'; assert.throws(()=>normalize(s), /Unknown asset/);
  s.nodes[1].asset='art'; s.nodes[1].fit='cover'; assert.throws(()=>normalize(s), /fit/);
  s.nodes[1].fit='contain'; s.assets.art.path='https://example.com/a.png'; assert.throws(()=>normalize(s), /Remote/);
});
