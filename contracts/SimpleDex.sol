// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./IDex.sol";

contract SimpleDex is Ownable, IDex {
    IERC20 public tokenA;
    IERC20 public tokenB;
    uint256 public reserveA;
    uint256 public reserveB;

    event LiquidityAdded(
        address indexed provider,
        uint256 amountA,
        uint256 amountB
    );

    event LiquidityRemoved(
        address indexed provider,
        uint256 amountA,
        uint256 amountB
    );

    event SwappedAforB(
        address indexed user,
        uint256 amountAIn,
        uint256 amountBOut
    );

    event SwappedBforA(
        address indexed user,
        uint256 amountBIn,
        uint256 amountAOut
    );

    constructor(address _tokenA, address _tokenB) Ownable(msg.sender) {
        require(_tokenA != address(0), "TokenA address cannot be zero");
        require(_tokenB != address(0), "TokenB address cannot be zero");
        require(_tokenA != _tokenB, "Tokens must be different");
        tokenA = IERC20(_tokenA);
        tokenB = IERC20(_tokenB);
    }

    modifier onlyOwnerOrRevert() {
        require(owner() == msg.sender, "Only owner can call this function");
        _;
    }

    function addLiquidity(
        uint256 amountA,
        uint256 amountB
    ) external onlyOwnerOrRevert {
        require(amountA > 0 && amountB > 0, "Amounts must be greater than 0");
        require(
            tokenA.allowance(msg.sender, address(this)) >= amountA,
            "Insufficient TokenA allowance"
        );
        require(
            tokenB.allowance(msg.sender, address(this)) >= amountB,
            "Insufficient TokenB allowance"
        );
        reserveA += amountA;
        reserveB += amountB;
        emit LiquidityAdded(msg.sender, amountA, amountB);
    }

    function removeLiquidity(
        uint256 amountA,
        uint256 amountB
    ) external onlyOwnerOrRevert {
        require(amountA <= reserveA, "Insufficient TokenA reserves");
        require(amountB <= reserveB, "Insufficient TokenB reserves");
        reserveA -= amountA;
        reserveB -= amountB;
        emit LiquidityRemoved(msg.sender, amountA, amountB);
    }

    function swapAforB(uint256 amountAIn) external {
        require(amountAIn > 0, "Amount must be greater than 0");
        require(reserveA > 0 && reserveB > 0, "Insufficient liquidity");
        require(
            tokenA.balanceOf(msg.sender) >= amountAIn,
            "Insufficient TokenA balance"
        );
        require(
            tokenA.allowance(msg.sender, address(this)) >= amountAIn,
            "Insufficient TokenA allowance"
        );
        uint256 amountBOut = getAmountOut(amountAIn, reserveA, reserveB);
        reserveA += amountAIn;
        reserveB -= amountBOut;
        emit SwappedAforB(msg.sender, amountAIn, amountBOut);
    }

    function swapBforA(uint256 amountBIn) external {
        require(amountBIn > 0, "Amount must be greater than 0");
        require(reserveA > 0 && reserveB > 0, "Insufficient liquidity");
        require(
            tokenB.allowance(msg.sender, address(this)) >= amountBIn,
            "Insufficient TokenB allowance"
        );
        uint256 amountAOut = getAmountOut(amountBIn, reserveB, reserveA);
        reserveB += amountBIn;
        reserveA -= amountAOut;
        emit SwappedBforA(msg.sender, amountBIn, amountAOut);
    }

    function getPrice(address _token) external view returns (uint256) {
        require(
            _token == address(tokenA) || _token == address(tokenB),
            "Invalid token address"
        );
        require(reserveA > 0 && reserveB > 0, "No liquidity");
        if (_token == address(tokenA)) {
            return (reserveB * 1e18) / reserveA;
        } else {
            return (reserveA * 1e18) / reserveB;
        }
    }

    function getAmountOut(
        uint256 amountIn,
        uint256 reserveIn,
        uint256 reserveOut
    ) internal pure returns (uint256) {
        uint256 numerator = amountIn * reserveOut;
        uint256 denominator = reserveIn + amountIn;
        require(numerator / denominator > 0, "Insufficient output amount");
        return numerator / denominator;
    }
}
