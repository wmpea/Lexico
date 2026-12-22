const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { TOTAL, entries, pages, creationCode } = require("../scripts/pages");

const list = entries();

async function deployPages(packed = pages()) {
  const [signer] = await ethers.getSigners();
  const out = [];
  for (const p of packed) out.push((await (await signer.sendTransaction({ data: creationCode(p) })).wait()).contractAddress);
  return out;
}

async function fixture() {
  const addresses = await deployPages();
  const lexico = await ethers.deployContract("Lexico", [addresses]);
  const reader = await ethers.deployContract("Reader", [await lexico.getAddress()]);
  return { addresses, lexico, reader };
}

describe("Lexico", () => {
  it("holds all 5,000 entries exactly as published", async () => {
    const { reader } = await loadFixture(fixture);
    const abi = ethers.AbiCoder.defaultAbiCoder();
    const step = 25;
    for (let i = 0; i < TOTAL; i += step) {
      const part = list.slice(i, i + step);
      let h = ethers.ZeroHash;
      for (const e of part) h = ethers.keccak256(abi.encode(["bytes32", "string", "string", "string"], [h, e.word, e.pos, e.meaning]));
      expect(await reader.digest(i, part.map((e) => e.word))).to.equal(h);
    }
  });

  it("looks words up", async () => {
    const { lexico } = await loadFixture(fixture);
    expect(await lexico.total()).to.equal(5000);
    expect(await lexico.lookup("tempore")).to.deep.equal(["n", "time; weather"]);
    expect(await lexico.lookup("lexico")).to.deep.equal(["n", "lexicon"]);
    expect(await lexico.lookup("dece-un")).to.deep.equal(["num", "eleven"]);
  });

  it("reads capitals as lowercase", async () => {
    const { lexico } = await loadFixture(fixture);
    expect(await lexico.lookup("TemPORE")).to.deep.equal(["n", "time; weather"]);
  });

  it("says when a word isn't there", async () => {
    const { lexico } = await loadFixture(fixture);
    const missing = ["", " ", "|", "a|", "a|prep", "tempor", "tempores", "tempore ", "aaaa", "zzzz", "0", "caf\u00e9", "x".repeat(32), "x".repeat(33), "x".repeat(5000)];
    for (const w of missing) {
      expect(await lexico.find(w), JSON.stringify(w)).to.deep.equal([false, 0n]);
      await expect(lexico.lookup(w)).to.be.revertedWithCustomError(lexico, "UnknownWord").withArgs(w);
    }
  });

  it("finds the first and last entries, and both sides of every page edge", async () => {
    const { lexico } = await loadFixture(fixture);
    for (const i of [0, 833, 834, 1667, 1668, 2501, 2502, 3335, 3336, 4169, 4170, 4999]) {
      const e = list[i];
      expect(await lexico.entry(i)).to.deep.equal([e.word, e.pos, e.meaning]);
      expect(await lexico.find(e.word)).to.deep.equal([true, BigInt(i)]);
    }
    await expect(lexico.entry(5000)).to.be.revertedWithCustomError(lexico, "NoSuchEntry").withArgs(5000);
    await expect(lexico.entry(ethers.MaxUint256)).to.be.revertedWithCustomError(lexico, "NoSuchEntry");
  });

  it("picks an entry from any seed", async () => {
    const { lexico } = await loadFixture(fixture);
    for (const seed of [0n, 4999n, 5000n, 123456789n, ethers.MaxUint256]) {
      const e = list[Number(seed % 5000n)];
      expect(await lexico.pick(seed)).to.deep.equal([e.word, e.pos, e.meaning]);
    }
  });

  it("refuses any pages but the published ones", async () => {
    const { addresses, lexico } = await loadFixture(fixture);
    const Lexico = await ethers.getContractFactory("Lexico");
    const refused = (a) => expect(Lexico.deploy(a)).to.be.revertedWithCustomError(lexico, "WrongPages");

    const swapped = [...addresses];
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    await refused(swapped);

    const edited = pages();
    edited[3][edited[3].length - 1] ^= 1;
    await refused(await deployPages(edited));

    await refused([...addresses.slice(0, 5), ethers.ZeroAddress]);
    await refused([...addresses.slice(0, 5), await lexico.getAddress()]);
  });

  it("lists its pages", async () => {
    const { addresses, lexico } = await loadFixture(fixture);
    expect(await lexico.pages()).to.deep.equal(addresses);
  });

  it("keeps lookups affordable for other contracts", async () => {
    const { reader } = await loadFixture(fixture);
    let worst = 0n, sum = 0n, n = 0n;
    for (let i = 0; i < TOTAL; i += 37) {
      const g = await reader.lookupGas(list[i].word);
      if (g > worst) worst = g;
      sum += g;
      n++;
    }
    console.log(`      lookup: about ${sum / n} gas, up to ${worst}`);
    expect(worst).to.be.lessThan(100_000n);
  });
});
