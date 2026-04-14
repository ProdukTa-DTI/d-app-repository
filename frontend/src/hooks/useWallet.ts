import { useState, useEffect, useCallback } from "react";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const CHAIN_ID = parseInt(import.meta.env.VITE_CHAIN_ID || "11155111");

interface WalletState {
  address: string | null;
  isConnected: boolean;
  chainId: number | null;
  isCorrectNetwork: boolean;
}

export function useWallet() {
  const [walletState, setWalletState] = useState<WalletState>({
    address: null,
    isConnected: false,
    chainId: null,
    isCorrectNetwork: false,
  });
  const [isConnecting, setIsConnecting] = useState(false);

  const checkWallet = useCallback(async () => {
    if (typeof window.ethereum === "undefined") {
      return;
    }

    try {
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      const chainId = await window.ethereum.request({ method: "eth_chainId" });
      const parsedChainId = parseInt(chainId, 16);

      setWalletState({
        address: accounts[0] || null,
        isConnected: accounts.length > 0,
        chainId: parsedChainId,
        isCorrectNetwork: parsedChainId === CHAIN_ID,
      });
    } catch (error) {
      console.error("Error checking wallet:", error);
    }
  }, []);

  const connect = useCallback(async () => {
    if (typeof window.ethereum === "undefined") {
      alert("Please install MetaMask!");
      return;
    }

    setIsConnecting(true);
    try {
      await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      await checkWallet();
    } catch (error) {
      console.error("Error connecting wallet:", error);
    } finally {
      setIsConnecting(false);
    }
  }, [checkWallet]);

  const switchNetwork = useCallback(async () => {
    if (typeof window.ethereum === "undefined") {
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
      });
    } catch (error: any) {
      if (error.code === 4902) {
        alert("Please switch to Sepolia network in MetaMask");
      } else {
        console.error("Error switching network:", error);
      }
    }
  }, []);

  useEffect(() => {
    checkWallet();

    if (typeof window.ethereum !== "undefined") {
      window.ethereum.on("accountsChanged", checkWallet);
      window.ethereum.on("chainChanged", checkWallet);
    }

    return () => {
      if (typeof window.ethereum !== "undefined") {
        window.ethereum.removeListener("accountsChanged", checkWallet);
        window.ethereum.removeListener("chainChanged", checkWallet);
      }
    };
  }, [checkWallet]);

  return {
    ...walletState,
    isConnecting,
    connect,
    switchNetwork,
  };
}
