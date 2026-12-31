import { readFileSync, writeFileSync } from "fs";

const fwd = { 0x80:"€",0x82:"‚",0x83:"ƒ",0x84:"„",0x85:"…",0x86:"†",0x87:"‡",0x88:"ˆ",0x89:"‰",0x8A:"Š",0x8B:"‹",0x8C:"Œ",0x8E:"Ž",0x91:"‘",0x92:"’",0x93:"“",0x94:"”",0x95:"•",0x96:"–",0x97:"—",0x98:"˜",0x99:"™",0x9A:"š",0x9B:"›",0x9C:"œ",0x9E:"ž",0x9F:"Ÿ" };
const rev = new Map();
for (const [b, c] of Object.entries(fwd)) rev.set(c, Number(b));
for (let b = 0xA0; b <= 0xFF; b++) rev.set(String.fromCharCode(b), b);

const src = readFileSync("build.mjs", "utf8");
const decoder = new TextDecoder("utf-8", { fatal: true });
let fixed = 0, failed = [];
const out = src.replace(/[^\x00-\x7F]+/g, (run) => {
  const bytes = [];
  for (const ch of run) {
    let b = rev.get(ch);
    if (b === undefined) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x80 && cp <= 0x9F) b = cp;
      else { failed.push(run); return run; }
    }
    bytes.push(b);
  }
  try {
    const dec = decoder.decode(Buffer.from(bytes));
    if (dec !== run) fixed++;
    return dec;
  } catch { failed.push(run); return run; }
});
writeFileSync("build.mjs", out, "utf8");
console.log("runs repaired:", fixed, "| failed:", failed.length, failed.slice(0, 5));
