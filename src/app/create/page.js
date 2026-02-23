// src/app/create/page.js
'use client';

import { useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useMarketplace } from '../hooks/useMarketplace';
import { getNFTContract } from '../../utils/getNFTContracts';
import { uploadFileToIPFS, uploadJSONToIPFS } from '../../utils/pinata';
import { parseEther } from 'ethers';
import { nftAddress } from '../../constants';

export default function CreatePage() {
  const { account, signer } = useWallet();
  const { createMarketItem, getListingPrice } = useMarketplace();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: mint, 2: list
  const [mintedTokenId, setMintedTokenId] = useState(null);
  const [listingPrice, setListingPrice] = useState('0');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    file: null,
    royalties: '0', // Royalty percentage
    attributes: [{ trait_type: '', value: '' }]
  });

  const handleFileChange = (e) => {
    setFormData({ ...formData, file: e.target.files[0] });
  };

  const handleAttributeChange = (index, field, value) => {
    const newAttributes = [...formData.attributes];
    newAttributes[index][field] = value;
    setFormData({ ...formData, attributes: newAttributes });
  };

  const addAttribute = () => {
    setFormData({
      ...formData,
      attributes: [...formData.attributes, { trait_type: '', value: '' }]
    });
  };

  const removeAttribute = (index) => {
    const newAttributes = formData.attributes.filter((_, i) => i !== index);
    setFormData({ ...formData, attributes: newAttributes });
  };

  const mintNFT = async () => {
    if (!signer) {
      throw new Error('Please connect your wallet');
    }

    try {
      setLoading(true);
      
      // 1. Upload file to IPFS
      console.log('Uploading file to IPFS...');
      const fileUrl = await uploadFileToIPFS(formData.file);
      
      // 2. Create metadata
      const metadata = {
        name: formData.name,
        description: formData.description,
        image: fileUrl,
        attributes: formData.attributes.filter(attr => attr.trait_type && attr.value),
        properties: {
          files: [
            {
              uri: fileUrl,
              type: formData.file.type
            }
          ],
          creators: [
            {
              address: account,
              share: 100
            }
          ]
        }
      };
      
      // 3. Upload metadata to IPFS
      console.log('Uploading metadata to IPFS...');
      const metadataUrl = await uploadJSONToIPFS(metadata);
      console.log('Metadata URL:', metadataUrl);
      
      // 4. Mint NFT
      console.log('Minting NFT...');
      const nftContract = await getNFTContract(true);
      const transaction = await nftContract.createToken(metadataUrl);
      console.log('Transaction sent:', transaction);
      
      const receipt = await transaction.wait();
      console.log('Transaction confirmed:', receipt);
      
      // Get token ID from event
      const tokenId = receipt.logs[0]?.topics[3] ? 
        parseInt(receipt.logs[0].topics[3], 16) : null;
      
      setMintedTokenId(tokenId);
      
      // Get listing price for marketplace
      const price = await getListingPrice();
      setListingPrice(price);
      
      alert('NFT minted successfully!');
      setStep(2); // Move to listing step
      
    } catch (error) {
      console.error('Error minting NFT:', error);
      alert('Error minting NFT: ' + error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const listOnMarketplace = async () => {
    if (!signer || !mintedTokenId) {
      throw new Error('Please mint an NFT first');
    }

    try {
      setLoading(true);
      
      console.log('Listing NFT on marketplace...', {
        tokenId: mintedTokenId,
        price: formData.price
      });
      
      // Approve marketplace to transfer NFT
      console.log('Approving marketplace...');
      const nftContract = await getNFTContract(true);
      const approveTx = await nftContract.approve(
        process.env.NEXT_PUBLIC_MARKET_ADDRESS || nftAddress,
        mintedTokenId
      );
      await approveTx.wait();
      console.log('Approval confirmed');
      
      // Create market item
      await createMarketItem(mintedTokenId, formData.price);
      
      alert('NFT listed on marketplace successfully!');
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        price: '',
        file: null,
        royalties: '0',
        attributes: [{ trait_type: '', value: '' }]
      });
      setStep(1);
      setMintedTokenId(null);
      
    } catch (error) {
      console.error('Error listing NFT:', error);
      alert('Error listing NFT: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!signer) {
      alert('Please connect your wallet');
      return;
    }

    if (step === 1) {
      await mintNFT();
    } else {
      await listOnMarketplace();
    }
  };

  if (!account) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] text-white flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please Connect Your Wallet</h2>
          <p className="text-gray-400">Connect your wallet to create NFTs</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white p-8">
      <div className="max-w-2xl mx-auto">
        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className={`flex items-center ${step >= 1 ? 'text-blue-500' : 'text-gray-500'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'
            }`}>
              1
            </div>
            <span className="ml-2 text-sm">Mint NFT</span>
          </div>
          <div className={`w-16 h-0.5 mx-2 ${
            step >= 2 ? 'bg-blue-600' : 'bg-gray-800'
          }`}></div>
          <div className={`flex items-center ${step >= 2 ? 'text-blue-500' : 'text-gray-500'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'
            }`}>
              2
            </div>
            <span className="ml-2 text-sm">List for Sale</span>
          </div>
        </div>

        <h1 className="text-3xl font-bold mb-8">
          {step === 1 ? 'Create New NFT' : 'List Your NFT'}
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {step === 1 ? (
            // Step 1: Mint NFT
            <>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  NFT Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. 'Cool NFT #1'"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Description *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows="4"
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Describe your NFT..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Upload File (Image/Video/Audio) *
                </label>
                <input
                  type="file"
                  required
                  onChange={handleFileChange}
                  accept="image/*,video/*,audio/*"
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {formData.file && (
                  <p className="mt-2 text-sm text-gray-400">
                    Selected: {formData.file.name} ({(formData.file.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Royalties (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="25"
                  step="0.5"
                  value={formData.royalties}
                  onChange={(e) => setFormData({ ...formData, royalties: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. 5"
                />
                <p className="mt-1 text-xs text-gray-500">
                  You will receive this percentage of future sales (max 25%)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Attributes
                </label>
                {formData.attributes.map((attr, index) => (
                  <div key={index} className="flex space-x-2 mb-2">
                    <input
                      type="text"
                      value={attr.trait_type}
                      onChange={(e) => handleAttributeChange(index, 'trait_type', e.target.value)}
                      className="flex-1 px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Trait type (e.g. Color)"
                    />
                    <input
                      type="text"
                      value={attr.value}
                      onChange={(e) => handleAttributeChange(index, 'value', e.target.value)}
                      className="flex-1 px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Value (e.g. Blue)"
                    />
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeAttribute(index)}
                        className="px-3 py-2 bg-red-600/20 text-red-500 rounded-lg hover:bg-red-600/30"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addAttribute}
                  className="mt-2 text-sm text-blue-500 hover:text-blue-400"
                >
                  + Add Attribute
                </button>
              </div>
            </>
          ) : (
            // Step 2: List for Sale
            <>
              <div className="bg-blue-600/20 border border-blue-600 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-400">
                  ✅ NFT Minted Successfully! Token ID: {mintedTokenId}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Listing Price (ETH) *
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.1"
                />
              </div>

              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-sm text-gray-400 mb-2">Listing Fee</p>
                <p className="text-lg font-medium">{listingPrice} ETH</p>
                <p className="text-xs text-gray-500 mt-2">
                  This one-time fee is required to list your item on the marketplace
                </p>
              </div>
            </>
          )}

          <div className="flex space-x-4">
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              disabled={loading || (step === 2 && !formData.price)}
              className={`flex-1 ${
                step === 1 
                  ? 'bg-blue-600 hover:bg-blue-700' 
                  : 'bg-green-600 hover:bg-green-700'
              } disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition`}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                step === 1 ? 'Mint NFT' : 'List for Sale'
              )}
            </button>
          </div>
        </form>

        {step === 1 && (
          <p className="text-xs text-gray-500 text-center mt-6">
            By minting, you agree to our Terms of Service and confirm that you have the rights to this content.
          </p>
        )}
      </div>
    </div>
  );
}