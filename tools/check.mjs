import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {lines,keys} from '../src/words.js';
for(const dir of ['src','tools','vendor']) {
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.js')||f.endsWith('.mjs'))) {
    execFileSync(process.execPath,['--check',dir+'/'+file],{stdio:'inherit'});
  }
}
assert.equal(Object.keys(lines).length,16);
for(const [lang,line] of Object.entries(lines)) {
  const parts=line.split('|');
  assert.equal(parts.length,keys.length+1,lang);
  assert(parts.every(Boolean),lang);
}
const glb=readFileSync('assets/popeye-kafa.glb');
assert.equal(glb.readUInt32LE(8),glb.length);
const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.deepEqual(model.meshes.map(m=>m.name),['kafa','pipo']);
const audio=readFileSync('assets/sounds.bin');
const offset=2+audio.readUInt16LE(0);
const index=JSON.parse(audio.toString('utf8',2,offset));
for(const [start,size] of Object.values(index)) {
  assert.equal(audio.toString('ascii',offset+start,offset+start+4),'OggS');
  assert(offset+start+size<=audio.length);
}
console.log('Syntax, language keys, GLB and audio containers OK');
