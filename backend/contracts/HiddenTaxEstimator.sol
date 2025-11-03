// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, ebool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Hidden Tax Estimator - Encrypted Tax Calculation System
/// @notice A privacy-preserving tax estimation DApp using FHEVM
/// @dev All calculations are performed on encrypted data
contract HiddenTaxEstimator is ZamaEthereumConfig {
    // Default values (can be overridden by user settings)
    uint32 public constant DEFAULT_TAX_RATE_BPS = 2000; // 20% in basis points
    uint32 public constant DEFAULT_MIN_TAXABLE_THRESHOLD = 50000;
    uint32 public constant MIN_TAX_DUE_THRESHOLD = 1000; // Minimum tax due for compliance

    // User data structure
    struct UserTaxData {
        euint32 income;      // Encrypted income
        euint32 expenses;     // Encrypted expenses
        euint32 taxableIncome; // Encrypted taxable income (income - expenses)
        euint32 taxDue;      // Encrypted tax due
        euint32 taxRateBps;  // Encrypted tax rate in basis points
        euint32 minTaxableThreshold; // Encrypted minimum taxable income threshold
    }

    // Mapping from user address to their tax data
    mapping(address => UserTaxData) public userTaxData;

    /// @notice Submit encrypted income and expenses data with user-defined tax rate and threshold
    /// @param encryptedIncome The encrypted income value
    /// @param encryptedExpenses The encrypted expenses value
    /// @param encryptedTaxRateBps The encrypted tax rate in basis points (e.g., 2000 = 20%)
    /// @param encryptedMinTaxableThreshold The encrypted minimum taxable income threshold
    /// @param inputProof The input proof for verification
    function submitTaxData(
        externalEuint32 encryptedIncome,
        externalEuint32 encryptedExpenses,
        externalEuint32 encryptedTaxRateBps,
        externalEuint32 encryptedMinTaxableThreshold,
        bytes calldata inputProof
    ) external {
        // Convert external encrypted inputs to internal encrypted types
        euint32 income = FHE.fromExternal(encryptedIncome, inputProof);
        euint32 expenses = FHE.fromExternal(encryptedExpenses, inputProof);
        euint32 taxRateBps = FHE.fromExternal(encryptedTaxRateBps, inputProof);
        euint32 minTaxableThreshold = FHE.fromExternal(encryptedMinTaxableThreshold, inputProof);

        // Calculate taxable income: income - expenses
        euint32 taxableIncome = FHE.sub(income, expenses);

        // Calculate tax due: taxableIncome * taxRate / 10000
        // Note: We use division by 10000 since tax rate is in basis points
        euint32 taxDue = FHE.div(FHE.mul(taxableIncome, taxRateBps), 10000);

        // Store user data
        UserTaxData storage data = userTaxData[msg.sender];
        data.income = income;
        data.expenses = expenses;
        data.taxableIncome = taxableIncome;
        data.taxDue = taxDue;
        data.taxRateBps = taxRateBps;
        data.minTaxableThreshold = minTaxableThreshold;

        // Grant permissions for decryption
        FHE.allowThis(data.income);
        FHE.allow(data.income, msg.sender);
        FHE.allowThis(data.expenses);
        FHE.allow(data.expenses, msg.sender);
        FHE.allowThis(data.taxableIncome);
        FHE.allow(data.taxableIncome, msg.sender);
        FHE.allowThis(data.taxDue);
        FHE.allow(data.taxDue, msg.sender);
        FHE.allowThis(data.taxRateBps);
        FHE.allow(data.taxRateBps, msg.sender);
        FHE.allowThis(data.minTaxableThreshold);
        FHE.allow(data.minTaxableThreshold, msg.sender);
    }

    /// @notice Get encrypted income for a user
    /// @param userAddress The address of the user
    /// @return The encrypted income
    function getIncome(address userAddress) external view returns (euint32) {
        return userTaxData[userAddress].income;
    }

    /// @notice Get encrypted expenses for a user
    /// @param userAddress The address of the user
    /// @return The encrypted expenses
    function getExpenses(address userAddress) external view returns (euint32) {
        return userTaxData[userAddress].expenses;
    }

    /// @notice Get encrypted taxable income for a user
    /// @param userAddress The address of the user
    /// @return The encrypted taxable income
    function getTaxableIncome(address userAddress) external view returns (euint32) {
        return userTaxData[userAddress].taxableIncome;
    }

    /// @notice Get encrypted tax due for a user
    /// @param userAddress The address of the user
    /// @return The encrypted tax due
    function getTaxDue(address userAddress) external view returns (euint32) {
        return userTaxData[userAddress].taxDue;
    }

    /// @notice Verify if taxable income meets the minimum threshold (using user's configured threshold)
    /// @param userAddress The address of the user
    /// @return true if taxable income >= user's minTaxableThreshold, false otherwise
    function verifyTaxableIncomeThreshold(address userAddress) external returns (ebool) {
        euint32 taxableIncome = userTaxData[userAddress].taxableIncome;
        euint32 minThreshold = userTaxData[userAddress].minTaxableThreshold;
        return FHE.ge(taxableIncome, minThreshold);
    }

    /// @notice Verify if tax due meets the compliance threshold
    /// @param userAddress The address of the user
    /// @return true if tax due >= MIN_TAX_DUE_THRESHOLD, false otherwise
    function verifyTaxDueCompliance(address userAddress) external returns (ebool) {
        euint32 taxDue = userTaxData[userAddress].taxDue;
        return FHE.ge(taxDue, FHE.asEuint32(MIN_TAX_DUE_THRESHOLD));
    }

    /// @notice Check if user qualifies for tax exemption (tax due == 0)
    /// @param userAddress The address of the user
    /// @return true if tax due is zero, false otherwise
    function checkTaxExemption(address userAddress) external returns (ebool) {
        euint32 taxDue = userTaxData[userAddress].taxDue;
        return FHE.eq(taxDue, FHE.asEuint32(0));
    }
}
