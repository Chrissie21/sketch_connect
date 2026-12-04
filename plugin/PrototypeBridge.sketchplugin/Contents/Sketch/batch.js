var sketch = require('sketch');
var Settings = require('sketch/settings');
var normalize = require('./spec').normalize;
var imports = require('./import-assets');
var key = 'sketch-connect-id';
var types = {artboard:'Artboard', group:'Group', shape:'ShapePath', text:'Text', image:'Image', svg:'Group'};

function externalID(layer) { return Settings.layerSettingForKey(layer, key); }
function prepare(spec, doc) {
  var plan = normalize(spec), existing = Object.create(null), page;
  if (doc) {
    doc.pages.forEach(function(p) {
      if (externalID(p) === plan.project + '/$page') {
        if (page) throw new Error('Duplicate project pages; resolve copied page metadata first.');
        page = p;
      }
    });
  }
  function scan(layer) {
    var tag = externalID(layer);
    if (tag) {
      if (existing[tag]) throw new Error('Duplicate stable ID: ' + tag);
      existing[tag] = layer;
    }
    if (layer.layers) layer.layers.forEach(scan);
  }
  if (page) scan(page);
  var loaded = Object.create(null);
  plan.nodes.forEach(function(n) {
    var layer = existing[plan.project + '/' + n.id];
    if (layer && layer.type !== types[n.type]) throw new Error('Cannot change type of ' + n.id);
    if (!layer && !n.frame) throw new Error('New node requires frame: ' + n.id);
    if (!layer && n.type === 'text' && n.text === undefined) throw new Error('New text requires text: ' + n.id);
    if (!layer && ['image','svg'].indexOf(n.type) >= 0 && !n.asset) throw new Error('New asset node requires asset: ' + n.id);
    if (n.asset) {
      var asset = plan.assets[n.asset];
      if (asset.monochrome) throw new Error('Run asset specs through the CLI to prepare monochrome treatment.');
      if (n.type === 'svg' && !/\.svg$/i.test(asset.path)) throw new Error('svg node requires an SVG asset');
      if (n.type === 'image' && /\.svg$/i.test(asset.path)) throw new Error('Use an svg node for SVG assets');
      if (layer && n.type === 'svg' && Settings.layerSettingForKey(layer,'sketch-connect-asset') !== asset.path) throw new Error('SVG source changes require a new node ID to preserve edited vector children.');
      if (!loaded[n.asset]) loaded[n.asset] = imports.load(asset,n.type);
    }
    if (n.type === 'text' && n.style && n.style.fontFamily) {
      var font = NSFontManager.sharedFontManager().fontWithFamily_traits_weight_size(n.style.fontFamily,0,n.style.fontWeight || 5,n.style.fontSize || 16);
      if (!font) throw new Error('Font is unavailable in Sketch: ' + n.style.fontFamily);
    }
  });
  return {plan:plan, existing:existing, page:page, loaded:loaded};
}

function apply(spec, doc, output, doExport) {
  var prepared = prepare(spec, doc), plan = prepared.plan, existing = prepared.existing;
  if (!doc) doc = new sketch.Document();
  var manager = doc.sketchObject.undoManager();
  if (manager) manager.beginUndoGrouping();
  var created = [], updated = [], result = [], previews = [];
  try {
    var page = prepared.page;
    if (!page) {
      page = new sketch.Page({parent:doc, name:plan.page || plan.project});
      Settings.setLayerSettingForKey(page, key, plan.project + '/$page');
    } else if (plan.page !== undefined) page.name = plan.page;
    var resolved = Object.create(null);
    plan.nodes.forEach(function(n) {
      var tag = plan.project + '/' + n.id;
      var layer = existing[tag];
      var parent = n.parent === '$page' ? page : resolved[n.parent];
      if (!layer) {
        if (n.type === 'svg') { layer = prepared.loaded[n.asset]; layer.parent = parent; }
        else if (n.type === 'image') layer = new sketch.Image({parent:parent,image:prepared.loaded[n.asset]});
        else layer = new sketch[types[n.type]]({parent:parent});
        Settings.setLayerSettingForKey(layer, key, tag);
        created.push(n.id);
      } else updated.push(n.id);
      if (!layer.parent || layer.parent.id !== parent.id) layer.parent = parent;
      var frame = n.frame || {x:layer.frame.x, y:layer.frame.y, width:layer.frame.width, height:layer.frame.height};
      if (n.text !== undefined) layer.text = n.text;
      if (n.name !== undefined) layer.name = n.name;
      if (n.type === 'text' && n.frame) layer.fixedWidth = true;
      if (n.style) Object.keys(n.style).forEach(function(k) { layer.style[k] = n.style[k]; });
      if (n.background !== undefined) layer.background = {enabled:true, includedInExport:true, color:n.background};
      if (n.type === 'image') {
        if (n.asset && Settings.layerSettingForKey(layer,'sketch-connect-asset') !== plan.assets[n.asset].path) layer.image = prepared.loaded[n.asset];
        if (n.frame) frame = imports.fit(frame,layer.image.size,n.fit || 'contain');
      }
      if (n.type === 'svg' && n.frame) {
        frame = imports.fit(frame,{width:layer.frame.width,height:layer.frame.height},n.fit || 'contain');
        imports.resizeVector(layer,frame);
      } else layer.frame = new sketch.Rectangle(frame);
      if (n.asset) Settings.setLayerSettingForKey(layer,'sketch-connect-asset',plan.assets[n.asset].path);
      if (n.radius !== undefined) layer.points.forEach(function(point) { point.cornerRadius = n.radius; });
      ['hidden','locked'].forEach(function(k) { if (n[k] !== undefined) layer[k] = n[k]; });
      resolved[n.id] = layer;
    });
    plan.nodes.forEach(function(n) {
      var layer = resolved[n.id];
      if (n.flow !== undefined) layer.flow = n.flow === null ? null : {targetId:n.flow === 'back' ? sketch.Flow.BackTarget : resolved[n.flow].id};
      if (plan.start !== undefined && n.type === 'artboard') layer.flowStartPoint = n.id === plan.start;
      result.push({externalId:n.id, id:layer.id, type:layer.type, name:layer.name});
    });
    doc.selectedPage = page;
    if (manager) manager.setActionName('Sketch Connect: ' + plan.project);
  } finally { if (manager) manager.endUndoGrouping(); }
  // Export outside the undo group. IDs, rather than display names, determine file paths.
  plan.nodes.forEach(function(n) {
    if (doExport === false) return;
    if (n.type !== 'artboard') return;
    var layer = resolved[n.id];
    var exported = sketch.export(layer, {formats:'png', scales:'1', output:false});
    var path = output + '/' + n.id + '.png';
    var data = NSData.alloc().initWithBase64EncodedString_options(exported.toString('base64'), 0);
    if (!data || !data.writeToFile_atomically(path, true)) throw new Error('Export failed: ' + path);
    previews.push(path);
  });
  return {documentId:doc.id, project:plan.project, pageId:page.id, created:created, updated:updated, layers:result, previews:previews, saved:false, undoGrouped:Boolean(manager)};
}
module.exports = {apply:apply, prepare:prepare, externalID:externalID};
