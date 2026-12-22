// Packs data/lexico.txt into the six pages the contract reads. SPEC.md describes the format.

const fs = require("fs");
const path = require("path");

const TOTAL = 5000;
const PER_PAGE = 834;
const FILE = path.join(__dirname, "..", "data", "lexico.txt");

/** The dictionary as [{word, pos, meaning}], in the order it is stored. */
function entries() {
  const lines = fs.readFileSync(FILE, "utf8").trimEnd().split("\n");
  const list = lines.map((line, i) => {
    const parts = line.split("|");
    if (parts.length !== 3 || parts.some((p) => !p)) throw new Error(`line ${i + 1}: expected word|part of speech|meaning`);
    if (!/^[a-z]+([ -][a-z]+)*$/.test(parts[0])) throw new Error(`line ${i + 1}: bad word "${parts[0]}"`);
    if (!/^[\x20-\x7e]+$/.test(line)) throw new Error(`line ${i + 1}: not plain ASCII`);
    return { word: parts[0], pos: parts[1], meaning: parts[2] };
  });
  if (list.length !== TOTAL) throw new Error(`expected ${TOTAL} entries, found ${list.length}`);
  for (let i = 1; i < list.length; i++) {
    if (!(list[i - 1].word < list[i].word)) throw new Error(`"${list[i].word}" is out of order or repeated`);
  }
  return list;
}

/** Six buffers: a table of 2-byte offsets, then the entries. */
function pages(list = entries()) {
  const out = [];
  for (let start = 0; start < list.length; start += PER_PAGE) {
    const texts = list.slice(start, start + PER_PAGE).map((e) => Buffer.from(`${e.word}|${e.pos}|${e.meaning}`, "ascii"));
    const table = Buffer.alloc((texts.length + 1) * 2);
    let at = table.length;
    texts.forEach((t, i) => {
      table.writeUInt16BE(at, i * 2);
      at += t.length;
    });
    table.writeUInt16BE(at, texts.length * 2);
    const page = Buffer.concat([table, ...texts]);
    if (page.length > 24575) throw new Error("a page is too big for one contract");
    out.push(page);
  }
  return out;
}

/** Creation code for a contract whose code is a STOP byte and then `page`. */
function creationCode(page) {
  const size = Buffer.alloc(2);
  size.writeUInt16BE(page.length + 1);
  return "0x" + Buffer.concat([Buffer.from("61", "hex"), size, Buffer.from("80600a3d393df300", "hex"), page]).toString("hex");
}

module.exports = { TOTAL, PER_PAGE, entries, pages, creationCode };
