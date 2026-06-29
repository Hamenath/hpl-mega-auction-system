'use client';

import React, { useState, useEffect } from 'react';
import { useAuction } from '../../context/AuctionContext';
import { useAudio } from '../../hooks/useAudio';

export default function CaptainConsole() {
  const { state, houses, players, nextBid, placeBid, connected } = useAuction();
  const { initAudio } = useAudio();
  const [selectedHouseId, setSelectedHouseId] = useState<string | null>(null);
  const [hasPassed, setHasPassed] = useState(false);

  useEffect(() => {
    setHasPassed(false);
  }, [state.activePlayerId]);

  const selectedHouse = houses.find(h => h.id === selectedHouseId);
  const activePlayer = players.find(p => p.id === state.activePlayerId);

  // Roster of currently purchased players
  const myRoster = players.filter(p => p.purchased_by === selectedHouseId);

  const formatPrice = (price: number) => {
    if (price === 0) return '₹0';
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(price / 100000).toFixed(0)} Lakhs`;
  };

  const handleSelectHouse = (id: string) => {
    setSelectedHouseId(id);
    initAudio();
  };

  const handlePlaceBid = async () => {
    if (!selectedHouseId) return;
    try {
      await placeBid(selectedHouseId);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Check bidding eligibility
  const isHighestBidder = state.highestBidderHouseId === selectedHouseId;
  const hasInsufficientBudget = selectedHouse ? selectedHouse.remaining_budget < nextBid : true;
  const isBiddingDisabled =
    state.isPaused ||
    (state.auctionStatus !== 'revealed' && state.auctionStatus !== 'bidding') ||
    isHighestBidder ||
    hasInsufficientBudget ||
    !activePlayer;

  // House-specific themes
  const houseThemes: Record<string, { bg: string; border: string; text: string; button: string }> = {
    red: { bg: 'bg-red-950/20', border: 'border-red-500/30', text: 'text-red-400', button: 'bg-red-600 hover:bg-red-500 text-white' },
    blue: { bg: 'bg-blue-950/20', border: 'border-blue-500/30', text: 'text-blue-400', button: 'bg-blue-600 hover:bg-blue-500 text-white' },
    green: { bg: 'bg-green-950/20', border: 'border-green-500/30', text: 'text-green-400', button: 'bg-green-600 hover:bg-green-500 text-white' },
    yellow: { bg: 'bg-yellow-950/20', border: 'border-yellow-500/30', text: 'text-yellow-400', button: 'bg-yellow-600 hover:bg-yellow-500 text-slate-950' }
  };

  const activeTheme = selectedHouseId ? houseThemes[selectedHouseId] : null;

  return (
    <div className="space-y-8">
      {/* Connection Indicator */}
      {!connected && (
        <div className="bg-rose-500/10 text-rose-400 border border-rose-500/20 p-3 rounded-lg text-center text-sm font-semibold animate-pulse">
          Connection lost. Reconnecting to Live Auction Server...
        </div>
      )}

      {/* House Selector Login */}
      {!selectedHouseId ? (
        <div className="glass rounded-3xl p-8 max-w-2xl mx-auto border border-white/10 space-y-6 text-center">
          <h2 className="text-2xl font-bold">Select Your HPL Franchise Console</h2>
          <p className="text-slate-400 text-sm">Please log in to your franchise desk. Placing bids consumes budget in real-time.</p>
          <div className="grid grid-cols-2 gap-4">
            {houses.map((house) => (
              <button
                key={house.id}
                onClick={() => handleSelectHouse(house.id)}
                className="p-6 rounded-2xl glass-card text-left flex items-center justify-between group hover:border-amber-500/50"
              >
                <div>
                  <span className="text-3xl block mb-2">{house.logo}</span>
                  <span className="font-bold text-slate-200 block">{house.name}</span>
                  <span className="text-xs text-slate-400 block mt-1">{house.captain}</span>
                </div>
                <span className="text-slate-500 group-hover:text-amber-400 transition-colors">➔</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        selectedHouse && activeTheme && (
          <div className="space-y-8">
            {/* Header Desk Info */}
            <div className={`p-6 rounded-2xl glass border ${activeTheme.border} ${activeTheme.bg} flex flex-col md:flex-row justify-between items-center gap-4`}>
              <div className="flex items-center gap-4">
                <span className="text-5xl">{selectedHouse.logo}</span>
                <div>
                  <h2 className="text-2xl font-extrabold text-white">{selectedHouse.name}</h2>
                  <span className="text-sm text-slate-400">Captain Console Desk</span>
                </div>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setSelectedHouseId(null)}
                  className="text-xs bg-slate-900 border border-white/10 px-3 py-1.5 rounded-lg text-slate-400 hover:text-white"
                >
                  Switch Franchise
                </button>
              </div>
            </div>

            {/* Core Working Area */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              
              {/* Left Column: Bidding Controls (lg:col-span-8) */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                
                {/* Active Player Status */}
                <div className="glass rounded-3xl p-6 border border-white/10">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-4">Active Player on Auction Table</span>
                  
                  {activePlayer ? (
                    <div className="flex flex-col sm:flex-row justify-between gap-6">
                      <div className="flex gap-4">
                        <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-800 border border-white/10 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={activePlayer.photo_url} alt={activePlayer.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono bg-slate-900 px-2 py-0.5 rounded text-amber-400">
                            {activePlayer.roll_number}
                          </span>
                          <h3 className="text-xl font-bold text-white">{activePlayer.name}</h3>
                          <p className="text-xs text-slate-400">{activePlayer.department} • {activePlayer.year}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {activePlayer.sports.map((s, i) => (
                              <span key={i} className="text-[10px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-white/5">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      {/* Active Price */}
                      <div className="text-right flex flex-col justify-center bg-slate-900/40 p-4 rounded-xl border border-white/5 sm:min-w-[150px]">
                        <span className="text-xs text-slate-400">Current Bid</span>
                        <span className="text-2xl font-black text-amber-400">{formatPrice(state.currentBid)}</span>
                        {state.highestBidderHouseId && (
                          <span className="text-[10px] text-slate-400 mt-1 font-mono">
                            Held by {houses.find(h => h.id === state.highestBidderHouseId)?.name}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500 font-mono text-sm">
                      No active player selected on the table.
                    </div>
                  )}
                </div>

                {/* Massive Action Button */}
                <div className="glass rounded-3xl p-8 border border-white/10 flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden">
                  <div className="absolute inset-0 bg-radial-gradient from-white/5 to-transparent pointer-events-none" />
                  
                  {isHighestBidder && activePlayer && (
                    <div className="mb-4 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-semibold">
                      ✓ You are currently holding the highest bid!
                    </div>
                  )}

                  {state.isPaused && activePlayer && (
                    <div className="mb-4 bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-semibold">
                      ⏸ Auction is Paused by Admin
                    </div>
                  )}

                  <div className="w-full max-w-lg space-y-4">
                    <div className="flex gap-4">
                      <button
                        disabled={isBiddingDisabled || hasPassed}
                        onClick={handlePlaceBid}
                        className={`flex-1 py-8 rounded-3xl text-2xl font-black tracking-wider uppercase transition-all duration-300 transform active:scale-95 shadow-xl disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none ${activeTheme.button}`}
                      >
                        {!activePlayer
                          ? 'No Active Player'
                          : hasPassed
                          ? 'Passed'
                          : isHighestBidder
                          ? 'Holding High'
                          : hasInsufficientBudget
                          ? 'Out of Budget'
                          : `BID (${formatPrice(nextBid)})`}
                      </button>

                      <button
                        disabled={!activePlayer || isHighestBidder || hasPassed || state.auctionStatus === 'sold' || state.auctionStatus === 'unsold'}
                        onClick={() => setHasPassed(true)}
                        className="flex-1 py-8 rounded-3xl text-2xl font-black tracking-wider uppercase transition-all duration-300 bg-slate-800 hover:bg-slate-700 text-rose-400 border border-rose-500/20 active:scale-95 disabled:bg-slate-900 disabled:text-slate-700 disabled:border-white/5 disabled:transform-none"
                      >
                        PASS
                      </button>
                    </div>

                    {hasPassed && activePlayer && (
                      <div className="text-center text-xs text-rose-400 font-semibold animate-pulse">
                        ⚠️ You have passed on this player. Bidding is disabled for you.
                      </div>
                    )}
                  </div>

                  <span className="text-xs text-slate-500 mt-4 text-center">
                    All clicks are final. Budget will be deducted instantly if player is declared SOLD.
                  </span>
                </div>

              </div>

              {/* Right Column: Budget & Squad Roster (lg:col-span-4) */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                
                {/* Budget Meter */}
                <div className="glass rounded-3xl p-6 border border-white/10 space-y-4">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Remaining Budget</span>
                  <div className="space-y-1">
                    <div className="text-3xl font-black text-white">{formatPrice(selectedHouse.remaining_budget)}</div>
                    <div className="text-xs text-slate-400">Initial: {formatPrice(selectedHouse.budget)}</div>
                  </div>
                  
                  {/* Budget bar */}
                  <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        selectedHouse.remaining_budget < 20000000 ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${(selectedHouse.remaining_budget / selectedHouse.budget) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Team Roster */}
                <div className="glass rounded-3xl p-6 border border-white/10 flex-1 flex flex-col">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-4">Your Team Roster ({myRoster.length})</span>
                  
                  <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-[250px]">
                    {myRoster.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-slate-600 text-xs font-mono">
                        No players acquired yet.
                      </div>
                    ) : (
                      myRoster.map((player) => (
                        <div key={player.id} className="flex justify-between items-center py-2.5 px-3 bg-slate-900/50 rounded-xl border border-white/5">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={player.photo_url} alt={player.name} className="w-8 h-8 rounded-full object-cover" />
                            <div className="text-sm font-semibold text-slate-200">{player.name}</div>
                          </div>
                          <span className="font-mono text-sm text-slate-300 font-bold">
                            {formatPrice(player.purchase_price || 0)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

            </div>

          </div>
        )
      )}
    </div>
  );
}
