// src/app/top/page.js
'use client';

import { useState, useEffect } from 'react';
import { useMarketplace } from '../hooks/useMarketplace';
import { getNFTContract } from '../../utils/getNFTContracts';

export default function TopPage() {
  const [timeframe, setTimeframe] = useState('24h');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nftMetadata, setNftMetadata] = useState({});
  
  const { fetchMarketItems } = useMarketplace();

  useEffect(() => {
    loadTopItems();
  }, [timeframe]);

  const loadTopItems = async () => {
    try {
      setLoading(true);
      const marketItems = await fetchMarketItems();
      
      // Sort by price (highest first) and take top 10
      const sortedItems = marketItems
        .filter(item => !item.sold)
        .sort((a, b) => parseFloat(b.price) - parseFloat(a.price))
        .slice(0, 10);
      
      setItems(sortedItems);
      
      // Fetch metadata for each item
      sortedItems.forEach(fetchNFTMetadata);
      
    } catch (error) {
      console.error('Error loading top items:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNFTMetadata = async (item) => {
    try {
      const nftContract = await getNFTContract(false);
      const tokenURI = await nftContract.tokenURI(item.tokenId);
      
      const response = await fetch(tokenURI);
      const metadata = await response.json();
      
      setNftMetadata(prev => ({
        ...prev,
        [`${item.tokenId}`]: metadata
      }));
    } catch (error) {
      console.error('Error fetching NFT metadata:', error);
    }
  };

  // Calculate random change for demo (in real app, this would come from historical data)
  const getRandomChange = () => {
    const changes = ['+12.5%', '+8.3%', '+5.2%', '+3.1%', '+2.4%', '-1.2%', '-2.5%'];
    return changes[Math.floor(Math.random() * changes.length)];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] text-white p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Top NFTs</h1>
          <div className="bg-gray-900 rounded-xl overflow-hidden animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-4 border-b border-gray-800">
                <div className="h-12 bg-gray-800 rounded"></div>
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
        <h1 className="text-3xl font-bold mb-8">Top NFTs</h1>
        
        {/* Timeframe Filter */}
        <div className="flex space-x-2 mb-6">
          {['1h', '6h', '24h', '7d', '30d'].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                timeframe === tf 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Rankings Table */}
        <div className="bg-gray-900 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-800">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Rank</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">NFT</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Collection</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Price</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Change</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const metadata = nftMetadata[item.tokenId];
                const change = getRandomChange();
                const isPositive = change.startsWith('+');
                
                return (
                  <tr key={item.itemId} className="border-t border-gray-800 hover:bg-gray-800/50">
                    <td className="px-6 py-4 font-medium">#{index + 1}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg overflow-hidden">
                          {metadata?.image && (
                            <img 
                              src={metadata.image} 
                              alt={metadata.name}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span>{metadata?.name || `Item #${item.tokenId}`}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-400">{item.nftContract.substring(0, 10)}...</td>
                    <td className="px-6 py-4 font-medium">{item.price} ETH</td>
                    <td className={`px-6 py-4 ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                      {change}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {items.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              No items found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}