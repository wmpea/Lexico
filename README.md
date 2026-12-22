# Lexico

A dictionary of Interlingua, onchain.

Lexico is one immutable Ethereum contract that knows 5,000 Interlingua words and what they mean in English. Any contract can look words up. It has no owner, no fees and no way to edit it.

```
lexico     (n)     lexicon
tempore    (n)     time; weather
stella     (n)     star
semper     (adv)   always
murmurar   (v)     to murmur
```

[Interlingua](https://en.wikipedia.org/wiki/Interlingua) is an international language published in 1951. Its words come from what English, French, Italian, Spanish and Portuguese already share, so many people can read it without having studied it.

**Status:** v0.1, not deployed and not audited.

## Using it

```solidity
import {ILexico} from "./ILexico.sol";

contract Poem {
    ILexico immutable lexico;

    constructor(ILexico lexico_) {
        lexico = lexico_;
    }

    /// Three words chosen by a token's number.
    function line(uint256 tokenId) external view returns (string memory) {
        (string memory a,,) = lexico.pick(uint256(keccak256(abi.encode(tokenId, 0))));
        (string memory b,,) = lexico.pick(uint256(keccak256(abi.encode(tokenId, 1))));
        (string memory c,,) = lexico.pick(uint256(keccak256(abi.encode(tokenId, 2))));
        return string.concat(a, " ", b, " ", c);
    }
}
```

| Function | What it does |
| --- | --- |
| `lookup(word)` | The part of speech and meaning. Reverts if the word isn't here. |
| `find(word)` | Whether the word is here, and its place in alphabetical order. Never reverts on a missing word. |
| `entry(index)` | The entry at a place in alphabetical order, 0 to 4999. |
| `pick(seed)` | Turns any number into an entry. It's only as random as the seed. |
| `total()` | 5000. |
| `pages()` | The six contracts that hold the text. |

Reading is free from a website or app. When another contract calls `lookup` inside a transaction, it costs about 57,000 gas.

## Try it

```
npm install
npm test
npm run lookup -- tempore
npm run lookup -- weather
npm run lookup -- --random
```

`lookup` works offline and in both directions. If npm can't download the Solidity compiler, run `LOCAL_SOLCJS=1 npm test`.

## The words

The whole dictionary is [data/lexico.txt](data/lexico.txt), one `word|part of speech|meaning` per line. It's a core vocabulary, not a complete one: the 1951 *Interlingua-English Dictionary* has about 27,000 words.

- **Choosing them.** Most were picked by how often they appear in a collection of Interlingua books, stories and essays. Everyday words those texts missed were added by hand.
- **Defining them.** The meanings were written fresh for Lexico, with Claude. They aren't copied from another dictionary.
- **Pairs.** Interlingua often has two words for one thing, like `semper` and `sempre`. Both are here, because readers will meet both.

**How accurate is it?** Every word passes an Interlingua spell-checker. About 1,400 meanings were compared with a published glossary. Of the rest, 200 were picked at random and looked up in the 1951 dictionary: 181 could be confirmed, none of those had the wrong main meaning, and five were corrected in the details. So expect a few mistakes, mostly a wrong or missing second meaning. If you find one, please open an issue. Once Lexico is deployed, its words can't be changed.

## Deploying

```
npm run deploy
RPC_URL=... PRIVATE_KEY=... npx hardhat run scripts/deploy.js --network live
```

The first runs on a local test chain. The second is real and permanent. It takes seven transactions and about 26.4 million gas in all: six to store the text, and one for the dictionary. The contract checks the text against a hash as it deploys, so a deployed Lexico always holds exactly the published words.

[SPEC.md](SPEC.md) has the storage format.

## License

[CC0](LICENSE). The code, the word list and the meanings are all free to use for anything.
