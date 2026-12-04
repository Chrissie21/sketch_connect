// Integration fixture: simulates edits made independently of the batch engine.
function onRun(context) {
  var sketch = require('sketch');
  var raw = context.context || context;
  var input = {documentId:String(raw.documentId), pageId:String(raw.pageId), titleId:String(raw.titleId), resultPath:String(raw.resultPath)};
  var doc = sketch.getDocuments().filter(function(d) {return d.id === input.documentId;})[0];
  if (!doc) throw new Error('Verification document is not open');
  var page = doc.pages.filter(function(p) {return p.id === input.pageId && p.name === 'Sketch Connect · Verification';})[0];
  if (!page) throw new Error('Verification page missing');
  var board = page.layers[0];
  var title = board.layers.filter(function(n) {return n.id === input.titleId;})[0];
  title.text = 'Edited independently';
  if (!board.layers.some(function(n) {return n.type === 'Text' && n.text === 'Keep this manual layer';})) {
    new sketch.Text({parent:board, name:'Manual note', text:'Keep this manual layer', frame:{x:20,y:150,width:260,height:30}});
  }
  NSString.stringWithString('ok').writeToFile_atomically_encoding_error(input.resultPath, true, NSUTF8StringEncoding, null);
}
