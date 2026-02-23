// src/app/components/Sidebar.js
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  FireIcon,
  ClockIcon,
  TrophyIcon,
  PhotoIcon,
  CpuChipIcon,
  GlobeAltIcon,
  SwatchIcon,
  SparklesIcon,
  RocketLaunchIcon,
  UserIcon,
  HeartIcon,
  BookOpenIcon,
  Cog6ToothIcon,
  PlusCircleIcon,
  ShoppingBagIcon,
  GiftIcon
} from '@heroicons/react/24/outline';

// Try to import useWallet, but provide a fallback if it fails
let useWallet;
try {
  useWallet = require('../hooks/useWallet').useWallet;
} catch (e) {
  console.error('Failed to import useWallet:', e);
  // Provide a dummy implementation
  useWallet = () => ({
    account: null,
    connectWallet: () => console.log('Wallet connection not available'),
    isConnecting: false,
    error: null,
    disconnectWallet: () => {},
    isConnected: false
  });
}

export default function Sidebar({ isOpen, onClose, onHoverChange }) {
  const [isHovered, setIsHovered] = useState(false);
  const pathname = usePathname();
  
  // Use the hook with error handling
  let walletHook;
  try {
    walletHook = useWallet();
  } catch (error) {
    console.error('Error using useWallet:', error);
    walletHook = {
      account: null,
      connectWallet: () => {},
      isConnecting: false,
      error: null,
      disconnectWallet: () => {},
      isConnected: false
    };
  }
  
  const { account, connectWallet, isConnecting } = walletHook;

  const menuItems = [
    { icon: FireIcon, label: 'Home', href: '/' },
    { icon: ClockIcon, label: 'Recent', href: '/recent' },
    { icon: TrophyIcon, label: 'Top', href: '/top' },
    { icon: PhotoIcon, label: 'Art', href: '/art' },
    { icon: CpuChipIcon, label: 'Gaming', href: '/gaming' },
    { icon: GlobeAltIcon, label: 'Virtual Worlds', href: '/virtual-worlds' },
    { icon: SwatchIcon, label: 'Collections', href: '/collections' },
    { icon: SparklesIcon, label: 'Drops', href: '/drops' },
    { icon: RocketLaunchIcon, label: 'Activity', href: '/activity' },
    { icon: UserIcon, label: 'Profile', href: '/profile' },
    { icon: HeartIcon, label: 'Favorites', href: '/favorites' },
    { icon: PlusCircleIcon, label: 'Create', href: '/create' },
    { icon: ShoppingBagIcon, label: 'My Items', href: '/my-items' },
    { icon: BookOpenIcon, label: 'Resources', href: '/resources' },
    { icon: Cog6ToothIcon, label: 'Settings', href: '/settings' },
    { icon: GiftIcon, label: 'Rewards', href: '/rewards' },
  ];

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (onHoverChange) onHoverChange(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (onHoverChange) onHoverChange(false);
  };

  const sidebarWidth = isHovered || isOpen ? 'w-64' : 'w-16';

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <div 
        className={`
          fixed top-0 left-0 h-full bg-[#0A0A0A] text-white z-50
          transition-all duration-300 ease-in-out
          ${sidebarWidth}
          overflow-y-auto overflow-x-hidden
          lg:translate-x-0 lg:z-40
          hover:shadow-2xl
          border-r border-gray-800
        `}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div className="h-full py-4 flex flex-col">
          {(isHovered || isOpen) && (
            <div className="px-4 mb-6">
              <Link href="/" className="text-xl font-bold text-white">
                OpenSea Clone
              </Link>
            </div>
          )}

          <div className="space-y-1 px-2 flex-1">
            {menuItems.map((item, index) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={index}
                  href={item.href}
                  className="relative block"
                  onClick={() => {
                    if (isOpen) onClose();
                  }}
                >
                  <div className={`
                    flex items-center p-3 rounded-lg transition-all
                    ${!(isHovered || isOpen) ? 'justify-center' : 'justify-start px-3'}
                    ${isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-300 hover:bg-gray-800'
                    }
                  `}>
                    <item.icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                    {(isHovered || isOpen) && (
                      <span className="ml-3 text-sm font-medium">{item.label}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>

          {(isHovered || isOpen) && (
            <div className="px-4 mt-auto">
              <div className="border-t border-gray-800 pt-4">
                {account ? (
                  <div className="flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-lg cursor-pointer">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                      {account.substring(2, 4).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{formatAddress(account)}</p>
                      <p className="text-xs text-gray-400">Connected</p>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={connectWallet}
                    disabled={isConnecting}
                    className="w-full flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-lg transition"
                  >
                    <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                      <UserIcon className="h-4 w-4 text-gray-400" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-white">
                        {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                      </p>
                      <p className="text-xs text-gray-400">Click to connect</p>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}