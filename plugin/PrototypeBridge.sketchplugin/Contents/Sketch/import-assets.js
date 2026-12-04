var sketch = require('sketch');

function load(asset, type) {
  if (!asset.path || !NSFileManager.defaultManager().fileExistsAtPath(asset.path)) throw new Error('Prepared asset is missing: ' + asset.path);
  if (type === 'svg') {
    var xml = NSString.stringWithContentsOfFile_encoding_error(asset.path, NSUTF8StringEncoding, null);
    if (!xml) throw new Error('Cannot read SVG: ' + asset.path);
    var group = sketch.createLayerFromData(String(xml), 'svg');
    if (!group || group.type !== 'Group') throw new Error('SVG did not import as a group: ' + asset.path);
    return group;
  }
  var image = NSImage.alloc().initWithContentsOfFile(asset.path);
  if (!image || !image.isValid()) throw new Error('Cannot decode prepared image: ' + asset.path);
  return image;
}

function fit(frame, size, mode) {
  if (mode === 'stretch') return frame;
  var scale = Math.min(frame.width / size.width, frame.height / size.height);
  var width = size.width * scale, height = size.height * scale;
  return {x:frame.x+(frame.width-width)/2,y:frame.y+(frame.height-height)/2,width:width,height:height};
}

function resizeVector(group, frame) {
  // Sketch 101.8 scales group descendants when its frame is assigned.
  // Recursing into them first would apply the scale multiple times.
  group.frame = new sketch.Rectangle(frame);
}

module.exports = {load:load,fit:fit,resizeVector:resizeVector};
