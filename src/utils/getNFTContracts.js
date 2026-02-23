// src/utils/getNFTContracts.js
import { BrowserProvider, Contract } from "ethers";
import { nftAddress, nftMarketAddress, nftABI, marketplaceABI } from "../constants";

export async function getNFTContract(withSigner = false) {
  try {
    if (typeof window === "undefined") throw new Error("Window not available");
    if (!window.ethereum) throw new Error("Please install MetaMask");
    if (!nftAddress) throw new Error("NFT address not configured");
    if (!nftABI) throw new Error("NFT ABI not loaded");
    
    // Verify ABI is array
    if (!Array.isArray(nftABI)) {
      console.error("NFT ABI is not an array:", typeof nftABI);
      throw new Error("NFT ABI is invalid");
    }

    const provider = new BrowserProvider(window.ethereum);
    
    if (withSigner) {
      const signer = await provider.getSigner();
      return new Contract(nftAddress, nftABI, signer);
    }
    
    return new Contract(nftAddress, nftABI, provider);
  } catch (error) {
    console.error("❌ NFT Contract Error:", error);
    throw error;
  }
}

export async function getMarketContract(withSigner = false) {
  try {
    if (typeof window === "undefined") throw new Error("Window not available");
    if (!window.ethereum) throw new Error("Please install MetaMask");
    if (!nftMarketAddress) throw new Error("Market address not configured");
    if (!marketplaceABI) throw new Error("Market ABI not loaded");
    
    // Verify ABI is array
    if (!Array.isArray(marketplaceABI)) {
      console.error("Market ABI is not an array:", typeof marketplaceABI);
      throw new Error("Market ABI is invalid");
    }

    const provider = new BrowserProvider(window.ethereum);
    
    if (withSigner) {
      const signer = await provider.getSigner();
      return new Contract(nftMarketAddress, marketplaceABI, signer);
    }
    
    return new Contract(nftMarketAddress, marketplaceABI, provider);
  } catch (error) {
    console.error("❌ Market Contract Error:", error);
    throw error;
  }
}