// Deploys Lexico: six page contracts, then the dictionary that reads them. Seven transactions.
//
//   npx hardhat run scripts/deploy.js                                  local chain
//   RPC_URL=... PRIVATE_KEY=... npx hardhat run scripts/deploy.js --network live
//
// If a live run stops partway, pass the pages already deployed, in order, to pick up from there:
//   PAGES=0xabc...,0xdef... RPC_URL=... PRIVATE_KEY=... npx hardhat run scripts/deploy.js --network live
//
// Lexico has no owner and can't be edited. Read the dictionary before you deploy it.

const { ethers } = require("hardhat");
const { pages, creationCode } = require("./pages");

async function main() {
  const [signer] = await ethers.getSigners();
  if (!signer) throw new Error("no account: set PRIVATE_KEY");
  const packed = pages();
  const addresses = (process.env.PAGES || "").split(",").map((a) => a.trim()).filter(Boolean);
  let gas = 0n;

  for (let i = addresses.length; i < packed.length; i++) {
    const tx = await signer.sendTransaction({ data: creationCode(packed[i]) });
    const receipt = await tx.wait();
    gas += receipt.gasUsed;
    addresses.push(receipt.contractAddress);
    console.log(`page ${i}    ${receipt.contractAddress}  ${receipt.gasUsed} gas`);
  }

  const lexico = await (await ethers.getContractFactory("Lexico")).deploy(addresses);
  const receipt = await lexico.deploymentTransaction().wait();
  gas += receipt.gasUsed;
  console.log(`Lexico    ${await lexico.getAddress()}  ${receipt.gasUsed} gas`);
  console.log(`total     ${gas} gas`);

  for (const word of ["lexico", "tempore", "stella"]) {
    const [pos, meaning] = await lexico.lookup(word);
    console.log(`${word} (${pos}): ${meaning}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
