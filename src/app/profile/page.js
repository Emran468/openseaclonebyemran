// src/app/profile/page.js
'use client';

import { useState, useEffect } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useMarketplace } from '../hooks/useMarketplace';
import { getNFTContract, getMarketContract } from '../../utils/getNFTContracts';
import { formatEther, parseEther } from 'ethers';
import { nftAddress, nftMarketAddress } from '../../constants';

export default function ProfilePage() {
  const { account } = useWallet();
  const { fetchMyNFTs, fetchItemsCreated, loading } = useMarketplace();
  
  const [myNFTs, setMyNFTs] = useState([]);
  const [createdItems, setCreatedItems] = useState([]);
  const [nftMetadata, setNftMetadata] = useState({});
  const [activeTab, setActiveTab] = useState('owned');
  const [balance, setBalance] = useState('0');
  const [fetchingMetadata, setFetchingMetadata] = useState(false);
  const [listingPrice, setListingPrice] = useState('0.1');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showListModal, setShowListModal] = useState(false);
  const [isListing, setIsListing] = useState(false);

  useEffect(() => {
    if (account) {
      loadUserData();
      getBalance();
    }
  }, [account]);

  const getBalance = async () => {
    if (window.ethereum && account) {
      const balance = await window.ethereum.request({
        method: 'eth_getBalance',
        params: [account, 'latest']
      });
      setBalance(formatEther(balance));
    }
  };

  // ========== মার্কেটপ্লেস থেকে সরাসরি লিস্টেড NFT চেক করার ফাংশন ==========
  const checkListedNFTs = async () => {
    try {
      const marketContract = await getMarketContract(false);
      const allMarketItems = await marketContract.fetchMarketItems();
      
      // আপনার অ্যাড্রেসের লিস্টেড NFT গুলো ফিল্টার করুন
      const myListedNFTs = allMarketItems.filter(item => 
        item.seller.toLowerCase() === account.toLowerCase() && !item.sold
      );
      
      const listedTokenIds = myListedNFTs.map(item => item.tokenId.toString());
      console.log("📦 Currently listed token IDs:", listedTokenIds);
      
      return listedTokenIds;
    } catch (error) {
      console.error("Error checking listed NFTs:", error);
      return [];
    }
  };

  // ========== মূল ফাংশন: সব Created NFT দেখাবে ==========
  const loadUserData = async () => {
    try {
      console.log("🔍 Loading user data...");
      console.log("👤 Account:", account);
      
      // সরাসরি মার্কেটপ্লেস থেকে লিস্টেড NFT গুলো চেক করুন
      const listedTokenIds = await checkListedNFTs();
      
      // আপনার মালিকানাধীন সব NFT নিন
      const nfts = await fetchMyNFTs();
      console.log("📦 All owned NFTs:", nfts);
      
      // NFT contract থেকে metadata নিন
      const nftContract = await getNFTContract(false);
      
      // আপনার তৈরি করা সব NFT বের করুন (লিস্টেড + আনলিস্টেড)
      const allCreatedNFTs = [];
      
      for (const item of nfts) {
        // চেক করুন এই NFT টি আপনি তৈরি করেছেন কিনা
        const isCreated = item.seller.toLowerCase() === account.toLowerCase();
        
        if (isCreated) {
          console.log(`✅ Found created NFT: Token ID ${item.tokenId}`);
          
          // Metadata fetch করুন
          let metadata = null;
          try {
            const tokenURI = await nftContract.tokenURI(item.tokenId);
            console.log(`📦 Token URI for ${item.tokenId}:`, tokenURI);
            
            const response = await fetch(tokenURI);
            metadata = await response.json();
            console.log(`📦 Metadata for ${item.tokenId}:`, metadata);
          } catch (error) {
            console.log(`⚠️ No metadata for token ${item.tokenId}`);
          }
          
          // মেটাডাটা সংরক্ষণ করুন
          if (metadata) {
            setNftMetadata(prev => ({
              ...prev,
              [item.tokenId]: metadata
            }));
          }
          
          allCreatedNFTs.push({
            ...item,
            metadata: metadata,
            isListed: listedTokenIds.includes(item.tokenId.toString()),
            displayPrice: item.price || "0"
          });
        }
      }
      
      // স্ট্যাটাস দেখান
      console.log("📊 ====== SUMMARY ======");
      console.log(`📊 Total owned NFTs: ${nfts.length}`);
      console.log(`📊 Total created NFTs: ${allCreatedNFTs.length}`);
      console.log(`📊   - Listed: ${allCreatedNFTs.filter(n => n.isListed).length}`);
      console.log(`📊   - Unlisted: ${allCreatedNFTs.filter(n => !n.isListed).length}`);
      console.log("📊 ====================");
      
      setMyNFTs(nfts);
      setCreatedItems(allCreatedNFTs);
      
    } catch (error) {
      console.error("❌ Error loading user data:", error);
    }
  };

  // ========== আনলিস্টেড NFT লিস্ট করার ফাংশন (ইম্প্রুভড) ==========
  const listUnlistedNFT = async () => {
    if (!selectedItem || !listingPrice) return;
    
    try {
      setIsListing(true);
      console.log(`📦 Listing NFT ${selectedItem.tokenId} for ${listingPrice} ETH...`);
      
      // Step 1: Check if already listed
      const currentlyListed = await checkListedNFTs();
      if (currentlyListed.includes(selectedItem.tokenId.toString())) {
        alert("⚠️ This NFT is already listed!");
        setShowListModal(false);
        setSelectedItem(null);
        await loadUserData(); // রিলোড ডাটা
        return;
      }
      
      // Step 2: Approve marketplace
      console.log("📦 Approving marketplace...");
      const nftContract = await getNFTContract(true);
      
      // Check current approval
      const approved = await nftContract.getApproved(selectedItem.tokenId);
      if (approved.toLowerCase() !== nftMarketAddress.toLowerCase()) {
        const approveTx = await nftContract.approve(nftMarketAddress, selectedItem.tokenId);
        await approveTx.wait();
        console.log("✅ Approval confirmed");
      } else {
        console.log("✅ Already approved");
      }
      
      // Step 3: Get listing price
      const marketContract = await getMarketContract(true);
      const listingFee = await marketContract.getListingPrice();
      console.log("📦 Listing fee:", formatEther(listingFee), "ETH");
      
      // Step 4: Create market item
      const priceInWei = parseEther(listingPrice);
      const listTx = await marketContract.createMarketItem(
        nftAddress,
        selectedItem.tokenId,
        priceInWei,
        { value: listingFee, gasLimit: 300000 }
      );
      
      await listTx.wait();
      console.log("✅ NFT listed successfully!");
      
      alert(`✅ NFT #${selectedItem.tokenId} listed for ${listingPrice} ETH!`);
      
      // মডাল বন্ধ করুন
      setShowListModal(false);
      setSelectedItem(null);
      setListingPrice('0.1');
      
      // ট্রানজেকশন confirm হওয়ার পর একটু সময় নিন
      console.log("⏡ Waiting for blockchain to update...");
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // **ফিক্স: সরাসরি আপডেটেড লিস্টেড NFT চেক করুন**
      const updatedListedTokenIds = await checkListedNFTs();
      console.log("📦 Updated listed token IDs:", updatedListedTokenIds);
      
      // লোকাল স্টেট আপডেট করুন (পুরো ডাটা রিলোড না করেই)
      const updatedCreatedItems = createdItems.map(item => {
        if (item.tokenId.toString() === selectedItem.tokenId.toString()) {
          return {
            ...item,
            isListed: true,
            price: listingPrice
          };
        }
        return item;
      });
      
      setCreatedItems(updatedCreatedItems);
      
      // পাশাপাশি পুরো ডাটাও রিলোড করুন (নিশ্চিত হওয়ার জন্য)
      setTimeout(() => {
        loadUserData();
      }, 1000);
      
    } catch (error) {
      console.error("❌ Error listing NFT:", error);
      
      // ইউজার-ফ্রেন্ডলি error message
      let errorMessage = "Failed to list NFT. ";
      if (error.message.includes("execution reverted")) {
        errorMessage += "Transaction failed. The NFT might be already listed or you don't have enough gas.";
      } else if (error.message.includes("owner")) {
        errorMessage += "You are not the owner of this NFT.";
      } else {
        errorMessage += error.message;
      }
      
      alert(errorMessage);
    } finally {
      setIsListing(false);
    }
  };

  // ========== রিফ্রেশ ফাংশন ==========
  const refreshData = async () => {
    await loadUserData();
  };

  if (!account) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] text-white flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please Connect Your Wallet</h2>
          <p className="text-gray-400">Connect your wallet to view your profile</p>
        </div>
      </div>
    );
  }

  const currentItems = activeTab === 'owned' ? myNFTs : createdItems;

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* ========== প্রোফাইল হেডার ========== */}
        <div className="bg-gray-900 rounded-xl p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
            
            {/* Profile Avatar */}
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-3xl font-bold text-white shadow-lg">
              {account?.substring(2, 4).toUpperCase()}
            </div>
            
            {/* Profile Info */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">Your Profile</h1>
              <p className="text-gray-400 mb-2 font-mono">
                {account.substring(0, 6)}...{account.substring(account.length - 4)}
              </p>
              <p className="text-green-400 mb-4 text-lg">
                Balance: {parseFloat(balance).toFixed(4)} ETH
              </p>
              
              {/* Stats Cards */}
              <div className="flex flex-wrap gap-4">
                <div className="bg-gray-800 px-6 py-3 rounded-lg">
                  <p className="text-sm text-gray-400">Owned NFTs</p>
                  <p className="text-2xl font-bold text-white">{myNFTs.length}</p>
                </div>
                <div className="bg-gray-800 px-6 py-3 rounded-lg">
                  <p className="text-sm text-gray-400">Created NFTs</p>
                  <p className="text-2xl font-bold text-white">{createdItems.length}</p>
                </div>
                <div className="bg-gray-800 px-6 py-3 rounded-lg">
                  <p className="text-sm text-gray-400">Listed</p>
                  <p className="text-2xl font-bold text-green-400">
                    {createdItems.filter(n => n.isListed).length}
                  </p>
                </div>
                <div className="bg-gray-800 px-6 py-3 rounded-lg">
                  <p className="text-sm text-gray-400">Unlisted</p>
                  <p className="text-2xl font-bold text-yellow-400">
                    {createdItems.filter(n => !n.isListed).length}
                  </p>
                </div>
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={refreshData}
              className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* ========== ট্যাব ========== */}
        <div className="flex space-x-4 mb-6 border-b border-gray-800">
          <button
            onClick={() => setActiveTab('owned')}
            className={`px-6 py-3 font-medium transition relative ${
              activeTab === 'owned' 
                ? 'text-blue-500 border-b-2 border-blue-500' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Owned NFTs ({myNFTs.length})
          </button>
          <button
            onClick={() => setActiveTab('created')}
            className={`px-6 py-3 font-medium transition relative ${
              activeTab === 'created' 
                ? 'text-blue-500 border-b-2 border-blue-500' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Created NFTs ({createdItems.length})
            {createdItems.filter(n => !n.isListed).length > 0 && (
              <span className="absolute -top-1 -right-2 bg-yellow-500 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                {createdItems.filter(n => !n.isListed).length}
              </span>
            )}
          </button>
        </div>

        {/* ========== স্ট্যাটাস বার ========== */}
        {activeTab === 'created' && (
          <div className="bg-gray-800 rounded-lg p-4 mb-4 text-sm flex justify-between items-center">
            <p className="text-gray-400">
              📊 Total: {createdItems.length} | 
              ✅ Listed: {createdItems.filter(n => n.isListed).length} | 
              ⏳ Unlisted: {createdItems.filter(n => !n.isListed).length}
            </p>
            <button
              onClick={refreshData}
              className="text-blue-400 hover:text-blue-300 text-xs"
            >
              ↻ Refresh
            </button>
          </div>
        )}

        {/* ========== NFTs গ্রিড ========== */}
        {(loading || fetchingMetadata) ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-gray-900 rounded-lg p-4 animate-pulse">
                <div className="w-full h-48 bg-gray-800 rounded-lg mb-3"></div>
                <div className="h-4 bg-gray-800 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-gray-800 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {currentItems.length === 0 ? (
              <div className="text-center py-12 bg-gray-900/50 rounded-xl">
                <div className="text-6xl mb-4">🖼️</div>
                <h3 className="text-xl font-medium mb-2">No items found</h3>
                <p className="text-gray-400 mb-6">
                  {activeTab === 'owned' 
                    ? "You don't own any NFTs yet" 
                    : "You haven't created any NFTs yet"}
                </p>
                {activeTab === 'created' && (
                  <a 
                    href="/create"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium inline-block transition"
                  >
                    Create Your First NFT
                  </a>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {currentItems.map((item, index) => {
                  const metadata = nftMetadata[item.tokenId] || item.metadata;
                  const isUnlisted = activeTab === 'created' && !item.isListed;
                  
                  return (
                    <div key={index} className="bg-gray-900 rounded-lg overflow-hidden hover:bg-gray-800 transition border border-gray-800 hover:border-gray-700">
                      
                      {/* NFT Image */}
                      <div className="relative h-48 bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                        {metadata?.image ? (
                          <img 
                            src={metadata.image} 
                            alt={metadata.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://via.placeholder.com/300?text=NFT';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-6xl">🖼️</span>
                          </div>
                        )}
                        
                        {/* স্ট্যাটাস ব্যাজ */}
                        {activeTab === 'created' && (
                          <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
                            item.isListed 
                              ? 'bg-green-600 text-white' 
                              : 'bg-yellow-600 text-white'
                          }`}>
                            {item.isListed ? '✅ Listed' : '⏳ Unlisted'}
                          </div>
                        )}
                      </div>
                      
                      {/* NFT Info */}
                      <div className="p-4">
                        <h3 className="font-bold text-lg mb-1 truncate">
                          {metadata?.name || `Item #${item.tokenId}`}
                        </h3>
                        
                        {metadata?.description && (
                          <p className="text-sm text-gray-400 mb-2 line-clamp-2 h-10">
                            {metadata.description}
                          </p>
                        )}
                        
                        {/* প্রাইস তথ্য */}
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm text-gray-400">Price</span>
                          <span className="font-medium text-white">
                            {item.isListed ? `${item.price} ETH` : 'Not listed'}
                          </span>
                        </div>
                        
                        {/* Token ID */}
                        <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
                          <span>Token ID: #{item.tokenId}</span>
                          <span>Item ID: #{item.itemId}</span>
                        </div>
                        
                        {/* আনলিস্টেড NFT এর জন্য লিস্ট বাটন */}
                        {isUnlisted && (
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setShowListModal(true);
                            }}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium transition"
                          >
                            📢 List for Sale
                          </button>
                        )}
                        
                        {/* লিস্টেড NFT এর জন্য ম্যানেজ বাটন */}
                        {activeTab === 'created' && item.isListed && (
                          <button className="w-full bg-gray-700 text-white py-2 rounded-lg text-sm font-medium cursor-default">
                            ✓ Listed on Marketplace
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* ========== লিস্ট করার মডাল ========== */}
      {showListModal && selectedItem && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl max-w-md w-full p-6 border border-gray-700">
            <h3 className="text-xl font-bold mb-4">List NFT for Sale</h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-400 mb-1">Token ID</p>
              <p className="font-medium">#{selectedItem.tokenId}</p>
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-gray-400 mb-1">Current Status</p>
              <p className="font-medium text-yellow-400">Unlisted</p>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm text-gray-400 mb-2">
                Price (ETH)
              </label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={listingPrice}
                onChange={(e) => setListingPrice(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                placeholder="0.1"
              />
              <p className="text-xs text-gray-500 mt-2">
                You will need to pay a small listing fee
              </p>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowListModal(false);
                  setSelectedItem(null);
                  setListingPrice('0.1');
                }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={listUnlistedNFT}
                disabled={isListing || !listingPrice}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition"
              >
                {isListing ? 'Listing...' : 'List NFT'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}