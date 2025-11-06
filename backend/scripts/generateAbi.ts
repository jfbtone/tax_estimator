/**
 * Script to generate frontend ABI and addresses from Hardhat deployments
 * Automatically scans all deployment directories and fetches existing deployments
 * Skips networks that are not deployed
 * Supports Sepolia network (chainId: 11155111)
 * 
 * Run with: npm run genabi
 */

import * as fs from "fs";
import * as path from "path";
import { HardhatRuntimeEnvironment } from "hardhat/types";

interface AddressEntry {
  address?: string;
  chainId?: number;
  chainName?: string;
}

async function scanAllDeployments(hre: HardhatRuntimeEnvironment) {
  const deploymentsBaseDir = path.join(__dirname, "..", "deployments");
  const frontendAbiDir = path.join(__dirname, "..", "..", "frontend", "abi");
  const contractName = "HiddenTaxEstimator";

  console.log("🔍 Scanning for existing deployments...\n");

  // Network to chainId mapping (common networks)
  const networkToChainId: Record<string, number> = {
    sepolia: 11155111,
    mainnet: 1,
    goerli: 5,
    hardhat: 31337,
    anvil: 31337,
  };

  // Ensure frontend abi directory exists
  if (!fs.existsSync(frontendAbiDir)) {
    fs.mkdirSync(frontendAbiDir, { recursive: true });
  }

  // Check if deployments directory exists
  if (!fs.existsSync(deploymentsBaseDir)) {
    console.log("⚠️  No deployments directory found. Please deploy contracts first.");
    return;
  }

  // Read all network directories
  const networkDirs = fs.readdirSync(deploymentsBaseDir).filter((item) => {
    const itemPath = path.join(deploymentsBaseDir, item);
    return fs.statSync(itemPath).isDirectory();
  });

  if (networkDirs.length === 0) {
    console.log("⚠️  No network deployment directories found.");
    return;
  }

  // Collect all deployments
  const deployments: Array<{
    network: string;
    chainId: number;
    address: string;
  }> = [];

  for (const networkDir of networkDirs) {
    const deploymentFile = path.join(deploymentsBaseDir, networkDir, `${contractName}.json`);

    if (!fs.existsSync(deploymentFile)) {
      console.log(`⏭️  Skipping ${networkDir}: No deployment found`);
      continue;
    }

    try {
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, "utf-8"));
      if (deployment.address) {
        const chainId = deployment.networkId || networkToChainId[networkDir] || 0;
        deployments.push({
          network: networkDir,
          chainId,
          address: deployment.address,
        });
        console.log(`✓ Found deployment on ${networkDir} (chainId: ${chainId}): ${deployment.address}`);
      }
    } catch (error) {
      console.log(`⚠️  Error reading deployment for ${networkDir}: ${error}`);
    }
  }

  if (deployments.length === 0) {
    console.log("\n⚠️  No valid deployments found. Please deploy contracts first.");
    return;
  }

  // Read ABI from artifacts
  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    `${contractName}.sol`,
    `${contractName}.json`
  );

  if (!fs.existsSync(artifactPath)) {
    console.log(`\n⚠️  Artifact not found at ${artifactPath}. Please compile first.`);
    console.log("   Run: npm run compile");
    return;
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
  const abi = artifact.abi;

  if (!abi || abi.length === 0) {
    console.log(`\n⚠️  No ABI found in artifact.`);
    return;
  }

  console.log(`\n✓ Found ABI with ${abi.length} entries`);

  // Generate ABI file (use latest deployment network info)
  const latestDeployment = deployments[deployments.length - 1];
  const abiFilePath = path.join(frontendAbiDir, `${contractName}ABI.ts`);
  const abiContent = `// Auto-generated ABI for ${contractName}
// Generated at: ${new Date().toISOString()}
// Networks with deployments: ${deployments.map((d) => d.network).join(", ")}

export const ${contractName}ABI = {
  abi: ${JSON.stringify(abi, null, 2)} as const,
};
`;

  fs.writeFileSync(abiFilePath, abiContent, "utf-8");
  console.log(`✓ Generated ABI file: ${abiFilePath}`);

  // Generate addresses file
  const addressesFilePath = path.join(frontendAbiDir, `${contractName}Addresses.ts`);
  let addresses: Record<string, AddressEntry> = {};

  // Read existing addresses if file exists to preserve other chain IDs
  if (fs.existsSync(addressesFilePath)) {
    try {
      const existingContent = fs.readFileSync(addressesFilePath, "utf-8");
      // Try to extract the addresses object using regex
      const jsonMatch = existingContent.match(/=\s*({[\s\S]*?});/);
      if (jsonMatch) {
        try {
          addresses = JSON.parse(jsonMatch[1]);
        } catch {
          // If JSON.parse fails, try to manually extract entries
          console.log("Note: Could not parse existing addresses file, will regenerate");
        }
      }
    } catch (error) {
      console.log("Note: Could not read existing addresses file, will create new one");
    }
  }

  // Update addresses with all found deployments
  for (const deployment of deployments) {
    addresses[deployment.chainId.toString()] = {
      address: deployment.address,
      chainId: deployment.chainId,
      chainName: deployment.network,
    };
  }

  // Sort addresses by chainId for better readability
  const sortedAddresses: Record<string, AddressEntry> = {};
  Object.keys(addresses)
    .sort((a, b) => parseInt(a) - parseInt(b))
    .forEach((key) => {
      sortedAddresses[key] = addresses[key];
    });

  // Generate addresses file content
  const addressesContent = `// Auto-generated addresses for ${contractName}
// Generated at: ${new Date().toISOString()}
// 
// ChainId mappings:
${Object.entries(sortedAddresses)
  .map(([key, value]) => `//   ${key}: ${value.address} (${value.chainName || "unknown"})`)
  .join("\n")}

export const ${contractName}Addresses: Record<
  string,
  { address?: string; chainId?: number; chainName?: string }
> = ${JSON.stringify(sortedAddresses, null, 2)};
`;

  fs.writeFileSync(addressesFilePath, addressesContent, "utf-8");
  console.log(`✓ Generated addresses file: ${addressesFilePath}`);

  console.log(`\n✅ Successfully generated ABI and addresses for ${contractName}`);
  console.log(`   Found ${deployments.length} deployment(s) across ${new Set(deployments.map((d) => d.network)).size} network(s)`);
  console.log(`   Sepolia (11155111) deployment: ${sortedAddresses["11155111"]?.address || "Not deployed"}`);
}

async function main() {
  const hre = await import("hardhat");
  await scanAllDeployments(hre as any);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

