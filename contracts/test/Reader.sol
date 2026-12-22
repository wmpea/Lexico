// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

import {ILexico} from "../ILexico.sol";

/// @dev Test helper: another contract using Lexico, checked against the expected answers in bulk.
contract Reader {
    ILexico private immutable _lexico;

    constructor(ILexico lexico) {
        _lexico = lexico;
    }

    /// @dev Looks each word up all three ways and hashes what comes back.
    function digest(uint256 from, string[] calldata words) external view returns (bytes32 h) {
        for (uint256 i; i < words.length; ++i) {
            (bool found, uint256 index) = _lexico.find(words[i]);
            require(found && index == from + i, "find");
            (string memory pos, string memory meaning) = _lexico.lookup(words[i]);
            (string memory w, string memory p, string memory m) = _lexico.entry(index);
            require(keccak256(abi.encode(w, p, m)) == keccak256(abi.encode(words[i], pos, meaning)), "entry");
            h = keccak256(abi.encode(h, w, p, m));
        }
    }

    function lookupGas(string calldata word) external view returns (uint256) {
        uint256 g = gasleft();
        _lexico.lookup(word);
        return g - gasleft();
    }
}
