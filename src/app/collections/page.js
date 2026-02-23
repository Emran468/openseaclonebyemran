// src/app/collections/page.js
'use client';

import { useState, useEffect } from 'react';
import { useMarketplace } from '../hooks/useMarketplace';
import { getNFTContract } from '../../utils/getNFTContracts';

export default function CollectionsPage() {
  const { fetchMarketItems } = useMarketplace();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      const items = await fetchMarketItems();
      
      // Group items by collection (nftContract address)
      const collectionMap = new Map();
      
      for (const item of items) {
        if (!collectionMap.has(item.nftContract)) {
          // Fetch collection info from contract
          const nftContract = await getNFTContract(false);
          let collectionName = 'Unknown Collection';
          
          try {
            collectionName = await nftContract.name();
          } catch (error) {
            console.error('Error fetching collection name:', error);
          }
          
          collectionMap.set(item.nftContract, {
            address: item.nftContract,
            name: collectionName,
            items: [],
            totalVolume: 0,
            floorPrice: Infinity
          });
        }
        
        const collection = collectionMap.get(item.nftContract);
        collection.items.push(item);
        collection.totalVolume += parseFloat(item.price);
        collection.floorPrice = Math.min(collection.floorPrice, parseFloat(item.price));
      }
      
      // Convert map to array and format
      const formattedCollections = Array.from(collectionMap.values()).map(col => ({
        ...col,
        itemCount: col.items.length,
        floorPrice: col.floorPrice === Infinity ? 0 : col.floorPrice.toFixed(2) + ' ETH',
        totalVolume: col.totalVolume.toFixed(2) + ' ETH'
      }));
      
      setCollections(formattedCollections);
    } catch (error) {
      console.error('Error loading collections:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] text-white p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Collections</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-gray-900 rounded-xl p-6 animate-pulse">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-gray-800 rounded-xl"></div>
                  <div className="flex-1">
                    <div className="h-6 bg-gray-800 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-gray-800 rounded w-1/2"></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-4 bg-gray-800 rounded"></div>
                  <div className="h-4 bg-gray-800 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Collections</h1>
        
        {collections.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400">No collections found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {collections.map((collection, index) => (
              <div key={index} className="bg-gray-900 rounded-xl p-6 hover:bg-gray-800 transition cursor-pointer">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center text-2xl">
                    {collection.name.substring(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{collection.name}</h3>
                    <p className="text-sm text-gray-400">{collection.itemCount} items</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400">Floor Price</p>
                    <p className="font-medium">{collection.floorPrice}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Volume</p>
                    <p className="font-medium">{collection.totalVolume}</p>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-4 truncate">
                  {collection.address}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}