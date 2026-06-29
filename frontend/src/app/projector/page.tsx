'use client';

import React, { useEffect, useState } from 'react';
import { useAuction } from '../../context/AuctionContext';
import { useAudio } from '../../hooks/useAudio';
import confetti from 'canvas-confetti';
import Link from 'next/link';

export default function ProjectorPage() {
  const { state, players, houses, bidLogs } = useAuction();
  const { playHypeBeat, initAudio } = useAudio();
  const [showConfetti, setShowConfetti] = useState(false);

  const activePlayer = players.find(p => p.id === state.activePlayerId);

  // Trigger confetti on sold
  useEffect(() => {
    if (state.auctionStatus === 'sold' && activePlayer) {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [state.auctionStatus, activePlayer]);

  const formatPrice = (price: number) => {
    if (price === 0) return '₹0';
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(price / 100000).toFixed(0)} Lakhs`;
  };

  const getHouseDetails = (houseId: string | null) => {
    return houses.find(h => h.id === houseId);
  };

  const highestBidder = getHouseDetails(state.highestBidderHouseId);

  const houseColors: Record<string, { bg: string; text: string; border: string; glow: string }> = {
    red: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', glow: 'text-glow-red' },
    blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30', glow: 'text-glow-blue' },
    green: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30', glow: 'text-glow-green' },
    yellow: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30', glow: 'text-glow-yellow' }
  };

  const activeHouseStyle = state.highestBidderHouseId ? houseColors[state.highestBidderHouseId] : null;

  // Completion calculations
  const soldPlayers = players.filter(p => p.status === 'sold');
  const unsoldPlayers = players.filter(p => p.status === 'unsold');
  const highestBid = soldPlayers.reduce((max, p) => (p.purchase_price! > max ? p.purchase_price! : max), 0);
  const highestBidPlayer = players.find(p => p.purchase_price === highestBid && p.status === 'sold');
  const rankedHouses = [...houses].sort((a, b) => b.points - a.points);

  return (
    <div className="min-h-screen bg-[#070b13] text-white flex items-center justify-center p-4 md:p-8">
      {/* Global style override to hide navbar/footer and reset main layout */}
      <style dangerouslySetInnerHTML={{__html: `
        header { display: none !important; }
        footer { display: none !important; }
        main {
          padding: 0 !important;
          max-width: 100% !important;
          width: 100% !important;
          margin: 0 !important;
          background: #070b13 !important;
        }
      `}} />

      {/* Main Widescreen Projector Frame */}
      <div className="w-full max-w-7xl aspect-video bg-[#0c1220] rounded-3xl border border-white/10 shadow-2xl flex overflow-hidden">
        
        {/* Left Navigation Dock (only Home and Admin buttons) */}
        <div className="w-20 bg-slate-950/60 border-r border-white/5 flex flex-col items-center py-8 gap-6 justify-start shrink-0">
          {/* Logo/Icon */}
          <span className="text-3xl animate-pulse mb-4">🏆</span>
          
          {/* Home Button */}
          <Link href="/" title="Home" className="p-3 rounded-xl bg-white/5 hover:bg-amber-500/20 hover:text-amber-400 border border-white/10 hover:border-amber-500/30 transition-all group">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-300 group-hover:text-amber-400"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          </Link>

          {/* Admin Button */}
          <Link href="/admin" title="Admin Panel" className="p-3 rounded-xl bg-white/5 hover:bg-amber-500/20 hover:text-amber-400 border border-white/10 hover:border-amber-500/30 transition-all group">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-300 group-hover:text-amber-400"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
          </Link>
        </div>

        {/* Right Content Pane */}
        <div className="flex-1 p-6 md:p-8 flex flex-col justify-between overflow-y-auto min-h-0 bg-[#0c1220] relative" onClick={() => initAudio()}>
          {state.auctionStatus === 'completed' ? (
            <div className="space-y-6 animate-float w-full h-full flex flex-col justify-between">
              {/* Top Header */}
              <div className="text-center py-3 glass rounded-2xl border border-amber-500/20 space-y-1 shrink-0">
                <span className="text-3xl block animate-bounce">🏆</span>
                <h1 className="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-linear-to-r from-amber-400 via-amber-200 to-amber-500 text-glow-yellow">
                  HPL MEGA AUCTION COMPLETED
                </h1>
                <p className="text-slate-400 text-xs">
                  Final rosters and budgets have been officially allocated.
                </p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
                <div className="glass p-3.5 rounded-xl border border-white/5 space-y-0.5">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Players Sold</span>
                  <div className="text-xl font-black text-emerald-400">{soldPlayers.length}</div>
                </div>
                <div className="glass p-3.5 rounded-xl border border-white/5 space-y-0.5">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Unsold Players</span>
                  <div className="text-xl font-black text-rose-400">{unsoldPlayers.length}</div>
                </div>
                <div className="glass p-3.5 rounded-xl border border-white/5 md:col-span-2 space-y-0.5">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Most Expensive Purchase</span>
                  <div className="text-sm font-bold text-amber-400 truncate">
                    {highestBidPlayer ? `${highestBidPlayer.name} (${formatPrice(highestBid)})` : 'None'}
                  </div>
                  <p className="text-[9px] text-slate-500 truncate">
                    {highestBidPlayer && `Acquired by ${houses.find(h => h.id === highestBidPlayer.purchased_by)?.name}`}
                  </p>
                </div>
              </div>

              {/* Squad lists grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                {/* rankings */}
                <div className="lg:col-span-5 glass rounded-2xl p-4 border border-white/10 flex flex-col min-h-0">
                  <h2 className="text-xs font-extrabold flex items-center gap-2 text-white mb-2 shrink-0">
                    <span>📊</span> Franchise Rankings
                  </h2>
                  <div className="space-y-2 overflow-y-auto flex-1 pr-1">
                    {rankedHouses.map((house, idx) => {
                      const roster = players.filter(p => p.purchased_by === house.id);
                      return (
                        <div key={house.id} className="flex justify-between items-center p-2 bg-slate-900/40 rounded-lg border border-white/5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-500">#{idx + 1}</span>
                            <span className="text-xl">{house.logo}</span>
                            <div>
                              <span className="font-semibold text-slate-200 block text-xs">{house.name}</span>
                              <span className="text-[9px] text-slate-400 block">Squad: {roster.length} Players</span>
                            </div>
                          </div>
                          <span className="font-mono text-xs text-slate-300 font-bold">{formatPrice(house.remaining_budget)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* rosters */}
                <div className="lg:col-span-7 glass rounded-2xl p-4 border border-white/10 flex flex-col min-h-0">
                  <h2 className="text-xs font-extrabold flex items-center gap-2 text-white mb-2 shrink-0">
                    <span>📋</span> Final Squad Rosters
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto flex-1 pr-1">
                    {houses.map(house => {
                      const roster = players.filter(p => p.purchased_by === house.id);
                      return (
                        <div key={house.id} className="p-3 bg-slate-900/40 rounded-xl border border-white/5 space-y-2">
                          <div className="flex items-center justify-between border-b border-white/5 pb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-lg">{house.logo}</span>
                              <span className="font-bold text-slate-200 text-xs">{house.name}</span>
                            </div>
                            <span className="text-[8px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">Roster: {roster.length}</span>
                          </div>
                          <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                            {roster.length === 0 ? (
                              <div className="text-[10px] text-slate-500 italic">No players acquired.</div>
                            ) : (
                              roster.map(p => (
                                <div key={p.id} className="flex justify-between items-center text-[10px]">
                                  <span className="text-slate-300 truncate max-w-[90px]">{p.name}</span>
                                  <span className="font-mono text-amber-400 font-bold">{formatPrice(p.purchase_price || 0)}</span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col justify-between">
              {/* Top Banner */}
              <div className="flex justify-between items-center bg-slate-900/60 p-3 rounded-xl border border-white/5 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
                  <span className="font-semibold text-xs tracking-wider text-slate-300 font-mono">LIVE PROJECTION SCREEN</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playHypeBeat();
                    }}
                    className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1.5 rounded-lg hover:bg-amber-500/30 transition-colors"
                  >
                    🎵 Play Hype Beat
                  </button>
                  <div className="text-xs bg-slate-950 px-2.5 py-1 rounded text-slate-400 border border-white/5 hidden sm:block">
                    Hostel Premier League 2026
                  </div>
                </div>
              </div>

              {state.auctionStatus === 'idle' || !activePlayer ? (
                <div className="glass rounded-2xl flex-1 flex flex-col items-center justify-center border border-white/10 p-12 text-center my-4 space-y-3">
                  <span className="text-5xl animate-bounce">📽️</span>
                  <h2 className="text-2xl font-black text-slate-300">Waiting for Auctioneer to Start...</h2>
                  <p className="text-slate-500 text-xs max-w-md">The screen will update automatically in real-time when the HPL Mega Auction starts.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1 min-h-0 my-4">
                  
                  {/* Left Column: Player Profile (lg:col-span-7) */}
                  <div className="lg:col-span-7 glass rounded-2xl p-5 border border-white/10 flex flex-col justify-between relative overflow-hidden">
                    
                    {/* Reveal background gradient based on buyer or bidding house */}
                    {activeHouseStyle && (
                      <div className={`absolute inset-0 opacity-10 pointer-events-none transition-colors duration-500 ${activeHouseStyle.bg}`} />
                    )}

                    {/* Sold Overlay Banner */}
                    {state.auctionStatus === 'sold' && (
                      <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center space-y-3 z-20">
                        <span className="text-6xl animate-bounce">🔨</span>
                        <h1 className="text-4xl font-black text-amber-400 tracking-wider text-glow-yellow">SOLD!</h1>
                        <p className="text-lg text-slate-200 text-center px-4">
                          {activePlayer.name} to{' '}
                          <span className="font-extrabold text-amber-300">{highestBidder?.name}</span>
                        </p>
                        <p className="text-3xl font-extrabold text-slate-100">{formatPrice(state.currentBid)}</p>
                        
                        {/* Next Player Loading Animation */}
                        <div className="flex flex-col items-center gap-1.5 pt-3">
                          <div className="w-6 h-6 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                          <span className="text-[10px] text-slate-400 font-semibold animate-pulse">Loading next player...</span>
                        </div>
                      </div>
                    )}

                    {/* Unsold Overlay Banner */}
                    {state.auctionStatus === 'unsold' && (
                      <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center space-y-3 z-20">
                        <span className="text-5xl">❌</span>
                        <h1 className="text-3xl font-black text-rose-500 tracking-wider">UNSOLD</h1>
                        <p className="text-sm text-slate-400">Moving to next registered student...</p>

                        {/* Next Player Loading Animation */}
                        <div className="flex flex-col items-center gap-1.5 pt-3">
                          <div className="w-6 h-6 border-3 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
                          <span className="text-[10px] text-slate-400 font-semibold animate-pulse">Loading next player...</span>
                        </div>
                      </div>
                    )}

                    {/* Player details */}
                    <div className="space-y-4">
                      <div className="flex gap-4 items-start">
                        <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-800 border border-white/10 shadow-lg relative shrink-0 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={activePlayer.photo_url} alt={activePlayer.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] bg-slate-900 border border-white/10 px-2 py-0.5 rounded text-amber-400 font-mono">
                            {activePlayer.roll_number}
                          </span>
                          <h2 className="text-xl font-extrabold text-white">{activePlayer.name}</h2>
                          <p className="text-slate-400 text-xs">{activePlayer.department} • {activePlayer.year}</p>
                          <p className="text-slate-400 text-[10px]">Room: {activePlayer.room_number}</p>
                        </div>
                      </div>

                      {/* Statistics Grid */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-900/50 p-3 rounded-lg border border-white/5">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">Preferred Sports</span>
                          <div className="flex flex-wrap gap-1">
                            {activePlayer.sports.map((sport, i) => (
                              <span key={i} className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                {sport}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="bg-slate-900/50 p-3 rounded-lg border border-white/5">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">Key Strengths</span>
                          <div className="flex flex-wrap gap-1">
                            {activePlayer.skills.map((skill, i) => (
                              <span key={i} className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Achievements */}
                      <div className="bg-slate-900/50 p-3 rounded-lg border border-white/5 space-y-1">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Notable Achievements</span>
                        <ul className="text-xs text-slate-300 space-y-0.5 pl-4 list-disc max-h-16 overflow-y-auto">
                          {activePlayer.achievements.map((ach, i) => (
                            <li key={i}>{ach}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Footer Specifications */}
                    <div className="flex justify-between items-center border-t border-white/5 pt-3 mt-3 text-[10px] text-slate-500 font-mono">
                      <span>PHYSICAL: {activePlayer.height} | {activePlayer.weight}</span>
                      <span>STARTING PRICE: ₹10 LAKHS</span>
                    </div>
                  </div>

                  {/* Right Column: Bid Details & Clock (lg:col-span-5) */}
                  <div className="lg:col-span-5 flex flex-col gap-4 min-h-0">
                    {/* Bidding State Card */}
                    <div className="glass rounded-2xl p-5 border border-white/10 flex-1 flex flex-col justify-between relative overflow-hidden">
                      <div className="space-y-3">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Active Bid State</span>
                        
                        <div className="space-y-0.5">
                          <span className="text-xs text-slate-400">Current Price</span>
                          <div className="text-3xl font-black text-amber-400 tracking-tight text-glow-yellow transition-all duration-300">
                            {formatPrice(state.currentBid)}
                          </div>
                        </div>

                        {highestBidder ? (
                          <div className={`p-3 rounded-xl border ${activeHouseStyle?.border} ${activeHouseStyle?.bg} flex items-center gap-2.5 transition-all duration-300`}>
                            <span className="text-3xl">{highestBidder.logo}</span>
                            <div>
                              <span className="text-[9px] text-slate-400 block">Highest Bidder</span>
                              <span className={`text-xs font-bold ${activeHouseStyle?.text}`}>{highestBidder.name}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl border border-white/5 bg-slate-900/50 flex items-center justify-center h-14 text-slate-500 text-xs">
                            No bids placed yet
                          </div>
                        )}
                      </div>

                      {/* Timer Clock */}
                      <div className="flex flex-col items-center py-2">
                        <div className="relative flex items-center justify-center">
                          <div className={`w-20 h-20 rounded-full border-3 flex flex-col items-center justify-center transition-all duration-300 ${
                            state.timerSeconds <= 3
                              ? 'border-rose-500 text-rose-500 animate-pulse bg-rose-500/5'
                              : 'border-amber-500 text-amber-400'
                          }`}>
                            <span className="text-2xl font-black font-mono">{state.timerSeconds}</span>
                            <span className="text-[8px] uppercase font-bold tracking-widest">Seconds</span>
                          </div>
                        </div>
                        {state.isPaused && (
                          <span className="text-[8px] text-slate-500 mt-1 font-mono uppercase">Timer Paused</span>
                        )}
                      </div>

                      {/* Bid Increments Rule Indicator */}
                      <div className="bg-slate-950/60 p-2 rounded-lg border border-white/5 text-center text-[10px] text-slate-400 shrink-0">
                        Next Bid: <span className="font-semibold text-slate-200">{formatPrice(state.currentBid === 0 ? 1000000 : state.currentBid)}</span>
                      </div>
                    </div>

                    {/* Bid Log Panel */}
                    <div className="glass rounded-2xl p-4 border border-white/10 h-40 flex flex-col min-h-0">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-2 shrink-0">Live Bidding Log</span>
                      
                      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                        {bidLogs.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-slate-600 text-[10px] font-mono">
                            Waiting for first bid...
                          </div>
                        ) : (
                          [...bidLogs].reverse().map((bid, i) => {
                            const house = getHouseDetails(bid.houseId);
                            const style = houseColors[bid.houseId] || { text: 'text-white' };
                            return (
                              <div key={bid.id} className="flex justify-between items-center py-1.5 px-2.5 bg-slate-900/50 rounded-lg border border-white/5 text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span>{house?.logo}</span>
                                  <span className={`font-semibold ${style.text}`}>{house?.name}</span>
                                </div>
                                <span className="font-mono font-extrabold text-amber-400">{formatPrice(bid.amount)}</span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                  </div>

                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
