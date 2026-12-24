const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const zlib=require("node:zlib");
const {optimizePng}=require("../frontend/scripts/optimize-assets.cjs");
function inspect(b){
  let pos=8;const others=[], idats=[];
  while(pos<b.length){
    const length=b.readUInt32BE(pos),end=pos+length+12;
    const type=b.toString("ascii",pos+4,pos+8);
    const data=b.subarray(pos+8,end-4);
    if(type==="IDAT") idats.push(data);
    else others.push(b.subarray(pos,end));
    if(typeof zlib.crc32==="function" && type==="IDAT") assert.equal(zlib.crc32(b.subarray(pos+4,end-4)),b.readUInt32BE(end-4));
    pos=end;
  }
  return {raw:zlib.inflateSync(Buffer.concat(idats)),otherChunks:Buffer.concat(others)};
}
test("large footer asset compression preserves exact scanline data and all other PNG chunks",()=>{
 const b=fs.readFileSync(path.resolve(__dirname,"../frontend/public/brand/categories/monuments.png"));
 const result=optimizePng(b);
 assert.ok(result.length<=b.length);
 const a=inspect(b),c=inspect(result);
 assert.ok(a.raw.equals(c.raw));
 assert.ok(a.otherChunks.equals(c.otherChunks));
 if(typeof zlib.crc32==="function") assert.ok(b.length-result.length>1000);
});
