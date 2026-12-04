/* Runs inside Sketch, not in JXA or Node. */
var sketch = require('sketch');

function writeResponse(path, response) {
  var text = NSString.stringWithString(JSON.stringify(response));
  if (!text.writeToFile_atomically_encoding_error(String(path), true, NSUTF8StringEncoding, null)) {
    throw new Error('Cannot write plugin response.');
  }
}

function readSpec(context) {
  var json = NSString.stringWithContentsOfFile_encoding_error(String(context.specPath),NSUTF8StringEncoding,null);
  if (!json) throw new Error('Cannot read request specification.');
  return JSON.parse(String(json));
}

function layerInfo(layer) {
  var info = {id: layer.id, name: layer.name, type: layer.type, hidden:layer.hidden, locked:layer.locked};
  var externalId = require('./batch').externalID(layer);
  if (externalId) info.externalId = externalId;
  if (layer.frame) info.frame = {x: layer.frame.x, y: layer.frame.y, width: layer.frame.width, height: layer.frame.height};
  if (layer.type === 'Text') {
    info.text = layer.text;
    info.textStyle = {fontFamily:layer.style.fontFamily,fontSize:layer.style.fontSize,textColor:layer.style.textColor,alignment:layer.style.alignment};
  }
  if (layer.type === 'Image') info.imageSize = layer.image.size;
  if (layer.flow && layer.flow.targetId) info.targetId = layer.flow.targetId;
  if (layer.layers) info.layers = layer.layers.map(layerInfo);
  return info;
}

function makeDemo(output) {
  // Always use a new document; never replace the user's current design.
  var doc = new sketch.Document();
  var page = doc.selectedPage;
  page.name = 'Sketch Connect · First flow';
  var titles = ['Welcome', 'Your account', 'Dashboard'];
  var descriptions = ['Save together. Grow together.', 'A simple place to start.', 'Your next goal starts here.'];
  var buttons = ['Get started', 'Continue', 'Back to welcome'];
  var boards = [];
  var links = [];
  titles.forEach(function(title, index) {
    var board = new sketch.Artboard({parent: page, name: title, frame: {x: index * 440, y: 0, width: 390, height: 844}, background: {enabled: true, color: '#F6F7FB'}});
    boards.push(board);
    new sketch.Text({parent: board, name: 'Brand', text: 'SKETCH CONNECT', frame: {x: 28, y: 64, width: 330, height: 24}, style: {fontSize: 13, textColor: '#526070'}});
    new sketch.Text({parent: board, name: 'Heading', text: title, frame: {x: 28, y: 184, width: 334, height: 56}, style: {fontSize: 36, textColor: '#17212B'}});
    new sketch.Text({parent: board, name: 'Description', text: descriptions[index], frame: {x: 28, y: 252, width: 334, height: 72}, style: {fontSize: 18, textColor: '#526070'}});
    if (index === 1) {
      new sketch.ShapePath({parent: board, name: 'Email placeholder', frame: {x: 28, y: 360, width: 334, height: 56}, style: {fills: ['#FFFFFF'], borders: [{color: '#CCD2DB', thickness: 1}]}});
      new sketch.Text({parent: board, name: 'Email label', text: 'Email address', frame: {x: 44, y: 376, width: 290, height: 24}, style: {fontSize: 16, textColor: '#526070'}});
    }
    var button = new sketch.Group({parent: board, name: 'Primary button', frame: {x: 28, y: 720, width: 334, height: 56}});
    new sketch.ShapePath({parent: button, name: 'Background', frame: {x: 0, y: 0, width: 334, height: 56}, style: {fills: ['#215BE8'], borders: []}});
    new sketch.Text({parent: button, name: 'Label', text: buttons[index], frame: {x: 16, y: 17, width: 302, height: 24}, style: {fontSize: 17, alignment: 'center', textColor: '#FFFFFF'}});
    links.push(button);
  });
  links.forEach(function(button, index) { button.flow = {targetId: boards[(index + 1) % boards.length].id}; });
  boards[0].flowStartPoint = true;
  var previews = [];
  boards.forEach(function(board) {
    sketch.export(board, {output: output, formats: 'png', scales: '1', overwriting: true});
    previews.push(output + '/' + board.name + '.png');
  });
  return {documentId: doc.id, pages: [layerInfo(page)], previews: previews, saved: false, note: 'New unsaved document. Email is a visual placeholder. Save in Sketch with Cmd+S.'};
}

function onRun(context) {
  context = context.context || context;
  if (typeof context === 'string' || (context && context.isKindOfClass && context.isKindOfClass(NSString))) context = JSON.parse(String(context));
  // CLI context values can be bridged NSStrings; an empty NSString is truthy.
  var documentId = context.documentId === undefined ? '' : String(context.documentId);
  var resultPath = context.resultPath;
  if (!resultPath) throw new Error('Run this plugin through sketch-connect; resultPath is required.');
  var result;
  try {
    var doc = sketch.getSelectedDocument();
    if (documentId.length > 0) {
      doc = sketch.getDocuments().filter(function(d) {return d.id === documentId;})[0];
      if (!doc) throw new Error('Requested document is not open: ' + documentId);
    }
    switch (String(context.operation)) {
      case 'doctor':
        result = {sketchVersion: String(sketch.version.sketch), apiVersion: String(sketch.version.api), documentOpen: Boolean(doc), capabilities: {document: typeof sketch.Document === 'function', artboard: typeof sketch.Artboard === 'function', export: typeof sketch.export === 'function'}, contextTransport: true};
        break;
      case 'inspect':
        if (!doc) throw new Error('Open a Sketch document first.');
        result = {documentId: doc.id, selection: doc.selectedLayers.layers.map(function(layer) {return layer.id;}), pages: doc.pages.map(layerInfo)};
        break;
      case 'demo': result = makeDemo(String(context.output)); break;
      case 'cleanup-tests':
        var closed = [];
        var skipped = [];
        sketch.getDocuments().forEach(function(candidate) {
          var pages = candidate.pages;
          var tests = pages.filter(function(p) {return p.name === 'Sketch Connect · Verification' && require('./batch').externalID(p) === 'connect-verification/$page';});
          var unrelated = pages.some(function(p) {return tests.indexOf(p) === -1 && p.layers.length > 0;});
          var path = candidate.path ? String(candidate.path) : '';
          if (tests.length === 1 && !unrelated) { closed.push(candidate.id); candidate.close(); }
          else if (tests.length > 0) skipped.push({id:candidate.id,path:path,unrelated:unrelated});
        });
        result = {closed:closed, skipped:skipped, note:'Only documents containing our tagged verification page and no unrelated page content were closed. No files were deleted.'};
        break;
      case 'validate':
        var prepared = require('./batch').prepare(readSpec(context), documentId.length > 0 ? doc : null);
        result = {valid:true, project:prepared.plan.project, nodeCount:prepared.plan.nodes.length};
        break;
      case 'apply': result = require('./batch').apply(readSpec(context), documentId.length > 0 ? doc : null, String(context.output), String(context.exportMode) !== 'none'); break;
      default: throw new Error('Unknown operation: ' + context.operation);
    }
    writeResponse(resultPath, {ok: true, operation: String(context.operation), data: result});
  } catch (error) {
    writeResponse(resultPath, {ok: false, operation: String(context.operation), error: String(error.message || error)});
  }
}
