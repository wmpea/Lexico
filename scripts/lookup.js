// Looks words up offline, from the same file the contract stores. Works in both directions.
//
//   npm run lookup -- tempore           an Interlingua word
//   npm run lookup -- weather           an English one
//   npm run lookup -- --random          any entry

const { entries } = require("./pages");

const list = entries();
const show = (e) => console.log(`${e.word}  (${e.pos})  ${e.meaning}`);
const query = process.argv.slice(2).join(" ").trim().toLowerCase();

if (!query) {
  console.log("usage: npm run lookup -- <word>, or --random");
} else if (query === "--random") {
  show(list[Math.floor(Math.random() * list.length)]);
} else {
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const english = new RegExp(`(^|[^a-z])${escaped}($|[^a-z])`, "i");
  const hits = [...list.filter((e) => e.word === query), ...list.filter((e) => e.word !== query && english.test(e.meaning))];
  hits.forEach(show);
  if (!hits.length) {
    console.log(`"${query}" isn't in Lexico.`);
    process.exitCode = 1;
  }
}
