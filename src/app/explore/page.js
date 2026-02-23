// src/app/explore/page.js
'use client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { 
  MagnifyingGlassIcon,
  BellIcon,
  FunnelIcon,
  ArrowPathIcon,
  HeartIcon as HeartOutline,
  EyeIcon,
  CheckBadgeIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import { useWallet } from '../hooks/useWallet';
import { useMarketplace } from '../hooks/useMarketplace';
import { getNFTContract } from '../../utils/getNFTContracts';

export default function ExplorePage() {
  const [marketItems, setMarketItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nftMetadata, setNftMetadata] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('recent');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [likedItems, setLikedItems] = useState({});
  const [viewMode, setViewMode] = useState('grid');
  const [purchasingId, setPurchasingId] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [purchasedItem, setPurchasedItem] = useState(null);

  const { account, connectWallet } = useWallet();
  const { fetchMarketItems, purchaseItem } = useMarketplace();

  useEffect(() => {
    loadMarketItems();
  }, []);

  const loadMarketItems = async () => {
    try {
      setLoading(true);
      const items = await fetchMarketItems();
      
      // Fetch metadata for each item
      const metadataMap = {};
      for (const item of items) {
        try {
          const contract = await getNFTContract(false);
          const tokenURI = await contract.tokenURI(item.tokenId);
          
          let metadata = {
            name: `Item #${item.tokenId}`,
            description: '',
            image: null,
            attributes: []
          };
          
          if (tokenURI) {
            let url = tokenURI;
            if (tokenURI.startsWith('ipfs://')) {
              url = tokenURI.replace('ipfs://', 'https://ipfs.io/ipfs/');
            }
            
            const response = await fetch(url);
            if (response.ok) {
              const data = await response.json();
              metadata = {
                name: data.name || metadata.name,
                description: data.description || '',
                image: data.image ? (data.image.startsWith('ipfs://') ? data.image.replace('ipfs://', 'https://ipfs.io/ipfs/') : data.image) : null,
                attributes: data.attributes || []
              };
            }
          }
          metadataMap[item.tokenId] = metadata;
        } catch (error) {
          console.error(`Error fetching metadata for token ${item.tokenId}:`, error);
        }
      }
      
      setNftMetadata(metadataMap);
      setMarketItems(items);
    } catch (error) {
      console.error('Error loading market items:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (item) => {
    if (!account) {
      await connectWallet();
      return;
    }
    
    try {
      setPurchasingId(item.itemId);
      await purchaseItem(item.itemId, item.price);
      
      // Show success message
      setPurchasedItem(item);
      setShowSuccessModal(true);
      
      // Refresh items
      loadMarketItems();
    } catch (error) {
      console.error('Error purchasing item:', error);
      alert('Error purchasing item: ' + error.message);
    } finally {
      setPurchasingId(null);
    }
  };

  const categories = ['All', 'Art', 'Gaming', 'PFP', 'Photography', 'Music', 'Sports', 'Virtual Worlds'];

  // Filter and sort items
  const filteredItems = marketItems
    .filter(item => {
      const metadata = nftMetadata[item.tokenId] || {};
      
      // Category filter
      if (selectedCategory !== 'All') {
        // Simple category mapping based on name or attributes
        const name = metadata.name?.toLowerCase() || '';
        if (selectedCategory === 'Art' && !name.includes('art')) return false;
        if (selectedCategory === 'Gaming' && !name.includes('game')) return false;
        if (selectedCategory === 'PFP' && !name.includes('pfp') && !name.includes('avatar')) return false;
      }
      
      // Price range filter
      const price = parseFloat(item.price);
      if (priceRange.min && price < parseFloat(priceRange.min)) return false;
      if (priceRange.max && price > parseFloat(priceRange.max)) return false;
      
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price_low':
          return parseFloat(a.price) - parseFloat(b.price);
        case 'price_high':
          return parseFloat(b.price) - parseFloat(a.price);
        case 'recent':
        default:
          return b.itemId - a.itemId;
      }
    });

  const toggleLike = (itemId, e) => {
    e.stopPropagation();
    setLikedItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      {/* Header */}
      <div className="pt-20 pb-8 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Explore NFTs</h1>
              <p className="text-gray-400">Discover and collect unique digital assets</p>
            </div>
            
            {/* View Toggle and Filter Button */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white hover:border-blue-500 transition md:hidden"
              >
                <FunnelIcon className="h-5 w-5" />
                Filters
              </button>
              
              <div className="flex items-center gap-2 bg-gray-900 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
              
              <button
                onClick={loadMarketItems}
                className="p-2 bg-gray-900 border border-gray-800 rounded-lg text-gray-400 hover:text-white hover:border-blue-500 transition"
              >
                <ArrowPathIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            {/* Categories */}
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                    selectedCategory === category
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-900 text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="recent">Recently Listed</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
            </select>

            {/* Price Range (Desktop) */}
            <div className="hidden md:flex items-center gap-2">
              <input
                type="number"
                placeholder="Min ETH"
                value={priceRange.min}
                onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
                className="w-24 px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-500">-</span>
              <input
                type="number"
                placeholder="Max ETH"
                value={priceRange.max}
                onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
                className="w-24 px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Mobile Filters */}
          {showFilters && (
            <div className="md:hidden bg-gray-900 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white font-medium">Filters</h3>
                <button onClick={() => setShowFilters(false)}>
                  <XMarkIcon className="h-5 w-5 text-gray-400" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Price Range (ETH)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Min"
                      value={priceRange.min}
                      onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-gray-500">-</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={priceRange.max}
                      onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Results Count */}
          <p className="text-gray-400 mb-4">
            {filteredItems.length} items found
          </p>

          {/* Items Grid/List */}
          {loading ? (
            <div className={`grid ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'} gap-4`}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="bg-gray-900 rounded-xl p-4 animate-pulse">
                  <div className="w-full h-48 bg-gray-800 rounded-lg mb-3"></div>
                  <div className="h-4 bg-gray-800 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-800 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-12 bg-gray-900/50 rounded-xl">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-medium text-white mb-2">No items found</h3>
              <p className="text-gray-400">Try adjusting your filters</p>
            </div>
          ) : (
            <div className={`grid ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'} gap-4`}>
              {filteredItems.map((item) => {
                const metadata = nftMetadata[item.tokenId] || {};
                const isLiked = likedItems[item.itemId];
                const isPurchasing = purchasingId === item.itemId;
                
                return viewMode === 'grid' ? (
                  // Grid View Card
                  <div
                    key={item.itemId}
                    className="group bg-gray-900 rounded-xl overflow-hidden hover:bg-gray-800 transition-all hover:scale-105 hover:shadow-2xl border border-gray-800 hover:border-gray-700 cursor-pointer"
                  >
                    {/* Image Container */}
                    <div className="relative h-48 bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                      {metadata.image ? (
                        <Image
                          src={metadata.image}
                          alt={metadata.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-6xl">🖼️</span>
                        </div>
                      )}
                      
                      {/* Like Button */}
                      <button
                        onClick={(e) => toggleLike(item.itemId, e)}
                        className="absolute top-2 right-2 p-2 bg-black/50 rounded-full hover:bg-black/70 transition"
                      >
                        {isLiked ? (
                          <HeartSolid className="h-4 w-4 text-red-500" />
                        ) : (
                          <HeartOutline className="h-4 w-4 text-white" />
                        )}
                      </button>

                      {/* Collection Badge */}
                      {item.nftContract && (
                        <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/50 rounded-full px-2 py-1">
                          <CheckBadgeIcon className="h-3 w-3 text-blue-400" />
                          <span className="text-xs text-white">
                            {item.nftContract.substring(0, 6)}...
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-white font-medium text-sm mb-1 line-clamp-1">
                            {metadata.name || `Item #${item.tokenId}`}
                          </h3>
                          <p className="text-xs text-gray-400">
                            Token ID: #{item.tokenId}
                          </p>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <span className="text-gray-400 text-xs">Price</span>
                          <p className="text-white font-bold">{item.price} ETH</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <EyeIcon className="h-3 w-3" />
                            {Math.floor(Math.random() * 100) + 10}
                          </span>
                        </div>
                      </div>

                      {/* Buy Button */}
                      <button
                        onClick={() => handlePurchase(item)}
                        disabled={isPurchasing}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-2 rounded-lg text-sm font-medium transition-all"
                      >
                        {isPurchasing ? 'Processing...' : 'Buy Now'}
                      </button>
                    </div>
                  </div>
                ) : (
                  // List View Card
                  <div
                    key={item.itemId}
                    className="group bg-gray-900 rounded-xl overflow-hidden hover:bg-gray-800 transition-all border border-gray-800 hover:border-gray-700 cursor-pointer"
                  >
                    <div className="flex flex-col sm:flex-row">
                      {/* Image */}
                      <div className="sm:w-48 h-48 bg-gradient-to-br from-blue-500/20 to-purple-500/20 relative">
                        {metadata.image ? (
                          <Image
                            src={metadata.image}
                            alt={metadata.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-4xl">🖼️</span>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="text-white font-medium text-lg mb-1">
                              {metadata.name || `Item #${item.tokenId}`}
                            </h3>
                            <p className="text-sm text-gray-400 line-clamp-2">
                              {metadata.description || 'No description available'}
                            </p>
                          </div>
                          <button
                            onClick={(e) => toggleLike(item.itemId, e)}
                            className="p-2"
                          >
                            {isLiked ? (
                              <HeartSolid className="h-5 w-5 text-red-500" />
                            ) : (
                              <HeartOutline className="h-5 w-5 text-gray-400" />
                            )}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 mt-4">
                          <div>
                            <p className="text-xs text-gray-400 mb-1">Price</p>
                            <p className="text-white font-bold">{item.price} ETH</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-1">Token ID</p>
                            <p className="text-white">#{item.tokenId}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-1">Seller</p>
                            <p className="text-white text-sm">
                              {item.seller.substring(0, 6)}...{item.seller.substring(38)}
                            </p>
                          </div>
                          <button
                            onClick={() => handlePurchase(item)}
                            disabled={isPurchasing}
                            className="ml-auto bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg text-sm font-medium transition-all"
                          >
                            {isPurchasing ? 'Processing...' : 'Buy Now'}
                          </button>
                        </div>

                        {/* Attributes */}
                        {metadata.attributes && metadata.attributes.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {metadata.attributes.slice(0, 3).map((attr, i) => (
                              <div key={i} className="bg-gray-800 rounded px-2 py-1">
                                <p className="text-xs text-gray-400">{attr.trait_type}</p>
                                <p className="text-xs text-white">{attr.value}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && purchasedItem && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl max-w-md w-full p-6 border border-gray-700">
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Purchase Successful!</h3>
              <p className="text-gray-400">
                You successfully purchased {nftMetadata[purchasedItem.tokenId]?.name || `Item #${purchasedItem.tokenId}`}
              </p>
            </div>
            
            <div className="bg-gray-800 rounded-lg p-4 mb-4">
              <div className="flex justify-between mb-2">
                <span className="text-gray-400">Item ID</span>
                <span className="text-white">#{purchasedItem.itemId}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-gray-400">Price</span>
                <span className="text-white">{purchasedItem.price} ETH</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Token ID</span>
                <span className="text-white">#{purchasedItem.tokenId}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  setPurchasedItem(null);
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition"
              >
                Continue Shopping
              </button>
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  setPurchasedItem(null);
                  window.location.href = '/profile';
                }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition"
              >
                View in Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}