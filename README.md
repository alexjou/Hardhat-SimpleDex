# SimpleDex Project - Simple Decentralized Exchange

This project implements a simplified decentralized exchange (DEX) using Solidity smart contracts and the Hardhat framework. The project includes custom ERC20 tokens and a DEX that allows adding/removing liquidity and swapping between tokens.

## Project Overview

The project consists of four main contracts:
- **TokenA.sol** and **TokenB.sol**: ERC20 tokens to be traded on the DEX
- **IDex.sol**: Interface that defines the main DEX functions
- **SimpleDex.sol**: DEX implementation with basic functionalities

## Main Features

The SimpleDex contract implements the following functionalities:
- Adding liquidity by the owner
- Removing liquidity by the owner
- Swapping TokenA for TokenB
- Swapping TokenB for TokenA
- Querying token prices

## Execution Commands

To work with this project, you can use the following commands:

```shell
# Install dependencies
npm install

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Run tests with gas report
REPORT_GAS=true npx hardhat test

# Start local Hardhat node for development
npx hardhat node

# Deploy contract using Hardhat Ignition
npx hardhat ignition deploy ./ignition/modules/Lock.js
```

## Tests

The project includes comprehensive tests for all functionalities, including:
- Tests for ERC20 token operations
- Tests for adding and removing liquidity
- Tests for token swaps
- Tests for error conditions
- Complete coverage of contract requirements
