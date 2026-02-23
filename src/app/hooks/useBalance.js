// src/app/hooks/useBalance.js
'use client';

import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWallet } from './useWallet';

export function useBalance() {
  const { account, provider } = useWallet();
  const [balance, setBalance] = useState('0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (account && provider) {
      fetchBalance();
      
      // Set up balance refresh every 15 seconds
      const interval = setInterval(fetchBalance, 15000);
      
      return () => clearInterval(interval);
    } else {
      setBalance('0');
    }
  }, [account, provider]);

  const fetchBalance = async () => {
    if (!account || !provider) return;
    
    try {
      setLoading(true);
      const balance = await provider.getBalance(account);
      setBalance(ethers.utils.formatEther(balance));
      setError(null);
    } catch (error) {
      console.error('Error fetching balance:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return { 
    balance, 
    loading, 
    error,
    refreshBalance: fetchBalance 
  };
}