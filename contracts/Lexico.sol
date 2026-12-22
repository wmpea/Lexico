// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

import {ILexico} from "./ILexico.sol";

/// @title Lexico
/// @notice A dictionary of Interlingua, onchain. No owner, no upgrades, no fees.
/// @dev The text lives as the code of six page contracts, in alphabetical order. The constructor checks them
///      against PAGES_HASH, so a deployed Lexico always holds exactly the published dictionary.
contract Lexico is ILexico {
    /// @notice The pages don't match the published dictionary.
    error WrongPages();

    /// @notice keccak256 of the six pages' keccak256 hashes, joined in order.
    bytes32 public constant PAGES_HASH = 0x61f42920347240ca12fb0568fa0ba67cfbee3060dbd35420212beea089b7696d;

    uint256 private constant TOTAL = 5000;
    uint256 private constant PER_PAGE = 834;

    address private immutable _page0;
    address private immutable _page1;
    address private immutable _page2;
    address private immutable _page3;
    address private immutable _page4;
    address private immutable _page5;

    constructor(address[6] memory pages_) {
        bytes32[6] memory hashes;
        for (uint256 i; i < 6; ++i) {
            address p = pages_[i];
            // Each page starts with a STOP byte, so nothing can ever run it
            if (p.code.length < 2 || p.code[0] != 0x00) revert WrongPages();
            hashes[i] = keccak256(_read(p, 0, p.code.length - 1));
        }
        if (keccak256(abi.encodePacked(hashes)) != PAGES_HASH) revert WrongPages();

        _page0 = pages_[0];
        _page1 = pages_[1];
        _page2 = pages_[2];
        _page3 = pages_[3];
        _page4 = pages_[4];
        _page5 = pages_[5];
    }

    /// @inheritdoc ILexico
    function total() external pure returns (uint256) {
        return TOTAL;
    }

    /// @inheritdoc ILexico
    function lookup(string calldata word) external view returns (string memory pos, string memory meaning) {
        (bool found, uint256 index) = _find(word);
        if (!found) revert UnknownWord(word);
        (, pos, meaning) = _entry(index);
    }

    /// @inheritdoc ILexico
    function find(string calldata word) external view returns (bool found, uint256 index) {
        return _find(word);
    }

    /// @inheritdoc ILexico
    function entry(uint256 index) external view returns (string memory, string memory, string memory) {
        if (index >= TOTAL) revert NoSuchEntry(index);
        return _entry(index);
    }

    /// @inheritdoc ILexico
    function pick(uint256 seed) external view returns (string memory, string memory, string memory) {
        return _entry(seed % TOTAL);
    }

    /// @notice The contracts that hold the text.
    function pages() public view returns (address[6] memory) {
        return [_page0, _page1, _page2, _page3, _page4, _page5];
    }

    // --- Search ---

    /// @dev Binary search. At most 13 entries are read.
    function _find(string calldata word) private view returns (bool, uint256) {
        bytes memory key = bytes(word);
        // Longest headword is far shorter than this; anything longer can't match
        if (key.length == 0 || key.length > 32) return (false, 0);
        for (uint256 i; i < key.length; ++i) {
            bytes1 c = key[i];
            if (c >= "A" && c <= "Z") key[i] = bytes1(uint8(c) + 32);
            // "|" separates fields, so it can never be part of a word
            else if (c == "|") return (false, 0);
        }

        uint256 low;
        uint256 high = TOTAL;
        while (low < high) {
            uint256 mid = (low + high) / 2;
            int256 order = _compare(key, _raw(mid));
            if (order == 0) return (true, mid);
            if (order < 0) high = mid;
            else low = mid + 1;
        }
        return (false, 0);
    }

    /// @dev Compares a word with an entry's headword: negative if it sorts first, 0 if they're the same.
    function _compare(bytes memory key, bytes memory raw) private pure returns (int256 order) {
        for (uint256 i;; ++i) {
            bool ended = raw[i] == "|";
            if (i == key.length) return ended ? int256(0) : int256(-1);
            if (ended) return 1;
            if (key[i] != raw[i]) return key[i] < raw[i] ? int256(-1) : int256(1);
        }
    }

    // --- Pages ---

    function _entry(uint256 index)
        private
        view
        returns (string memory word, string memory pos, string memory meaning)
    {
        bytes memory raw = _raw(index);
        uint256 a;
        while (raw[a] != "|") ++a;
        uint256 b = a + 1;
        while (raw[b] != "|") ++b;
        word = _slice(raw, 0, a);
        pos = _slice(raw, a + 1, b);
        meaning = _slice(raw, b + 1, raw.length);
    }

    /// @dev An entry as stored: word|part of speech|meaning.
    function _raw(uint256 index) private view returns (bytes memory) {
        address p = _page(index / PER_PAGE);
        bytes memory bounds = _read(p, (index % PER_PAGE) * 2, 4);
        uint256 start = (uint256(uint8(bounds[0])) << 8) | uint8(bounds[1]);
        uint256 end = (uint256(uint8(bounds[2])) << 8) | uint8(bounds[3]);
        return _read(p, start, end - start);
    }

    function _page(uint256 i) private view returns (address) {
        if (i == 0) return _page0;
        if (i == 1) return _page1;
        if (i == 2) return _page2;
        if (i == 3) return _page3;
        if (i == 4) return _page4;
        return _page5;
    }

    /// @dev Copies `size` bytes of a page, skipping its leading STOP byte.
    function _read(address p, uint256 offset, uint256 size) private view returns (bytes memory out) {
        out = new bytes(size);
        assembly ("memory-safe") {
            extcodecopy(p, add(out, 32), add(offset, 1), size)
        }
    }

    function _slice(bytes memory raw, uint256 from, uint256 to) private pure returns (string memory) {
        bytes memory out = new bytes(to - from);
        for (uint256 i; i < out.length; ++i) out[i] = raw[from + i];
        return string(out);
    }
}
