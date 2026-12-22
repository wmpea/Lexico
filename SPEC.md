# Lexico: specification

## Entries

There are 5,000 entries, stored as `word|pos|meaning` in printable ASCII. `|` never appears inside a field.

- **word** is lowercase `a`–`z`, with single hyphens or spaces between parts. No word is longer than 16 bytes.
- **pos** is one or more of `n`, `v`, `adj`, `adv`, `prep`, `conj`, `pron`, `num`, `art`, `interj`, separated by `, `.
- **meaning** is English. `;` separates different senses, and `,` separates near-synonyms. Verbs start with `to`.

Entries are sorted by the bytes of `word`, so a space sorts before a hyphen, and both sort before letters. No word appears twice.

## Pages

The entries are split into six pages: 834 in each of the first five, and 830 in the last. Entry `i` is number `i % 834` on page `i / 834`.

A page with `n` entries is:

1. `n + 1` offsets, each a 2-byte big-endian number counted from the start of the page
2. the entries, joined with nothing between them

Entry `k` runs from offset `k` up to offset `k + 1`. The last offset is the length of the page.

Each page is the code of its own contract, after one `0x00` byte. That byte is STOP, so calling a page does nothing.

## Commitment

```
PAGES_HASH = keccak256(keccak256(page0) ‖ keccak256(page1) ‖ … ‖ keccak256(page5))
```

The leading `0x00` isn't part of the hash. The constructor takes the six page addresses, computes this from their code, and reverts with `WrongPages` if it doesn't match. Anyone can deploy the pages, and it doesn't matter who did.

## Lookup

`find` and `lookup` change `A`–`Z` to lowercase and leave everything else alone. They don't trim spaces, remove accents or undo plurals and verb endings. The search is binary, and reads at most 13 entries. An empty word, a word over 32 bytes or a word containing `|` is never found.

`find` returns `(false, 0)` for a missing word, and 0 is also the place of the first entry, so check `found`.

`pick(seed)` is `entry(seed % 5000)`.

## Changing the words

Before deployment, edit `data/lexico.txt`, run `npm run build`, and put the hash it prints in `contracts/Lexico.sol`. The scripts and the contract both expect exactly 5,000 entries.

After deployment, nothing can change. A longer or corrected dictionary would be a new contract.
