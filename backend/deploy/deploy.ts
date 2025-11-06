import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  // Deploy the HiddenTaxEstimator contract with FHEVM support
  const deployedHiddenTaxEstimator = await deploy("HiddenTaxEstimator", {
    from: deployer,
    log: true,
  });

  console.log(`HiddenTaxEstimator contract deployed at: `, deployedHiddenTaxEstimator.address);
};
export default func;
func.id = "deploy_hiddenTaxEstimator"; // id required to prevent reexecution
func.tags = ["HiddenTaxEstimator"];
