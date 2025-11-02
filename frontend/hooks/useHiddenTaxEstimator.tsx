"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

// Import generated ABI and addresses (will be generated after deployment)
import { HiddenTaxEstimatorABI } from "@/abi/HiddenTaxEstimatorABI";
import { HiddenTaxEstimatorAddresses } from "@/abi/HiddenTaxEstimatorAddresses";

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

type HiddenTaxEstimatorInfoType = {
  abi: typeof HiddenTaxEstimatorABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getHiddenTaxEstimatorByChainId(
  chainId: number | undefined
): HiddenTaxEstimatorInfoType {
  if (!chainId) {
    return { abi: HiddenTaxEstimatorABI.abi };
  }

  const entry =
    HiddenTaxEstimatorAddresses[chainId.toString() as keyof typeof HiddenTaxEstimatorAddresses];

  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: HiddenTaxEstimatorABI.abi, chainId };
  }

  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: HiddenTaxEstimatorABI.abi,
  };
}

export const useHiddenTaxEstimator = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  // States
  const [incomeHandle, setIncomeHandle] = useState<string | undefined>(undefined);
  const [expensesHandle, setExpensesHandle] = useState<string | undefined>(undefined);
  const [taxableIncomeHandle, setTaxableIncomeHandle] = useState<string | undefined>(undefined);
  const [taxDueHandle, setTaxDueHandle] = useState<string | undefined>(undefined);
  const [clearTaxDue, setClearTaxDue] = useState<ClearValueType | undefined>(undefined);
  const clearTaxDueRef = useRef<ClearValueType>(undefined);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const taxEstimatorRef = useRef<HiddenTaxEstimatorInfoType | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isSubmittingRef = useRef<boolean>(isSubmitting);

  const isDecrypted = taxDueHandle && taxDueHandle === clearTaxDue?.handle;

  // Contract info
  const taxEstimator = useMemo(() => {
    const c = getHiddenTaxEstimatorByChainId(chainId);
    taxEstimatorRef.current = c;
    // Only set error message when chainId is defined AND address is missing
    // Don't show message if chainId is undefined or if address exists
    if (chainId !== undefined && !c.address) {
      setMessage(`⚠️ Contract not deployed on this network (Chain ID: ${chainId}). Please deploy the contract or switch networks.`);
    } else if (c.address) {
      // Clear message when address is available
      setMessage("✅ Contract connected successfully! Ready to process your tax data.");
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!taxEstimator) {
      return undefined;
    }
    return Boolean(taxEstimator.address && taxEstimator.address !== ethers.ZeroAddress);
  }, [taxEstimator]);

  // Refresh data handles
  const refreshDataHandles = useCallback(() => {
    if (isRefreshingRef.current) {
      return;
    }

    if (
      !taxEstimatorRef.current ||
      !taxEstimatorRef.current?.chainId ||
      !taxEstimatorRef.current?.address ||
      !ethersReadonlyProvider ||
      !ethersSigner
    ) {
      setIncomeHandle(undefined);
      setExpensesHandle(undefined);
      setTaxableIncomeHandle(undefined);
      setTaxDueHandle(undefined);
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = taxEstimatorRef.current.chainId;
    const thisContractAddress = taxEstimatorRef.current.address;
    const userAddress = ethersSigner.address;

    const contract = new ethers.Contract(
      thisContractAddress,
      taxEstimatorRef.current.abi,
      ethersReadonlyProvider
    );

    Promise.all([
      contract.getIncome(userAddress),
      contract.getExpenses(userAddress),
      contract.getTaxableIncome(userAddress),
      contract.getTaxDue(userAddress),
    ])
      .then(([income, expenses, taxableIncome, taxDue]) => {
        if (
          sameChain.current(thisChainId) &&
          thisContractAddress === taxEstimatorRef.current?.address
        ) {
          setIncomeHandle(income);
          setExpensesHandle(expenses);
          setTaxableIncomeHandle(taxableIncome);
          setTaxDueHandle(taxDue);
        }
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      })
      .catch((e) => {
        setMessage("❌ Failed to retrieve encrypted data from blockchain. Error: " + e.message);
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      });
  }, [ethersReadonlyProvider, ethersSigner, sameChain]);

  useEffect(() => {
    if (isDeployed && ethersSigner) {
      refreshDataHandles();
    }
  }, [isDeployed, ethersSigner, refreshDataHandles]);

  // Submit tax data
  const canSubmit = useMemo(() => {
    return (
      taxEstimator.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isSubmitting
    );
  }, [taxEstimator.address, instance, ethersSigner, isRefreshing, isSubmitting]);

  const submitTaxData = useCallback(
    (income: number, expenses: number, taxRateBps: number, minTaxableThreshold: number) => {
      if (isRefreshingRef.current || isSubmittingRef.current) {
        return;
      }

      if (!taxEstimator.address || !instance || !ethersSigner) {
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = taxEstimator.address;
      const thisEthersSigner = ethersSigner;

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage("🔒 Encrypting your tax information with FHE technology...");

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisContractAddress !== taxEstimatorRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          input.add32(BigInt(income));
          input.add32(BigInt(expenses));
          input.add32(BigInt(taxRateBps));
          input.add32(BigInt(minTaxableThreshold));

          const enc = await input.encrypt();

          if (isStale()) {
            setMessage("⏸️ Operation cancelled - network or account changed");
            return;
          }

          setMessage("📤 Submitting encrypted data to blockchain...");

          const contract = new ethers.Contract(
            thisContractAddress,
            taxEstimator.abi,
            thisEthersSigner
          );

          const tx = await contract.submitTaxData(
            enc.handles[0], // income
            enc.handles[1], // expenses
            enc.handles[2], // taxRateBps
            enc.handles[3], // minTaxableThreshold
            enc.inputProof
          );

          setMessage(`⏳ Transaction submitted! Waiting for confirmation... (TX: ${tx.hash.slice(0, 10)}...)`);
          const receipt = await tx.wait();
          setMessage(`✅ Tax data successfully submitted and encrypted on blockchain! (Status: ${receipt?.status === 1 ? 'Success' : 'Failed'})`);

          if (isStale()) {
            setMessage("⏸️ Operation cancelled - network or account changed");
            return;
          }

          refreshDataHandles();
        } catch (error: any) {
          setMessage(`❌ Submission failed: ${error.message || 'Unknown error occurred'}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      taxEstimator.address,
      taxEstimator.abi,
      instance,
      chainId,
      refreshDataHandles,
      sameChain,
      sameSigner,
    ]
  );

  // Decrypt tax due
  const canDecrypt = useMemo(() => {
    return (
      taxEstimator.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isDecrypting &&
      taxDueHandle &&
      taxDueHandle !== ethers.ZeroHash &&
      taxDueHandle !== clearTaxDue?.handle
    );
  }, [
    taxEstimator.address,
    instance,
    ethersSigner,
    isRefreshing,
    isDecrypting,
    taxDueHandle,
    clearTaxDue,
  ]);

  const decryptTaxDue = useCallback(() => {
    if (isRefreshingRef.current || isDecryptingRef.current) {
      return;
    }

    if (!taxEstimator.address || !instance || !ethersSigner) {
      return;
    }

    if (taxDueHandle === clearTaxDueRef.current?.handle) {
      return;
    }

    if (!taxDueHandle) {
      setClearTaxDue(undefined);
      clearTaxDueRef.current = undefined;
      return;
    }

    if (taxDueHandle === ethers.ZeroHash) {
      setClearTaxDue({ handle: taxDueHandle, clear: BigInt(0) });
      clearTaxDueRef.current = { handle: taxDueHandle, clear: BigInt(0) };
      return;
    }

    const thisChainId = chainId;
    const thisContractAddress = taxEstimator.address;
    const thisTaxDueHandle = taxDueHandle;
    const thisEthersSigner = ethersSigner;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("🔓 Initiating secure decryption process...");

    const run = async () => {
      const isStale = () =>
        thisContractAddress !== taxEstimatorRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisEthersSigner);

      try {
        const sig: FhevmDecryptionSignature | null =
          await FhevmDecryptionSignature.loadOrSign(
            instance,
            [taxEstimator.address as `0x${string}`],
            ethersSigner,
            fhevmDecryptionSignatureStorage
          );

        if (!sig) {
          setMessage("❌ Unable to create decryption signature. Please check your wallet connection.");
          return;
        }

        if (isStale()) {
          setMessage("⏸️ Decryption cancelled - network or account changed");
          return;
        }

        setMessage("🔐 Decrypting your encrypted tax calculation...");

        const res = await instance.userDecrypt(
          [{ handle: thisTaxDueHandle, contractAddress: thisContractAddress }],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        setMessage("✅ Decryption successful!");

        if (isStale()) {
          setMessage("⏸️ Decryption cancelled - network or account changed");
          return;
        }

        const resTyped = res as Record<string, string | bigint | boolean>;
        setClearTaxDue({ handle: thisTaxDueHandle, clear: resTyped[thisTaxDueHandle] });
        clearTaxDueRef.current = {
          handle: thisTaxDueHandle,
          clear: resTyped[thisTaxDueHandle],
        };

        setMessage(`🎉 Your calculated tax due is: ${clearTaxDueRef.current.clear} units`);
      } catch (error: any) {
        console.error('Decryption failed:', error);
        setMessage(`❌ Decryption failed: ${error.message || 'Please try again or check your connection'}`);
      } finally {
        isDecryptingRef.current = false;
        setIsDecrypting(false);
      }
    };

    run();
  }, [
    fhevmDecryptionSignatureStorage,
    ethersSigner,
    taxEstimator.address,
    instance,
    taxDueHandle,
    chainId,
    sameChain,
    sameSigner,
  ]);

  return {
    contractAddress: taxEstimator.address,
    canSubmit,
    canDecrypt,
    submitTaxData,
    decryptTaxDue,
    refreshDataHandles,
    isDecrypted,
    message,
    clearTaxDue: clearTaxDue?.clear,
    taxDueHandle,
    incomeHandle,
    expensesHandle,
    taxableIncomeHandle,
    isDecrypting,
    isRefreshing,
    isSubmitting,
    isDeployed,
  };
};
