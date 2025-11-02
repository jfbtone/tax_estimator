import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedHiddenTaxEstimator = await deploy("HiddenTaxEstimator", {
    from: deployer,
    log: true,
  });

  console.log(`HiddenTaxEstimator contract: `, deployedHiddenTaxEstimator.address);
};
export default func;
func.id = "deploy_hiddenTaxEstimator"; // id required to prevent reexecution
func.tags = ["HiddenTaxEstimator"];
