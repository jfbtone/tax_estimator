/**
 * Error component displayed when the HiddenTaxEstimator contract is not deployed
 * @param chainId - The current chain ID
 */
export function errorNotDeployed(chainId: number | undefined) {
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-4xl w-full">
        {/* Error Card */}
        <div className="card border-l-4 border-red-600">
          {/* Header */}
          <div className="flex items-center mb-6">
            <div className="text-6xl mr-4">⚠️</div>
            <div>
              <h1 className="text-3xl font-bold text-red-700 mb-2">
                Contract Deployment Required
              </h1>
              <p className="text-lg text-gray-700">
                The <span className="font-mono bg-red-100 px-2 py-1 rounded text-red-700">HiddenTaxEstimator.sol</span> contract is not available
              </p>
            </div>
          </div>

          {/* Network Info */}
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center">
              <span className="text-3xl mr-3">🌐</span>
              <div>
                <p className="text-sm text-gray-600 mb-1">Current Network</p>
                <p className="text-xl font-bold text-gray-800">
                  Chain ID: <span className="font-mono text-red-700">{chainId}</span>
                  {chainId === 11155111 && (
                    <span className="ml-2 badge badge-info">Sepolia Testnet</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Problem Description */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-3 flex items-center">
              <span className="mr-2">🔍</span>
              What's the Issue?
            </h2>
            <p className="text-gray-700 leading-relaxed">
              The <span className="font-mono bg-gray-100 px-2 py-1 rounded">HiddenTaxEstimator</span> smart contract 
              has not been deployed to the current blockchain network, or the deployment address is missing from 
              the application configuration.
            </p>
          </div>

          {/* Solution 1 */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-3 flex items-center">
              <span className="mr-2">💡</span>
              Solution 1: Deploy the Contract
            </h2>
            <p className="text-gray-700 mb-3">
              Deploy the contract to your current network by running the following command:
            </p>
            <div className="bg-gray-900 rounded-xl p-6 font-mono text-sm overflow-x-auto">
              <p className="text-gray-500 mb-2"># Navigate to backend directory first</p>
              <p className="text-white">
                npx hardhat deploy --network{" "}
                <span className="text-red-400">
                  {chainId === 11155111 ? "sepolia" : "your-network-name"}
                </span>
              </p>
            </div>
          </div>

          {/* Solution 2 */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-3 flex items-center">
              <span className="mr-2">🔄</span>
              Solution 2: Switch Network
            </h2>
            <p className="text-gray-700 mb-3">
              Alternatively, you can switch to a network where the contract is already deployed:
            </p>
            <ul className="space-y-2">
              <li className="flex items-start">
                <span className="text-blue-600 mr-2">•</span>
                <span className="text-gray-700">
                  Open your <span className="font-semibold">MetaMask</span> wallet extension
                </span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-600 mr-2">•</span>
                <span className="text-gray-700">
                  Select a network where the contract has been deployed (e.g., Local Hardhat Node)
                </span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-600 mr-2">•</span>
                <span className="text-gray-700">
                  Refresh this page to reconnect
                </span>
              </li>
            </ul>
          </div>

          {/* Help Section */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <div className="flex items-start">
              <span className="text-2xl mr-3">💬</span>
              <div>
                <p className="font-semibold text-blue-800 mb-1">Need Help?</p>
                <p className="text-sm text-blue-700">
                  Make sure you have properly configured your blockchain network and have the necessary 
                  deployment permissions. Check the backend logs for any deployment errors.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
