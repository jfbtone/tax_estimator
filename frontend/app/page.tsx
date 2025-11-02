"use client";

import { useState } from "react";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useHiddenTaxEstimator } from "@/hooks/useHiddenTaxEstimator";
import { errorNotDeployed } from "@/components/ErrorNotDeployed";

export default function Home() {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const taxEstimator = useHiddenTaxEstimator({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [income, setIncome] = useState<string>("");
  const [expenses, setExpenses] = useState<string>("");
  const [taxRateBps, setTaxRateBps] = useState<string>("2000");
  const [minTaxableThreshold, setMinTaxableThreshold] = useState<string>("50000");

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="mb-8">
            <h1 className="text-5xl font-bold mb-4" style={{ 
              background: 'linear-gradient(135deg, #B91C1C 0%, #1E3A8A 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              🔐 Hidden Tax Estimator
            </h1>
            <p className="text-xl text-gray-700 mb-2">Privacy-Preserving Tax Calculation</p>
            <p className="text-sm text-gray-500">Powered by Fully Homomorphic Encryption (FHE)</p>
          </div>
          <button
            className="btn-primary text-lg px-10 py-4"
            onClick={connect}
          >
            <span className="mr-2">🦊</span>
            Connect MetaMask Wallet
          </button>
        </div>
      </div>
    );
  }

  if (chainId !== undefined && taxEstimator.isDeployed === false) {
    return errorNotDeployed(chainId);
  }

  const handleSubmit = () => {
    const incomeNum = parseInt(income);
    const expensesNum = parseInt(expenses);
    const taxRateBpsNum = parseInt(taxRateBps);
    const minTaxableThresholdNum = parseInt(minTaxableThreshold);

    if (
      isNaN(incomeNum) ||
      isNaN(expensesNum) ||
      isNaN(taxRateBpsNum) ||
      isNaN(minTaxableThresholdNum) ||
      incomeNum < 0 ||
      expensesNum < 0 ||
      taxRateBpsNum < 0 ||
      taxRateBpsNum > 10000 ||
      minTaxableThresholdNum < 0
    ) {
      alert(
        "⚠️ Invalid Input\n\nPlease enter valid positive numbers.\nTax rate must be between 0 and 10000 (representing 0-100%)."
      );
      return;
    }

    taxEstimator.submitTaxData(incomeNum, expensesNum, taxRateBpsNum, minTaxableThresholdNum);
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="card mb-8 bg-gradient-to-r from-red-700 to-blue-900 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">🔐 Hidden Tax Estimator</h1>
              <p className="text-lg opacity-90">Privacy-Preserving Tax Calculation with FHE Technology</p>
            </div>
            <div className="text-right">
              <div className="badge bg-white text-gray-800 mb-2">
                <span className="mr-1">🌐</span>
                Chain ID: {chainId}
              </div>
              <div className="text-sm opacity-90">
                {accounts && accounts.length > 0 && (
                  <div className="font-mono text-xs">
                    {accounts[0].slice(0, 6)}...{accounts[0].slice(-4)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - System Status */}
          <div className="space-y-6">
            {/* Contract Info */}
            <div className="card">
              <h2 className="card-header text-gray-800">📋 Contract Status</h2>
              <div className="space-y-2">
                {printProperty("Contract Address", taxEstimator.contractAddress)}
                {printProperty("Deployment Status", taxEstimator.isDeployed)}
              </div>
            </div>

            {/* FHEVM Status */}
            <div className="card">
              <h2 className="card-header text-gray-800">⚙️ FHEVM Instance</h2>
              <div className="space-y-2">
                {printProperty("Instance Status", fhevmInstance ? "Ready" : "Initializing")}
                {printProperty("Connection", fhevmStatus)}
                {fhevmError && (
                  <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 text-sm font-semibold">⚠️ Error</p>
                    <p className="text-red-600 text-xs mt-1">{fhevmError instanceof Error ? fhevmError.message : String(fhevmError)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Encrypted Handles */}
            <div className="card">
              <h2 className="card-header text-gray-800">🔑 Encrypted Data Handles</h2>
              <div className="space-y-2">
                {printHandle("💰 Income", taxEstimator.incomeHandle)}
                {printHandle("💳 Expenses", taxEstimator.expensesHandle)}
                {printHandle("📊 Taxable Income", taxEstimator.taxableIncomeHandle)}
                {printHandle("💵 Tax Due", taxEstimator.taxDueHandle)}
              </div>
            </div>
          </div>

          {/* Middle Column - Input Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tax Data Input */}
            <div className="card">
              <h2 className="card-header text-gray-800">📝 Submit Tax Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2 text-sm">
                    💰 Annual Income
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g., 100000"
                    value={income}
                    onChange={(e) => setIncome(e.target.value)}
                    disabled={!taxEstimator.canSubmit}
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-2 text-sm">
                    💳 Annual Expenses
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g., 30000"
                    value={expenses}
                    onChange={(e) => setExpenses(e.target.value)}
                    disabled={!taxEstimator.canSubmit}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2 text-sm">
                    📊 Tax Rate (Basis Points)
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g., 2000"
                    value={taxRateBps}
                    onChange={(e) => setTaxRateBps(e.target.value)}
                    disabled={!taxEstimator.canSubmit}
                    min="0"
                    max="10000"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    💡 Examples: 1000 = 10%, 2000 = 20%, 2500 = 25%
                  </p>
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-2 text-sm">
                    🎯 Minimum Taxable Threshold
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g., 50000"
                    value={minTaxableThreshold}
                    onChange={(e) => setMinTaxableThreshold(e.target.value)}
                    disabled={!taxEstimator.canSubmit}
                    min="0"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    💡 Income below this amount is not taxable
                  </p>
                </div>
              </div>
              
              <button
                className="btn-primary w-full text-lg"
                disabled={!taxEstimator.canSubmit}
                onClick={handleSubmit}
              >
                {taxEstimator.canSubmit ? (
                  taxEstimator.isSubmitting ? (
                    <>
                      <span className="inline-block animate-spin mr-2">⏳</span>
                      Processing Transaction...
                    </>
                  ) : (
                    <>
                      <span className="mr-2">🚀</span>
                      Submit Encrypted Tax Data
                    </>
                  )
                ) : (
                  <>
                    <span className="mr-2">⏸️</span>
                    Waiting for System Ready
                  </>
                )}
              </button>
            </div>

            {/* Decryption Section */}
            <div className="card bg-gradient-to-br from-blue-50 to-red-50">
              <h2 className="card-header text-gray-800">🔓 Tax Calculation Result</h2>
              <div className="mb-6">
                {taxEstimator.isDecrypted ? (
                  <div className="bg-white rounded-xl p-6 border-2 border-green-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Your Calculated Tax Due</p>
                        <p className="text-4xl font-bold text-green-700">
                          {taxEstimator.clearTaxDue?.toString()} units
                        </p>
                      </div>
                      <div className="text-6xl">✅</div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl p-6 border-2 border-gray-300">
                    <div className="flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="text-5xl mb-2">🔒</div>
                        <p className="text-lg font-semibold">Tax Due is Encrypted</p>
                        <p className="text-sm mt-1">Click the button below to decrypt and view your tax calculation</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <button
                className="btn-secondary w-full text-lg"
                disabled={!taxEstimator.canDecrypt}
                onClick={taxEstimator.decryptTaxDue}
              >
                {taxEstimator.canDecrypt ? (
                  <>
                    <span className="mr-2">🔓</span>
                    Decrypt Tax Due Value
                  </>
                ) : taxEstimator.isDecrypted ? (
                  <>
                    <span className="mr-2">✅</span>
                    Decrypted: {taxEstimator.clearTaxDue} units
                  </>
                ) : taxEstimator.isDecrypting ? (
                  <>
                    <span className="inline-block animate-spin mr-2">⏳</span>
                    Decrypting Secure Data...
                  </>
                ) : (
                  <>
                    <span className="mr-2">⏸️</span>
                    Submit Data First to Enable Decryption
                  </>
                )}
              </button>
            </div>

            {/* Status Messages */}
            {taxEstimator.message && (
              <div className="card border-l-4 border-blue-600">
                <h2 className="card-header text-gray-800">📢 System Status</h2>
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-gray-800 font-medium">{taxEstimator.message}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function printProperty(name: string, value: unknown) {
  let displayValue: string;
  let badgeClass = "badge badge-info";

  if (typeof value === "boolean") {
    badgeClass = value ? "badge badge-success" : "badge badge-error";
    displayValue = value ? "✓ Active" : "✗ Inactive";
  } else if (typeof value === "string" || typeof value === "number") {
    displayValue = String(value);
    if (displayValue === "undefined" || displayValue === "null") {
      badgeClass = "badge badge-warning";
      displayValue = "Pending...";
    }
  } else if (typeof value === "bigint") {
    displayValue = String(value);
  } else if (value === null) {
    badgeClass = "badge badge-warning";
    displayValue = "Not Available";
  } else if (value === undefined) {
    badgeClass = "badge badge-warning";
    displayValue = "Pending...";
  } else if (value instanceof Error) {
    badgeClass = "badge badge-error";
    displayValue = value.message;
  } else {
    displayValue = JSON.stringify(value);
  }

  return (
    <div className="property-row">
      <span className="property-label">{name}</span>
      <span className={badgeClass + " text-xs"}>{displayValue}</span>
    </div>
  );
}

function printHandle(name: string, handle: string | undefined) {
  if (!handle || handle === "0x0000000000000000000000000000000000000000000000000000000000000000") {
    return (
      <div className="property-row">
        <span className="property-label">{name}</span>
        <span className="badge badge-warning text-xs">Not Generated</span>
      </div>
    );
  }

  return (
    <div className="property-row">
      <span className="property-label">{name}</span>
      <span className="property-value text-xs">
        {handle.slice(0, 10)}...{handle.slice(-8)}
      </span>
    </div>
  );
}
