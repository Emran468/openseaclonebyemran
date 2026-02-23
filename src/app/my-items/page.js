// src/app/my-items/page.js
'use client';

import { useState, useEffect } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useMarketplace } from '../hooks/useMarketplace';
import { getNFTContract, getMarketContract } from '../../utils/getNFTContracts';
import { formatEther, parseEther } from 'ethers';
import { nftAddress, nftMarketAddress } from '../../constants';
import Link from 'next/link';

export default function MyItemsPage() {
  const { account } = useWallet();
  const { fetchMyNFTs, fetchItemsCreated, fetchMarketItems, loading: marketplaceLoading } = useMarketplace();
  
  // state variables
  const [myNFTs, setMyNFTs] = useState([]);
  const [createdItems, setCreatedItems] = useState([]);
  const [listedItems, setListedItems] = useState([]);
  const [soldItems, setSoldItems] = useState([]);
  const [unlistedItems, setUnlistedItems] = useState([]);
  const [nftMetadata, setNftMetadata] = useState({});
  const [activeTab, setActiveTab] = useState('all');
  const [balance, setBalance] = useState('0');
  const [fetchingMetadata, setFetchingMetadata] = useState(false);
  const [listingPrice, setListingPrice] = useState('0.1');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showListModal, setShowListModal] = useState(false);
  const [isListing, setIsListing] = useState(false);

  useEffect(() => {
    if (account) {
      loadUserItems();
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

  // ========== Format item price helper function ==========
  const formatItemPrice = (price) => {
    if (!price || price === "0") return "Not for sale";
    
    try {
      // if price is already in ETH format (string with decimal or short length), return it directly
      if (typeof price === 'string' && (price.includes('.') || price.length < 10)) {
        return `${parseFloat(price).toFixed(3)} ETH`;
      }
      
      // otherwise, assume it's in wei and convert to ETH
      return `${parseFloat(formatEther(price)).toFixed(3)} ETH`;
    } catch (error) {
      console.error("Price format error:", error);
      return "Price error";
    }
  };

  // ========== Check listed NFTs  ==========
  const checkListedNFTs = async () => {
    try {
      const marketContract = await getMarketContract(false);
      const allMarketItems = await marketContract.fetchMarketItems();
      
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

  // ========== Load user items  ==========
  const loadUserItems = async () => {
    try {
      console.log("🔍 Loading user items...");
      console.log("👤 Account:", account);
      
      // directly check listed NFTs to get token IDs of currently listed items
      const listedTokenIds = await checkListedNFTs();
      
      // 1️⃣ FETCH MARKET ITEMS
      const marketItems = await fetchMarketItems();
      console.log("✅ All market items:", marketItems.length);
      
      const listed = [];
      const sold = [];
      
      for (const item of marketItems) {
        if (item.seller.toLowerCase() === account.toLowerCase()) {
          const formattedItem = {
            ...item,
            tokenId: item.tokenId.toString(),
            displayPrice: formatItemPrice(item.price)
          };
          
          if (item.sold) {
            sold.push(formattedItem);
          } else {
            listed.push(formattedItem);
          }
        }
      }
      
      setListedItems(listed);
      setSoldItems(sold);
      console.log("📦 Listed NFTs:", listed.length);
      console.log("📦 Sold NFTs:", sold.length);
      
      // 2️⃣ FETCH OWNED NFTs
      const owned = await fetchMyNFTs();
      console.log("📦 fetchMyNFTs returning:", owned.length, "items");
      
      const formattedOwned = owned.map(item => ({
        ...item,
        tokenId: item.tokenId.toString(),
        displayPrice: formatItemPrice(item.price)
      }));
      
      setMyNFTs(formattedOwned);
      console.log("✅ Owned NFTs:", formattedOwned.length);
      
      // 3️⃣ FETCH CREATED NFTs
      const created = await fetchItemsCreated();
      console.log("📦 fetchItemsCreated returning:", created.length, "items");
      
      // 4️⃣ GENERATE CREATED + UNLISTED
      const allCreated = [];
      const unlisted = [];
      
      // fetch created from owned NFTs (seller = account)
      for (const item of formattedOwned) {
        if (item.seller.toLowerCase() === account.toLowerCase()) {
          const itemWithListed = {
            ...item,
            isListed: listedTokenIds.includes(item.tokenId.toString())
          };
          allCreated.push(itemWithListed);
          
          if (!listedTokenIds.includes(item.tokenId.toString()) && !item.sold) {
            unlisted.push(itemWithListed);
          }
        }
      }
      
      // fetch created from fetchItemsCreated (in case there are items that are created but not owned)
      for (const item of created) {
        const tokenId = item.tokenId.toString();
        const exists = allCreated.some(c => c.tokenId === tokenId);
        
        if (!exists && item.seller.toLowerCase() === account.toLowerCase()) {
          const formattedItem = {
            ...item,
            tokenId: tokenId,
            displayPrice: formatItemPrice(item.price),
            isListed: listedTokenIds.includes(tokenId)
          };
          
          allCreated.push(formattedItem);
          
          if (!listedTokenIds.includes(tokenId) && !item.sold) {
            unlisted.push(formattedItem);
          }
        }
      }
      
      setCreatedItems(allCreated);
      setUnlistedItems(unlisted);
      
      console.log("📊 ====== FINAL SUMMARY ======");
      console.log(`📊 Total Items: ${[...new Set([...formattedOwned, ...listed, ...sold].map(i => i.tokenId))].length}`);
      console.log(`📊 Listed: ${listed.length}`);
      console.log(`📊 Unlisted: ${unlisted.length}`);
      console.log(`📊 Sold: ${sold.length}`);
      console.log(`📊 Owned: ${formattedOwned.length}`);
      console.log(`📊 Created: ${allCreated.length}`);
      console.log("📊 ====================");
      
      // 5️⃣ FETCH METADATA
      const allItems = [...formattedOwned, ...listed, ...sold];
      const uniqueItems = allItems.filter((item, index, self) =>
        index === self.findIndex((t) => t.tokenId === item.tokenId)
      );
      
      setFetchingMetadata(true);
      await fetchAllMetadata(uniqueItems);
      setFetchingMetadata(false);
      
    } catch (error) {
      console.error("❌ Error loading user items:", error);
    }
  };

  // ========== fetch metadat for all items==========
  const fetchAllMetadata = async (items) => {
    const metadataMap = {};
    
    for (const item of items) {
      try {
        console.log(`📦 Fetching metadata for token ${item.tokenId}...`);
        const nftContract = await getNFTContract(false);
        const tokenURI = await nftContract.tokenURI(item.tokenId);
        
        let url = tokenURI;
        if (url.startsWith('ipfs://')) {
          url = url.replace('ipfs://', 'https://ipfs.io/ipfs/');
        }
        
        const response = await fetch(url);
        const metadata = await response.json();
        
        if (metadata.image) {
          let imageUrl = metadata.image;
          if (imageUrl.startsWith('ipfs://')) {
            imageUrl = imageUrl.replace('ipfs://', 'https://ipfs.io/ipfs/');
          }
          metadata.image = imageUrl;
        }
        
        metadataMap[item.tokenId] = metadata;
      } catch (error) {
        console.error(`❌ Error fetching metadata for token ${item.tokenId}:`, error);
        metadataMap[item.tokenId] = null;
      }
    }
    
    setNftMetadata(metadataMap);
  };

  // ========== for list unlisted NFT ==========
  const listUnlistedNFT = async () => {
    if (!selectedItem || !listingPrice) return;
    
    try {
      setIsListing(true);
      console.log(`📦 Listing NFT ${selectedItem.tokenId} for ${listingPrice} ETH...`);
      
      const currentlyListed = await checkListedNFTs();
      if (currentlyListed.includes(selectedItem.tokenId.toString())) {
        alert("⚠️ This NFT is already listed!");
        setShowListModal(false);
        setSelectedItem(null);
        await loadUserItems();
        return;
      }
      
      console.log("📦 Approving marketplace...");
      const nftContract = await getNFTContract(true);
      
      const approved = await nftContract.getApproved(selectedItem.tokenId);
      if (approved.toLowerCase() !== nftMarketAddress.toLowerCase()) {
        const approveTx = await nftContract.approve(nftMarketAddress, selectedItem.tokenId);
        await approveTx.wait();
        console.log("✅ Approval confirmed");
      }
      
      const marketContract = await getMarketContract(true);
      const listingFee = await marketContract.getListingPrice();
      console.log("📦 Listing fee:", formatEther(listingFee), "ETH");
      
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
      
      setShowListModal(false);
      setSelectedItem(null);
      setListingPrice('0.1');
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      await loadUserItems();
      
    } catch (error) {
      console.error("❌ Error listing NFT:", error);
      alert("Failed to list NFT: " + error.message);
    } finally {
      setIsListing(false);
    }
  };

  // ========== refresh function ==========
  const refreshData = async () => {
    await loadUserItems();
  };

  // ========== get items for according tab ==========
  const getItemsForTab = () => {
    const allItems = [...myNFTs, ...listedItems, ...soldItems];
    const uniqueAll = allItems.filter((item, index, self) =>
      index === self.findIndex((t) => t.tokenId === item.tokenId)
    );
    
    switch(activeTab) {
      case 'all': return uniqueAll;
      case 'owned': return myNFTs;
      case 'created': return createdItems;
      case 'listed': return listedItems;
      case 'unlisted': return unlistedItems;
      case 'sold': return soldItems;
      default: return [];
    }
  };

  if (!account) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] text-white flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please Connect Your Wallet</h2>
          <p className="text-gray-400">Connect your wallet to view your items</p>
        </div>
      </div>
    );
  }

  const currentItems = getItemsForTab();
  const allItemsCount = [...new Set([...myNFTs, ...listedItems, ...soldItems].map(i => i.tokenId))].length;

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">My Items</h1>
          <div className="flex gap-3">
            <button
              onClick={refreshData}
              className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
            <Link 
              href="/create"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition"
            >
              + Create New NFT
            </Link>
          </div>
        </div>

        {/* statas card */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">
          <div className="bg-gray-900 rounded-xl p-6">
            <p className="text-gray-400 text-sm mb-1">All Items</p>
            <p className="text-3xl font-bold">{allItemsCount}</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6">
            <p className="text-gray-400 text-sm mb-1">Owned</p>
            <p className="text-3xl font-bold">{myNFTs.length}</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6">
            <p className="text-gray-400 text-sm mb-1">Created</p>
            <p className="text-3xl font-bold">{createdItems.length}</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6">
            <p className="text-gray-400 text-sm mb-1">Listed</p>
            <p className="text-3xl font-bold text-green-400">{listedItems.length}</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6">
            <p className="text-gray-400 text-sm mb-1">Unlisted</p>
            <p className="text-3xl font-bold text-yellow-400">{unlistedItems.length}</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6">
            <p className="text-gray-400 text-sm mb-1">Sold</p>
            <p className="text-3xl font-bold text-red-400">{soldItems.length}</p>
          </div>
        </div>

        {/* tab */}
        <div className="flex space-x-4 mb-6 border-b border-gray-800 overflow-x-auto pb-1">
          <button onClick={() => setActiveTab('all')} className={`px-6 py-3 font-medium whitespace-nowrap ${activeTab === 'all' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-white'}`}>
            All ({allItemsCount})
          </button>
          <button onClick={() => setActiveTab('owned')} className={`px-6 py-3 font-medium whitespace-nowrap ${activeTab === 'owned' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-white'}`}>
            Owned ({myNFTs.length})
          </button>
          <button onClick={() => setActiveTab('created')} className={`px-6 py-3 font-medium whitespace-nowrap ${activeTab === 'created' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-white'}`}>
            Created ({createdItems.length})
            {createdItems.filter(n => !n.isListed).length > 0 && (
              <span className="absolute -top-1 -right-2 bg-yellow-500 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                {createdItems.filter(n => !n.isListed).length}
              </span>
            )}
          </button>
          <button onClick={() => setActiveTab('listed')} className={`px-6 py-3 font-medium whitespace-nowrap ${activeTab === 'listed' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-white'}`}>
            Listed ({listedItems.length})
          </button>
          <button onClick={() => setActiveTab('unlisted')} className={`px-6 py-3 font-medium whitespace-nowrap relative ${activeTab === 'unlisted' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-white'}`}>
            Unlisted ({unlistedItems.length})
            {unlistedItems.length > 0 && (
              <span className="absolute -top-1 -right-2 bg-yellow-500 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                {unlistedItems.length}
              </span>
            )}
          </button>
          <button onClick={() => setActiveTab('sold')} className={`px-6 py-3 font-medium whitespace-nowrap ${activeTab === 'sold' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-400 hover:text-white'}`}>
            Sold ({soldItems.length})
          </button>
        </div>

        {/* unlisted statas bar */}
        {activeTab === 'unlisted' && unlistedItems.length > 0 && (
          <div className="bg-yellow-600/20 border border-yellow-600 rounded-lg p-4 mb-4">
            <p className="text-yellow-400">
              ⚡ You have {unlistedItems.length} unlisted NFT{unlistedItems.length > 1 ? 's' : ''}! 
              Click "List for Sale" to list them on the marketplace.
            </p>
          </div>
        )}

        {/* NFTs grid */}
        {(marketplaceLoading || fetchingMetadata) ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="bg-gray-900 rounded-lg p-4 animate-pulse h-64"></div>)}
          </div>
        ) : (
          <>
            {currentItems.length === 0 ? (
              <div className="text-center py-12 bg-gray-900/50 rounded-xl">
                <div className="text-6xl mb-4">🖼️</div>
                <h3 className="text-xl font-medium mb-2">No items found</h3>
                <p className="text-gray-400 mb-6">
                  {activeTab === 'owned' && "You don't own any NFTs yet"}
                  {activeTab === 'created' && "You haven't created any NFTs yet"}
                  {activeTab === 'listed' && "You don't have any items listed"}
                  {activeTab === 'unlisted' && "All your NFTs are listed!"}
                  {activeTab === 'sold' && "You haven't sold any NFTs yet"}
                </p>
                {(activeTab === 'owned' || activeTab === 'created') && (
                  <Link href="/create" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium inline-block transition">
                    Create Your First NFT
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {currentItems.map((item) => {
                  const metadata = nftMetadata[item.tokenId];
                  const isUnlisted = unlistedItems.some(u => u.tokenId === item.tokenId);
                  const isListed = listedItems.some(l => l.tokenId === item.tokenId);
                  
                  return (
                    <div key={item.tokenId} className="bg-gray-900 rounded-lg overflow-hidden hover:bg-gray-800 transition border border-gray-800">
                      
                      {/* NFT Image */}
                      <div className="relative h-48 bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                        {metadata?.image ? (
                          <img src={metadata.image} alt={metadata.name} className="w-full h-full object-cover" onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/300?text=NFT'; }} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><span className="text-6xl">🖼️</span></div>
                        )}
                        
                        {/* statas badge*/}
                        <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
                          item.sold ? 'bg-red-600' :
                          isListed ? 'bg-green-600' : 'bg-yellow-600'
                        } text-white`}>
                          {item.sold ? 'Sold' : isListed ? 'Listed' : 'Unlisted'}
                        </div>
                      </div>
                      
                      {/* NFT Info */}
                      <div className="p-4">
                        <h3 className="font-bold text-lg mb-1 truncate">
                          {metadata?.name || `Item #${item.tokenId}`}
                        </h3>
                        
                        {/* price */}
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm text-gray-400">Price</span>
                          <span className="font-medium text-white">
                            {item.displayPrice}
                          </span>
                        </div>
                        
                        {/* Token ID */}
                        <div className="text-xs text-gray-500 mb-3">
                          Token ID: #{item.tokenId}
                        </div>
                        
                        {/*list button for unlisted nft */}
                        {isUnlisted && !item.sold && (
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
                        
                        {/* statas for listed nft */}
                        {isListed && !item.sold && (
                          <button className="w-full bg-green-600/50 text-white py-2 rounded-lg text-sm font-medium cursor-default">
                            ✓ Listed
                          </button>
                        )}
                        
                        {/* statas for sold nft */}
                        {item.sold && (
                          <button className="w-full bg-gray-700 text-white py-2 rounded-lg text-sm font-medium cursor-default">
                            Sold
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

      {/* লlist modal*/}
      {showListModal && selectedItem && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl max-w-md w-full p-6 border border-gray-700">
            <h3 className="text-xl font-bold mb-4">List NFT for Sale</h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-400 mb-1">Token ID: #{selectedItem.tokenId}</p>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm text-gray-400 mb-2">Price (ETH)</label>
              <input type="number" step="0.001" min="0.001" value={listingPrice} onChange={(e) => setListingPrice(e.target.value)} className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white" placeholder="0.1" />
            </div>
            
            <div className="flex space-x-3">
              <button onClick={() => { setShowListModal(false); setSelectedItem(null); setListingPrice('0.1'); }} className="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition">Cancel</button>
              <button onClick={listUnlistedNFT} disabled={isListing || !listingPrice} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white py-3 rounded-lg font-medium transition">
                {isListing ? 'Listing...' : 'List NFT'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}