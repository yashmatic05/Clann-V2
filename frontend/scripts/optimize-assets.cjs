// Lossless compression of the one large, existing local PNG. Never alters
// source artwork, dimensions, color profile, ancillary chunks, or pixel data.
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
function optimizePng(input) {
  if (typeof zlib.crc32 !== "function") return input; // Node <22.15: safe fallback
  if (!input.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return input;
  let pos=8, first=-1,last=-1;
  const idats=[];
  while (pos+12 <= input.length) {
    const length=input.readUInt32BE(pos);
    const end=pos+12+length;
    if (end>input.length) return input;
    const type=input.toString("ascii",pos+4,pos+8);
    if (type==="IDAT") {
      if (last!==-1 && pos!==last) return input;
      if(first===-1) first=pos;
      last=end;
      idats.push(input.subarray(pos+8,end-4));
    }
    pos=end;
    if(type==="IEND") break;
  }
  if(first===-1 || pos!==input.length) return input;
  const raw=zlib.inflateSync(Buffer.concat(idats),{maxOutputLength:32*1024*1024});
  const compressed=zlib.deflateSync(raw,{level:9});
  const chunk=Buffer.alloc(compressed.length+12);
  chunk.writeUInt32BE(compressed.length,0);
  chunk.write("IDAT",4,"ascii");
  compressed.copy(chunk,8);
  chunk.writeUInt32BE(zlib.crc32(chunk.subarray(4,chunk.length-4)),chunk.length-4);
  const result=Buffer.concat([input.subarray(0,first),chunk,input.subarray(last)]);
  return result.length < input.length ? result : input;
}
if (require.main === module) {
  const target=path.resolve(__dirname,"../build/brand/categories/monuments.png");
  const before=fs.readFileSync(target);
  const after=optimizePng(before);
  if(after!==before) fs.writeFileSync(target,after);
  console.log("Footer artwork: "+before.length+" -> "+after.length+" bytes (lossless)");
}
module.exports={optimizePng};
