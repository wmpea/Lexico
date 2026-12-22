// Checks data/lexico.txt and prints the hash the contract commits to.
// If you edit the dictionary, put this value in contracts/Lexico.sol as PAGES_HASH.

const { ethers } = require("ethers");
const { entries, pages } = require("./pages");

const list = entries();
const packed = pages(list);
const hash = ethers.keccak256(ethers.concat(packed.map((p) => ethers.keccak256(p))));

console.log(`entries     ${list.length}`);
packed.forEach((p, i) => console.log(`page ${i}      ${p.length} bytes`));
console.log(`total       ${packed.reduce((n, p) => n + p.length, 0)} bytes`);
console.log(`PAGES_HASH  ${hash}`);
