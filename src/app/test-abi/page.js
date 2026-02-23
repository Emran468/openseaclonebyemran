// src/app/test-abi/page.js
'use client';

import { useEffect } from 'react';
import { nftABI, marketplaceABI, nftAddress, nftMarketAddress } from '../../constants';

export default function TestABI() {
  useEffect(() => {
    console.log("🔍 ABI TEST");
    console.log("============");
    console.log("NFT Address:", nftAddress);
    console.log("Market Address:", nftMarketAddress);
    console.log("NFT ABI exists:", !!nftABI);
    console.log("NFT ABI is array:", Array.isArray(nftABI));
    console.log("NFT ABI length:", nftABI?.length);
    console.log("Market ABI exists:", !!marketplaceABI);
    console.log("Market ABI is array:", Array.isArray(marketplaceABI));
    console.log("Market ABI length:", marketplaceABI?.length);
    
    if (Array.isArray(nftABI)) {
      console.log("NFT Methods:", nftABI.filter(item => item.type === 'function').map(f => f.name));
    }
  }, []);

  return (
    <div className="p-8 text-white">
      <h1 className="text-2xl mb-4">ABI Test Page</h1>
      <p>Check the console (F12) to verify ABIs are loading correctly</p>
      <div className="mt-4 p-4 bg-gray-900 rounded-lg">
        <p>NFT ABI: {Array.isArray(nftABI) ? `✅ Loaded (${nftABI.length} items)` : '❌ Not loaded'}</p>
        <p>Market ABI: {Array.isArray(marketplaceABI) ? `✅ Loaded (${marketplaceABI.length} items)` : '❌ Not loaded'}</p>
      </div>
    </div>
  );
}