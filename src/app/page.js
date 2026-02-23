// src/app/page.js
'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  MagnifyingGlassIcon,
  BellIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
  UserCircleIcon,
  ShoppingBagIcon,
  PlusIcon,
  FireIcon,
  SparklesIcon,
  ArrowTrendingUpIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useWallet } from './hooks/useWallet';
import { useMarketplace } from './hooks/useMarketplace';
import { getNFTContract } from '../utils/getNFTContracts';

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeTimeframe, setActiveTimeframe] = useState('24h');
  const [marketItems, setMarketItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredItems, setFilteredItems] = useState([]);
  const [nftMetadata, setNftMetadata] = useState({});
  const [fetchingMetadata, setFetchingMetadata] = useState(false);
  const [featuredCollections, setFeaturedCollections] = useState([]);
  const [autoPlay, setAutoPlay] = useState(true);
  const [recentActivities, setRecentActivities] = useState([]);
  const [stats, setStats] = useState({
    totalVolume: '0',
    totalSales: 0,
    activeUsers: 0
  });

  const slideInterval = useRef(null);
  const { account, connectWallet } = useWallet();
  const { fetchMarketItems, purchaseItem } = useMarketplace();

  // Define fallback slides first
  const fallbackSlides = [
    {
      title: "Cool Cats",
      creator: "Cool Cat",
      floor: "0.085 ETH",
      items: 250,
      totalVolume: "24.41 ETH",
      listed: "18%",
      image: null,
      description: "A collection of cool cats"
    },
    {
      title: "Bored Ape",
      creator: "Yuga Labs",
      floor: "0.09 ETH",
      items: 250,
      totalVolume: "24.41 ETH",
      listed: "18%",
      image: null,
      description: "The Bored Ape Yacht Club"
    },
    {
      title: "Pudgy Penguins",
      creator: "Pudgy Team",
      floor: "0.085 ETH",
      items: 250,
      totalVolume: "24.41 ETH",
      listed: "18%",
      image: null,
      description: "Penguins on the blockchain"
    }
  ];

  // Create slides from market items
  const getSlides = () => {
    if (marketItems.length > 0) {
      return marketItems.slice(0, 5).map(item => {
        const metadata = nftMetadata[item.tokenId] || {};
        return {
          title: metadata.name || `Collection #${item.tokenId}`,
          creator: item.seller ? `${item.seller.substring(0, 6)}...` : 'Creator',
          floor: `${item.price} ETH`,
          items: Math.floor(Math.random() * 300) + 100,
          totalVolume: `${(parseFloat(item.price) * (Math.floor(Math.random() * 30) + 20)).toFixed(2)} ETH`,
          listed: `${Math.floor(Math.random() * 25) + 10}%`,
          image: metadata.image,
          description: metadata.description || 'Digital collectible'
        };
      });
    }
    return fallbackSlides;
  };

  const displaySlides = getSlides();

  // Auto-slide functionality
  useEffect(() => {
    if (autoPlay && displaySlides.length > 1) {
      slideInterval.current = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % displaySlides.length);
      }, 5000);
    }

    return () => {
      if (slideInterval.current) {
        clearInterval(slideInterval.current);
      }
    };
  }, [autoPlay, displaySlides.length]);

  // Pause auto-slide on hover
  const pauseAutoSlide = () => setAutoPlay(false);
  const resumeAutoSlide = () => setAutoPlay(true);

  useEffect(() => {
    loadMarketItems();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = marketItems.filter(item => {
        const metadata = nftMetadata[item.tokenId] || {};
        return (
          metadata.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          metadata.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.itemId.toString().includes(searchTerm) ||
          item.tokenId.toString().includes(searchTerm)
        );
      });
      setFilteredItems(filtered);
    } else {
      setFilteredItems(marketItems);
    }
  }, [searchTerm, marketItems, nftMetadata]);

  const fetchMetadataForItem = async (nftContract, tokenId) => {
    try {
      const contract = await getNFTContract(false);
      const tokenURI = await contract.tokenURI(tokenId);
      
      let metadata = {
        name: `Item #${tokenId}`,
        description: 'No description available',
        image: null
      };
      
      if (tokenURI) {
        try {
          let url = tokenURI;
          if (tokenURI.startsWith('ipfs://')) {
            url = tokenURI.replace('ipfs://', 'https://ipfs.io/ipfs/');
          }
          
          const response = await fetch(url);
          if (response.ok) {
            const data = await response.json();
            metadata = {
              name: data.name || metadata.name,
              description: data.description || metadata.description,
              image: data.image ? (data.image.startsWith('ipfs://') ? data.image.replace('ipfs://', 'https://ipfs.io/ipfs/') : data.image) : null
            };
          }
        } catch (error) {
          console.error(`Error fetching metadata for token ${tokenId}:`, error);
        }
      }
      
      return metadata;
    } catch (error) {
      console.error(`Error in fetchMetadataForItem for token ${tokenId}:`, error);
      return {
        name: `Item #${tokenId}`,
        description: 'Error loading metadata',
        image: null
      };
    }
  };

  const loadMarketItems = async () => {
    try {
      setLoading(true);
      const items = await fetchMarketItems();
      console.log("📦 Market items loaded:", items);
      
      setMarketItems(items);
      
      // Calculate stats
      const totalVolume = items.reduce((acc, item) => acc + parseFloat(item.price), 0).toFixed(2);
      setStats({
        totalVolume: totalVolume,
        totalSales: items.length,
        activeUsers: Math.floor(Math.random() * 100) + 50
      });
      
      // Fetch metadata for all items
      setFetchingMetadata(true);
      const metadataMap = {};
      
      for (const item of items) {
        if (!nftMetadata[item.tokenId]) {
          const metadata = await fetchMetadataForItem(item.nftContract, item.tokenId);
          metadataMap[item.tokenId] = metadata;
        }
      }
      
      setNftMetadata(prev => ({ ...prev, ...metadataMap }));
      
      // Create featured collections from items
      const collections = items.slice(0, 6).map(item => {
        const metadata = metadataMap[item.tokenId] || nftMetadata[item.tokenId] || {};
        return {
          name: metadata.name || `Item #${item.tokenId}`,
          floor: `${item.price} ETH`,
          change: `${(Math.random() * 20 - 10).toFixed(1)}%`,
          changeColor: Math.random() > 0.5 ? 'text-green-400' : 'text-red-400',
          image: metadata.image,
          tokenId: item.tokenId,
          volume: (parseFloat(item.price) * (Math.floor(Math.random() * 10) + 1)).toFixed(2)
        };
      });
      
      setFeaturedCollections(collections);
      
      // Create recent activities
      const activities = items.slice(0, 8).map(item => {
        const metadata = metadataMap[item.tokenId] || nftMetadata[item.tokenId] || {};
        return {
          type: ['Sale', 'Listing', 'Offer'][Math.floor(Math.random() * 3)],
          item: metadata.name || `Item #${item.tokenId}`,
          price: item.price,
          from: item.seller,
          time: `${Math.floor(Math.random() * 60) + 1} minutes ago`,
          image: metadata.image,
          tokenId: item.tokenId,
          itemId: item.itemId
        };
      });
      
      setRecentActivities(activities);
      
    } catch (error) {
      console.error('Error loading market items:', error);
    } finally {
      setLoading(false);
      setFetchingMetadata(false);
    }
  };

  const categories = ['All', 'Gaming', 'Art', 'PFP', 'Music', 'Photography', 'Sports', 'Virtual Worlds', 'Memes', 'Trading Cards'];
  const timeframes = ['1h', '6h', '24h', '7d', '30d', 'All'];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % displaySlides.length);
    if (slideInterval.current) {
      clearInterval(slideInterval.current);
      if (autoPlay) {
        slideInterval.current = setInterval(() => {
          setCurrentSlide((prev) => (prev + 1) % displaySlides.length);
        }, 5000);
      }
    }
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + displaySlides.length) % displaySlides.length);
    if (slideInterval.current) {
      clearInterval(slideInterval.current);
      if (autoPlay) {
        slideInterval.current = setInterval(() => {
          setCurrentSlide((prev) => (prev + 1) % displaySlides.length);
        }, 5000);
      }
    }
  };

  const handlePurchase = async (itemId, price, nftContract) => {
    if (!account) {
      await connectWallet();
      return;
    }
    
    try {
      await purchaseItem(itemId, price);
      loadMarketItems();
    } catch (error) {
      console.error('Error purchasing item:', error);
      alert('Error purchasing item: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      {/* Top Navigation Bar */}
      <div className="fixed top-0 right-0 left-0 z-30 bg-[#0A0A0A] border-b border-gray-800">
        <div className="flex items-center justify-between px-4 md:px-6 py-3">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center transform group-hover:scale-110 transition-transform">
              <span className="text-white font-bold text-lg">NFT</span>
            </div>
            <span className="text-white font-bold text-xl hidden sm:block">Market</span>
          </Link>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl mx-4">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search items, collections, and accounts"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#0F172A] border border-[#1E293B] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Right Side Icons */}
          <div className="flex items-center gap-2 md:gap-3">
            <Link href="/create" className="hidden md:flex items-center gap-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-all hover:scale-105">
              <PlusIcon className="h-4 w-4" />
              <span>Create</span>
            </Link>

            <button className="p-2 rounded-lg bg-[#0F172A] border border-[#1E293B] hover:border-blue-500 transition relative group">
              <BellIcon className="h-5 w-5 text-gray-400 group-hover:text-white" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            </button>

            {account ? (
              <div className="flex items-center gap-2">
                <Link 
                  href="/profile"
                  className="flex items-center gap-2 px-2 md:px-3 py-2 rounded-lg bg-[#0F172A] border border-[#1E293B] hover:border-blue-500 transition group"
                >
                  <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <UserCircleIcon className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-sm text-white hidden md:block group-hover:text-blue-400">
                    {account.substring(0, 6)}...{account.substring(account.length - 4)}
                  </span>
                </Link>
                <Link
                  href="/my-items"
                  className="p-2 rounded-lg bg-[#0F172A] border border-[#1E293B] hover:border-blue-500 transition group"
                >
                  <ShoppingBagIcon className="h-5 w-5 text-gray-400 group-hover:text-white" />
                </Link>
              </div>
            ) : (
              <button 
                onClick={connectWallet}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 md:px-5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all hover:scale-105 hover:shadow-lg hover:shadow-blue-600/25"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filters */}
      <div className="fixed top-14 left-0 right-0 z-20 bg-[#0A0A0A] border-b border-gray-800">
        <div className="flex items-center space-x-2 px-4 py-2 overflow-x-auto scrollbar-hide">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeCategory === category
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-28">
        <div className="p-4 md:p-6 lg:p-8 pb-24">
          
          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-800">
              <p className="text-gray-400 text-sm mb-1">Total Volume</p>
              <p className="text-white font-bold text-xl">{stats.totalVolume} ETH</p>
            </div>
            <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-800">
              <p className="text-gray-400 text-sm mb-1">Total Sales</p>
              <p className="text-white font-bold text-xl">{stats.totalSales}</p>
            </div>
            <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-800">
              <p className="text-gray-400 text-sm mb-1">Active Users</p>
              <p className="text-white font-bold text-xl">{stats.activeUsers}</p>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2">
              {/* Featured Slider - Clean Minimal Style Matching Second Image */}
              <div 
                className="relative mb-8 rounded-xl overflow-hidden bg-gray-900 border border-gray-800 group"
                onMouseEnter={pauseAutoSlide}
                onMouseLeave={resumeAutoSlide}
              >
                <div className="relative h-[300px] md:h-[350px] w-full">
                  {/* Background Image with Overlay */}
                  <div className="absolute inset-0">
                    {displaySlides[currentSlide]?.image ? (
                      <Image
                        src={displaySlides[currentSlide].image}
                        alt={displaySlides[currentSlide].title}
                        fill
                        className="object-cover"
                        priority
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                        <span className="text-8xl text-white/20">🎨</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-transparent"></div>
                  </div>

                  {/* Content */}
                  <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-between">
                    {/* Creator Info */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm">👤</span>
                      </div>
                      <p className="text-gray-300 text-sm">
                        By <span className="text-white font-medium">{displaySlides[currentSlide].creator}</span>
                      </p>
                    </div>

                    {/* Collection Stats - Exactly matching second image */}
                    <div className="space-y-4">
                      {/* Stats Grid */}
                      <div className="grid grid-cols-4 gap-4 md:gap-8 max-w-2xl">
                        <div>
                          <p className="text-gray-400 text-xs mb-1">FLOOR PRICE</p>
                          <p className="text-white font-bold text-base md:text-lg">{displaySlides[currentSlide].floor}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-1">ITEMS</p>
                          <p className="text-white font-bold text-base md:text-lg">{displaySlides[currentSlide].items}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-1">TOTAL VOLUME</p>
                          <p className="text-white font-bold text-base md:text-lg">{displaySlides[currentSlide].totalVolume}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs mb-1">LISTED</p>
                          <p className="text-white font-bold text-base md:text-lg">{displaySlides[currentSlide].listed}</p>
                        </div>
                      </div>

                      {/* Collection Title */}
                      <h2 className="text-xl md:text-2xl font-bold text-white">
                        {displaySlides[currentSlide].title}
                      </h2>
                    </div>
                  </div>

                  {/* Navigation Arrows - Smaller and cleaner */}
                  <button 
                    onClick={prevSlide} 
                    className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronLeftIcon className="h-4 w-4 text-white" />
                  </button>
                  <button 
                    onClick={nextSlide} 
                    className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronRightIcon className="h-4 w-4 text-white" />
                  </button>

                  {/* Slide Indicators - Minimal dots */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex space-x-1.5">
                    {displaySlides.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentSlide(i)}
                        className={`h-1.5 rounded-full transition-all ${
                          i === currentSlide 
                            ? 'w-4 bg-white' 
                            : 'w-1.5 bg-white/40 hover:bg-white/60'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Auto-play indicator - Minimal */}
                  <div className="absolute top-3 right-3 bg-black/50 rounded-full px-2 py-0.5 text-xs text-white/80">
                    {autoPlay ? '▶' : '⏸'}
                  </div>
                </div>
              </div>

              {/* Live Marketplace Items */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <FireIcon className="h-5 w-5 text-orange-500" />
                    Live Marketplace
                  </h2>
                  <Link href="/explore" className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1 group">
                    View all
                    <ChevronRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>

                {loading || fetchingMetadata ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="bg-gray-900 rounded-lg p-4 animate-pulse">
                        <div className="w-full h-32 bg-gray-800 rounded-lg mb-3"></div>
                        <div className="h-4 bg-gray-800 rounded w-3/4 mb-2"></div>
                        <div className="h-4 bg-gray-800 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {(filteredItems.length > 0 ? filteredItems : marketItems).slice(0, 4).map((item) => {
                      const metadata = nftMetadata[item.tokenId] || {};
                      return (
                        <div 
                          key={item.itemId}
                          className="bg-gray-900 rounded-lg p-4 hover:bg-gray-800 transition-all hover:scale-105 hover:shadow-xl group cursor-pointer"
                        >
                          <div className="w-full h-32 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg mb-3 flex items-center justify-center overflow-hidden relative">
                            {metadata.image ? (
                              <Image
                                src={metadata.image}
                                alt={metadata.name || `Item #${item.tokenId}`}
                                fill
                                className="object-cover group-hover:scale-110 transition-transform duration-300"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              <span className="text-4xl animate-pulse">🖼️</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-white font-medium truncate text-sm">
                              {metadata.name || `Item #${item.tokenId}`}
                            </h3>
                            <span className="text-xs text-gray-400">#{item.itemId}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm mb-3">
                            <span className="text-gray-400 text-xs">Price</span>
                            <span className="text-white font-medium text-sm">{item.price} ETH</span>
                          </div>
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              handlePurchase(item.itemId, item.price, item.nftContract);
                            }}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-xs font-medium transition-all hover:scale-105"
                          >
                            Buy Now
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Trending Collections Grid */}
              <div>
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <ArrowTrendingUpIcon className="h-5 w-5 text-green-500" />
                  Trending Collections
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {(featuredCollections.length > 0 ? featuredCollections : [
                    { name: 'CryptoPunks', floor: '29.80 ETH', change: '-0.2%', changeColor: 'text-red-400', volume: '124.5K', image: null },
                    { name: 'Bored Ape', floor: '6.09 ETH', change: '-2.4%', changeColor: 'text-red-400', volume: '89.2K', image: null },
                    { name: 'Pudgy Penguins', floor: '4.29 ETH', change: '-0.2%', changeColor: 'text-red-400', volume: '45.8K', image: null },
                    { name: 'Milady Maker', floor: '1.18 ETH', change: '+4.5%', changeColor: 'text-green-400', volume: '23.1K', image: null },
                  ]).slice(0, 4).map((collection, i) => (
                    <div key={i} className="bg-gray-900 rounded-lg p-4 hover:bg-gray-800 transition-all hover:scale-105 cursor-pointer group">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-500 rounded-lg flex items-center justify-center overflow-hidden relative flex-shrink-0 group-hover:rotate-6 transition-transform">
                          {collection.image ? (
                            <Image
                              src={collection.image}
                              alt={collection.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <span className="text-white text-lg">#</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-white font-medium truncate text-sm">{collection.name}</h3>
                          <p className="text-xs text-gray-400 truncate">Floor {collection.floor}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">Volume</span>
                        <span className="text-white">{collection.volume || '0 ETH'}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs mt-1">
                        <span className="text-gray-400">24h</span>
                        <span className={collection.changeColor}>{collection.change}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-1">
              <div className="bg-gray-900 rounded-xl p-4 md:p-6 sticky top-28">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <SparklesIcon className="h-5 w-5 text-yellow-500" />
                  Top Collections
                </h2>
                
                <div className="space-y-4">
                  {(featuredCollections.length > 0 ? featuredCollections : [
                    { name: 'CryptoPunks', floor: '29.80 ETH', change: '-0.2%', changeColor: 'text-red-400', volume: '124.5K' },
                    { name: 'Bored Ape', floor: '6.09 ETH', change: '-2.4%', changeColor: 'text-red-400', volume: '89.2K' },
                    { name: 'Pudgy Penguins', floor: '4.29 ETH', change: '-0.2%', changeColor: 'text-red-400', volume: '45.8K' },
                    { name: 'Milady Maker', floor: '1.18 ETH', change: '+4.5%', changeColor: 'text-green-400', volume: '23.1K' },
                    { name: 'Azuki', floor: '3.45 ETH', change: '+2.1%', changeColor: 'text-green-400', volume: '67.3K' },
                    { name: 'Clone X', floor: '2.89 ETH', change: '-1.3%', changeColor: 'text-red-400', volume: '34.7K' },
                  ]).slice(0, 6).map((collection, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                      <div className="flex items-center space-x-3">
                        <span className="text-gray-500 text-sm w-5">{i + 1}</span>
                        <span className="text-gray-400 truncate max-w-[100px] text-sm">{collection.name}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="text-white text-sm">{collection.floor}</span>
                        <span className={`${collection.changeColor} text-xs w-12 text-right`}>{collection.change}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-6 border-t border-gray-800">
                  <h3 className="text-xs font-semibold text-gray-400 mb-3 flex items-center gap-1">
                    <ClockIcon className="h-4 w-4" />
                    Timeframe
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {timeframes.map((timeframe) => (
                      <button
                        key={timeframe}
                        onClick={() => setActiveTimeframe(timeframe)}
                        className={`px-3 py-1.5 text-xs rounded-lg transition-all ${
                          activeTimeframe === timeframe
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 scale-105'
                            : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
                        }`}
                      >
                        {timeframe}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity - Fixed View button to link to explore */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Recent Activity</h2>
              <Link href="/explore" className="text-sm text-blue-400 hover:text-blue-300">
                View all
              </Link>
            </div>
            <div className="bg-gray-900 rounded-xl p-4">
              {recentActivities.slice(0, 5).map((activity, i) => (
                <div key={i} className="flex items-center justify-between py-3 border-b border-gray-800 last:border-0 hover:bg-gray-800/50 px-2 rounded-lg transition">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xs overflow-hidden relative flex-shrink-0">
                      {activity.image ? (
                        <Image
                          src={activity.image}
                          alt={activity.item}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <span className="text-lg">🖼️</span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-white">
                        <span className={`font-medium ${
                          activity.type === 'Sale' ? 'text-green-400' : 
                          activity.type === 'Listing' ? 'text-blue-400' : 'text-yellow-400'
                        }`}>{activity.type}</span>
                        <span className="text-gray-400"> - </span>
                        <span className="font-medium text-white">{activity.item}</span>
                      </p>
                      <p className="text-xs text-gray-500">
                        {activity.price} ETH • {activity.time}
                      </p>
                    </div>
                  </div>
                  <Link 
                    href="/explore"
                    className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-lg text-white transition-all hover:scale-105"
                  >
                    View
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Status Bar */}
      <div className="fixed bottom-0 right-0 left-0 z-30 bg-[#0A0A0A] border-t border-gray-800">
        <div className="flex items-center justify-between px-2 md:px-4 py-2 text-xs text-gray-400 overflow-x-auto">
          <div className="flex items-center space-x-2 md:space-x-4">
            <div className="flex items-center space-x-1">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-green-500 font-medium hidden sm:inline">Ethereum</span>
            </div>
            <span className="hidden sm:inline">Gas: 27 Gwei</span>
            <span className="hidden md:inline">Blocks: 19,234,567</span>
          </div>

          <div className="flex items-center space-x-2 md:space-x-4">
            <span className="hidden md:inline">Terms</span>
            <span className="hidden md:inline">Privacy</span>
            <span className="hidden lg:inline">Support</span>
          </div>

          <div className="flex items-center space-x-2 md:space-x-4">
            <div className="flex items-center space-x-1">
              <CurrencyDollarIcon className="h-3 w-3" />
              <span className="hidden sm:inline">$1,937.20</span>
            </div>
            <div className="flex items-center space-x-1">
              <GlobeAltIcon className="h-3 w-3" />
              <span className="hidden sm:inline">Mainnet</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}