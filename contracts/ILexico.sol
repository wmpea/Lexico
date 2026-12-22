// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

/// @title ILexico
/// @notice A dictionary of Interlingua: 5,000 words, each with a part of speech and an English meaning.
interface ILexico {
    /// @notice The word isn't in the dictionary.
    error UnknownWord(string word);
    /// @notice The index is past the last entry.
    error NoSuchEntry(uint256 index);

    /// @notice How many entries there are.
    function total() external pure returns (uint256);

    /// @notice Looks up a word. Capital letters A-Z are read as lowercase. Reverts if the word isn't here.
    /// @return pos The part of speech: n, v, adj, adv, prep, conj, pron, num, art or interj. Some words have two.
    /// @return meaning The meaning in English.
    function lookup(string calldata word) external view returns (string memory pos, string memory meaning);

    /// @notice Finds a word without reverting.
    /// @return found Whether the word is in the dictionary.
    /// @return index Its place in alphabetical order. Zero when not found, so check `found` first.
    function find(string calldata word) external view returns (bool found, uint256 index);

    /// @notice The entry at a place in alphabetical order, from 0 to total() - 1.
    function entry(uint256 index)
        external
        view
        returns (string memory word, string memory pos, string memory meaning);

    /// @notice Turns any number into an entry. The same seed always gives the same one.
    /// @dev Only as random as the seed is.
    function pick(uint256 seed)
        external
        view
        returns (string memory word, string memory pos, string memory meaning);
}
