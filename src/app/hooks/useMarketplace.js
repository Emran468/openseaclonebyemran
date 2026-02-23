// src/app/hooks/useMarketplace.js
'use client';

import { useState } from 'react';
import { formatEther, parseEther } from 'ethers';
import { getMarketContract } from '../../utils/getNFTContracts';
import { nftAddress } from '../../constants';
import { useWallet } from './useWallet';

export function useMarketplace() {
  const { account, signer } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMarketItems = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const contract = await getMarketContract(false);
      const items = await contract.fetchMarketItems();
      
      const formattedItems = items.map(item => ({
        itemId: item.itemId.toString(),
        nftContract: item.nftContract,
        tokenId: item.tokenId.toString(),
        seller: item.seller,
        owner: item.owner,
        price: formatEther(item.price),
        sold: item.sold
      }));
      
      return formattedItems;
    } catch (err) {
      console.error('Error fetching market items:', err);
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchMyNFTs = async () => {
    if (!account) return [];
    
    try {
      setLoading(true);
      const contract = await getMarketContract(false);
      const items = await contract.fetchMyNFTs();
      
      const formattedItems = items.map(item => ({
        itemId: item.itemId.toString(),
        nftContract: item.nftContract,
        tokenId: item.tokenId.toString(),
        seller: item.seller,
        owner: item.owner,
        price: formatEther(item.price),
        sold: item.sold
      }));
      
      console.log("📦 fetchMyNFTs returning:", formattedItems.length, "items");
      return formattedItems;
    } catch (err) {
      console.error('Error fetching my NFTs:', err);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchItemsCreated = async () => {
    if (!account) return [];
    
    try {
      setLoading(true);
      const contract = await getMarketContract(false);
      const items = await contract.fetchItemsCreated();
      
      const formattedItems = items.map(item => ({
        itemId: item.itemId.toString(),
        nftContract: item.nftContract,
        tokenId: item.tokenId.toString(),
        seller: item.seller,
        owner: item.owner,
        price: formatEther(item.price),
        sold: item.sold
      }));
      
      console.log("📦 fetchItemsCreated returning:", formattedItems.length, "items");
      return formattedItems;
    } catch (err) {
      console.error('Error fetching items created:', err);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const purchaseItem = async (itemId, price) => {
    if (!signer) {
      throw new Error('Please connect your wallet');
    }

    try {
      setLoading(true);
      const contract = await getMarketContract(true);
      
      const priceInWei = parseEther(price.toString());
      
      const transaction = await contract.createMarketSale(
        nftAddress,
        itemId,
        { value: priceInWei }
      );
      
      const receipt = await transaction.wait();
      return receipt;
    } catch (err) {
      console.error('Error purchasing item:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createMarketItem = async (tokenId, price) => {
    if (!signer) {
      throw new Error('Please connect your wallet');
    }

    try {
      setLoading(true);
      const contract = await getMarketContract(true);
      
      const priceInWei = parseEther(price.toString());
      const listingPrice = await contract.getListingPrice();
      
      const transaction = await contract.createMarketItem(
        nftAddress,
        tokenId,
        priceInWei,
        { value: listingPrice }
      );
      
      const receipt = await transaction.wait();
      return receipt;
    } catch (err) {
      console.error('Error creating market item:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getListingPrice = async () => {
    try {
      const contract = await getMarketContract(false);
      const price = await contract.getListingPrice();
      return formatEther(price);
    } catch (err) {
      console.error('Error getting listing price:', err);
      return '0';
    }
  };

  return {
    loading,
    error,
    fetchMarketItems,
    fetchMyNFTs,
    fetchItemsCreated,
    purchaseItem,
    createMarketItem,
    getListingPrice
  };
}