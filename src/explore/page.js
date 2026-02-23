'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FunnelIcon } from '@heroicons/react/24/outline';

export default function ExplorePage() {
  const [nfts, setNfts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mock data for now
    setTimeout(() => {
      setNfts([
        { id: 1, name: 'NFT #1', price: '0.1', image: '/placeholder.jpg' },
        { id: 2, name: 'NFT #2', price: '0.2', image: '/placeholder.jpg' },
        { id: 3, name: 'NFT #3', price: '0.3', image: '/placeholder.jpg' },
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Explore NFTs</h1>
        <button className="flex items-center space-x-2 px-4 py-2 border rounded-lg">
          <FunnelIcon className="h-5 w-5" />
          <span>Filter</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 aspect-square rounded-lg mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {nfts.map(nft => (
            <Link href={`/nft/${nft.id}`} key={nft.id}>
              <div className="bg-white rounded-lg shadow-sm p-3">
                <div className="aspect-square bg-gray-100 rounded-lg mb-2"></div>
                <h3 className="font-semibold">{nft.name}</h3>
                <p className="text-blue-600">{nft.price} ETH</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}