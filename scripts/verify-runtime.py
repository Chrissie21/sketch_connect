#!/usr/bin/env python3
"""Run meaningful integration checks in a new, isolated unsaved Sketch document."""
import json
import argparse
from pathlib import Path
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts' / 'verification'
OUT.mkdir(parents=True, exist_ok=True)
CLI = ROOT / 'bin' / 'sketch-connect'
parser = argparse.ArgumentParser(description=__doc__)
target = parser.add_mutually_exclusive_group(required=True)
target.add_argument('--document', help='Reuse an existing disposable verification document')
target.add_argument('--new-document', action='store_true', help='Explicitly create ONE disposable verification document')
options = parser.parse_args()

def call(command, spec=None, document=None, succeeds=True):
    args = [str(CLI), command, '--output', str(OUT)]
    if spec is not None:
        path = OUT / 'request.json'
        path.write_text(json.dumps(spec))
        args += ['--file', str(path)]
    if document:
        args += ['--document', document]
    elif command == 'apply':
        args += ['--new-document']
    process = subprocess.run(args, capture_output=True, text=True, timeout=75)
    response = json.loads(process.stdout)
    assert (process.returncode == 0) == succeeds, response
    return response

spec = {'version':1, 'project':'connect-verification', 'page':'Sketch Connect · Verification', 'nodes':[
    {'id':'screen', 'type':'artboard', 'parent':'$page', 'name':'Verification', 'background':'#FFFFFF', 'frame':{'x':0,'y':0,'width':390,'height':844}},
    {'id':'title', 'type':'text', 'parent':'screen', 'text':'Original title', 'frame':{'x':20,'y':50,'width':340,'height':40}},
    {'id':'shape', 'type':'shape', 'parent':'screen', 'frame':{'x':20,'y':240,'width':200,'height':60}, 'style':{'fills':['#16674B'],'borders':[]}}
]}
if options.document:
    previous = call('inspect', document=options.document)['data']
    assert any(p.get('externalId')=='connect-verification/$page' for p in previous['pages']), 'Refusing to use a non-verification document'
first = call('apply', spec, options.document)['data']
(OUT/'first.json').write_text(json.dumps(first))
document = first['documentId']
fixture_result = OUT / 'fixture-result.txt'
fixture_result.unlink(missing_ok=True)
fixture = subprocess.run(['/Applications/Sketch.app/Contents/Resources/sketchtool/bin/sketchtool',
    'run', str(ROOT/'tests/manual-edit.sketchplugin'), 'edit',
    '--context='+json.dumps({'documentId':document,'pageId':first['pageId'],'titleId':next(n['id'] for n in first['layers'] if n['externalId']=='title'),'resultPath':str(fixture_result)}),
    '--without-activating=YES'], check=True, capture_output=True, timeout=75)
assert fixture_result.exists(), fixture.stdout.decode() + fixture.stderr.decode()
assert fixture_result.read_text() == 'ok'

# Omitted properties and omitted layers must survive repeated applications.
patch = {'version':1, 'project':'connect-verification', 'nodes':[
    {'id':'screen','type':'artboard','parent':'$page'},
    {'id':'title','type':'text','parent':'screen'},
    {'id':'shape','type':'shape','parent':'screen','style':{'fills':['#2255DD']}}
]}
for _ in range(2):
    updated = call('apply', patch, document)['data']
    assert updated['created'] == []
    assert {n['externalId']:n['id'] for n in first['layers']} == {n['externalId']:n['id'] for n in updated['layers']}
snapshot = call('inspect', document=document)['data']
(OUT/'snapshot.json').write_text(json.dumps(snapshot))
page = next(p for p in snapshot['pages'] if p.get('externalId')=='connect-verification/$page')
board = page['layers'][0]
assert len(board['layers']) == 3, [(n['name'], n.get('externalId')) for n in board['layers']]
assert next(n for n in board['layers'] if n.get('externalId')=='connect-verification/title')['text'] == 'Edited independently'
assert any(n.get('externalId') is None and n.get('text')=='Keep this manual layer' for n in board['layers'])

# Broken references, missing geometry and type changes must fail before mutation.
for bad in [
    {'version':1,'project':'connect-verification','nodes':[{'id':'broken','type':'text','parent':'missing','text':'x'}]},
    {'version':1,'project':'connect-verification','nodes':[{'id':'screen','type':'artboard','parent':'$page'},{'id':'new','type':'shape','parent':'screen'}]},
    {'version':1,'project':'connect-verification','nodes':[{'id':'screen','type':'artboard','parent':'$page'},{'id':'title','type':'shape','parent':'screen'}]}
]:
    call('apply', bad, document, succeeds=False)
    assert call('inspect', document=document)['data'] == snapshot
png = (OUT/'screen.png').read_bytes()
assert struct.unpack('>II',png[16:24]) == (390,844)
(OUT/'result.json').write_text(json.dumps({'ok':True,'documentId':document,'checks':['stable IDs','no duplicates','independent text preserved','manual layer preserved','invalid batches leave document unchanged','PNG dimensions']}, indent=2)+'\n')
print((OUT/'result.json').read_text())
