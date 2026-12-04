// Pure validation/expansion shared by Sketch and Node verification.
function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function check(ok, message) { if (!ok) throw new Error(message); }
function keys(value, allowed, where) {
  check(object(value), where + ' must be an object');
  Object.keys(value).forEach(function(key) { check(allowed.indexOf(key) >= 0, where + ': unknown property ' + key); });
}
function id(value) { return typeof value === 'string' && /^[A-Za-z][A-Za-z0-9_.-]{0,99}$/.test(value); }
function style(value) {
  keys(value, ['fills','borders','fontSize','fontFamily','fontWeight','fontStretch','textColor','alignment','lineHeight','kerning','opacity'], 'style');
  if (value.fontStretch !== undefined) check(['compressed','condensed','narrow','expanded','poster'].indexOf(value.fontStretch) >= 0, 'Invalid fontStretch');
  if (value.kerning !== undefined) check(Number.isFinite(value.kerning), 'Invalid kerning');
  ['fontSize','lineHeight'].forEach(function(k) { if (value[k] !== undefined) check(Number.isFinite(value[k]) && value[k] > 0, 'Invalid ' + k); });
  if (value.fontWeight !== undefined) check(Number.isInteger(value.fontWeight) && value.fontWeight >= 0 && value.fontWeight <= 12, 'Invalid fontWeight');
  if (value.opacity !== undefined) check(Number.isFinite(value.opacity) && value.opacity >= 0 && value.opacity <= 1, 'Invalid opacity');
  if (value.fontFamily !== undefined) check(typeof value.fontFamily === 'string', 'Invalid fontFamily');
  if (value.alignment !== undefined) check(['left','center','right','justify'].indexOf(value.alignment) >= 0, 'Invalid alignment');
  function color(c) { check(typeof c === 'string' && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(c), 'Colors must be #RRGGBB or #RRGGBBAA'); }
  if (value.textColor !== undefined) color(value.textColor);
  if (value.fills !== undefined) { check(Array.isArray(value.fills), 'fills must be an array'); value.fills.forEach(color); }
  if (value.borders !== undefined) {
    check(Array.isArray(value.borders), 'borders must be an array');
    value.borders.forEach(function(b) { keys(b, ['color','thickness'], 'border'); color(b.color); check(Number.isFinite(b.thickness) && b.thickness >= 0, 'Invalid border thickness'); });
  }
}
function normalize(spec) {
  keys(spec, ['version','project','page','styles','components','nodes','start','assets','fonts'], 'spec');
  check(spec.version === 1, 'version must be 1');
  check(id(spec.project), 'Invalid project ID');
  if (spec.page !== undefined) check(typeof spec.page === 'string' && spec.page.length > 0, 'Invalid page name');
  check(Array.isArray(spec.nodes) && spec.nodes.length > 0, 'nodes must be a nonempty array');
  var styles = spec.styles || {}, components = spec.components || {};
  var assets = spec.assets || {};
  check(object(assets), 'assets must be an object');
  Object.keys(assets).forEach(function(k) {
    check(id(k), 'Invalid asset ID'); keys(assets[k], ['path','monochrome'], 'asset');
    check(typeof assets[k].path === 'string' && assets[k].path.length > 0, 'asset requires local path');
    check(!/^[a-z]+:\/\//i.test(assets[k].path), 'Remote assets are not supported');
    if (assets[k].monochrome !== undefined) check(typeof assets[k].monochrome === 'boolean', 'monochrome must be boolean');
  });
  if (spec.fonts !== undefined) check(Array.isArray(spec.fonts) && spec.fonts.every(function(p) {return typeof p === 'string' && p.length > 0;}), 'fonts must be an array of local paths');
  check(object(styles) && object(components), 'styles and components must be objects');
  Object.keys(styles).forEach(function(k) { check(id(k), 'Invalid style ID'); style(styles[k]); });
  Object.keys(components).forEach(function(k) {
    check(id(k), 'Invalid component ID');
    check(Array.isArray(components[k]), 'component must be an array of nodes');
    components[k].forEach(function(n) { check(n.type !== 'component', 'Nested component templates are not supported'); });
  });
  var nodes = [];
  spec.nodes.forEach(function(node) {
    check(object(node), 'node must be an object');
    if (node.type !== 'component') { nodes.push(JSON.parse(JSON.stringify(node))); return; }
    keys(node, ['id','type','parent','name','frame','component','overrides','flow','hidden','locked'], 'component instance');
    check(id(node.component) && Object.prototype.hasOwnProperty.call(components, node.component), 'Unknown component ' + node.component);
    var overrides = node.overrides || {};
    check(object(overrides), 'overrides must be an object');
    Object.keys(overrides).forEach(function(k) {
      check(components[node.component].some(function(child) {return child.id === k;}), 'Unknown component override: ' + k);
      keys(overrides[k], ['name','text','style','styleRef','frame','hidden','locked','radius','asset','fit'], 'override');
    });
    var root = Object.assign({}, node, {type: 'group'}); delete root.component; delete root.overrides;
    nodes.push(root);
    components[node.component].forEach(function(child) {
      var expanded = Object.assign({}, child, overrides[child.id] || {});
      expanded.id = node.id + '.' + child.id;
      expanded.parent = child.parent === '$root' ? node.id : node.id + '.' + child.parent;
      if (child.flow && child.flow !== 'back') expanded.flow = node.id + '.' + child.flow;
      nodes.push(expanded);
    });
  });
  check(nodes.length <= 5000, 'Maximum 5000 expanded nodes');
  var byID = Object.create(null);
  nodes.forEach(function(n) {
    keys(n, ['id','type','parent','name','frame','text','style','styleRef','background','flow','hidden','locked','radius','asset','fit'], 'node');
    check(id(n.id) && !byID[n.id], 'Invalid or duplicate node ID: ' + n.id);
    check(['artboard','group','shape','text','image','svg'].indexOf(n.type) >= 0, 'Unsupported node type: ' + n.type);
    if (n.asset !== undefined) check(['image','svg'].indexOf(n.type) >= 0 && Object.prototype.hasOwnProperty.call(assets,n.asset), 'Unknown asset or invalid asset node: ' + n.asset);
    if (n.fit !== undefined) check(['image','svg'].indexOf(n.type) >= 0 && ['contain','stretch'].indexOf(n.fit) >= 0, 'fit must be contain or stretch on an asset node');
    check(n.parent === '$page' || id(n.parent), 'Invalid parent for ' + n.id);
    if (n.name !== undefined) check(typeof n.name === 'string', 'name must be a string');
    if (n.frame !== undefined) {
      keys(n.frame, ['x','y','width','height'], 'frame');
      ['x','y','width','height'].forEach(function(k) { check(Number.isFinite(n.frame[k]), 'frame requires finite ' + k); });
      check(n.frame.width > 0 && n.frame.height > 0, 'frame dimensions must be positive');
    }
    if (n.text !== undefined) check(n.type === 'text' && typeof n.text === 'string', 'text requires a text node and string');
    if (n.styleRef !== undefined) check(Object.prototype.hasOwnProperty.call(styles, n.styleRef), 'Unknown styleRef ' + n.styleRef);
    if (n.style !== undefined) style(n.style);
    if (n.styleRef !== undefined || n.style !== undefined) n.style = Object.assign({}, styles[n.styleRef] || {}, n.style || {});
    if (n.background !== undefined) { check(n.type === 'artboard', 'background requires artboard'); style({fills:[n.background]}); }
    ['hidden','locked'].forEach(function(k) { if (n[k] !== undefined) check(typeof n[k] === 'boolean', k + ' must be boolean'); });
    if (n.radius !== undefined) check(n.type === 'shape' && Number.isFinite(n.radius) && n.radius >= 0, 'radius requires shape and nonnegative number');
    byID[n.id] = n;
  });
  var sorted = [], state = Object.create(null);
  function visit(n) {
    check(state[n.id] !== 1, 'Parent cycle at ' + n.id);
    if (state[n.id] === 2) return;
    state[n.id] = 1;
    if (n.parent === '$page') check(n.type === 'artboard', 'Only artboards can be children of $page');
    else {
      var parent = byID[n.parent]; check(Boolean(parent), 'Unknown parent ' + n.parent);
      check(['artboard','group'].indexOf(parent.type) >= 0 && n.type !== 'artboard', 'Invalid parent type for ' + n.id);
      visit(parent);
    }
    if (n.flow !== undefined && n.flow !== null && n.flow !== 'back') check(byID[n.flow] && byID[n.flow].type === 'artboard', 'Flow must target an artboard: ' + n.flow);
    state[n.id] = 2; sorted.push(n);
  }
  nodes.forEach(visit);
  if (spec.start !== undefined) check(byID[spec.start] && byID[spec.start].type === 'artboard', 'start must name an artboard');
  return {project:spec.project, page:spec.page, start:spec.start, nodes:sorted, assets:assets};
}
module.exports = {normalize: normalize};
