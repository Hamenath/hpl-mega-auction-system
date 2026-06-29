'use client';

import React from 'react';
import { useAuction } from '../context/AuctionContext';
import Link from 'next/link';

export default function LandingPage() {
  const { houses, players } = useAuction();

  // Calculations for metrics
  const totalPlayersCount = players.length;
  const soldPlayersCount = players.filter(p => p.status === 'sold').length;
  const unsoldPlayersCount = players.filter(p => p.status === 'unsold').length;
  const availablePlayersCount = players.filter(p => p.status === 'available').length;

  const highestBid = players
    .filter(p => p.status === 'sold' && p.purchase_price !== null)
    .reduce((max, p) => (p.purchase_price! > max ? p.purchase_price! : max), 0);

  const highestBidPlayer = players.find(p => p.purchase_price === highestBid);

  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(price / 100000).toFixed(0)} Lakhs`;
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative text-center py-16 px-6 glass rounded-3xl overflow-hidden shadow-2xl border border-white/10">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-transparent to-blue-500/10 pointer-events-none" />
        <div className="relative space-y-6 max-w-3xl mx-auto">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 tracking-wider uppercase animate-pulse">
            Mega Auction 2026 is LIVE
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-100 via-amber-200 to-amber-500">
            HOSTEL PREMIER LEAGUE
          </h1>
          <p className="text-lg text-slate-300">
            Welcome to the official bidding arena of the HPL Mega Auction. Capable captains, calculated risk-taking, and elite sportsmen ready to change the tournament history.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link href="/projector" className="px-6 py-3 font-semibold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 rounded-xl transition-all duration-200 shadow-lg shadow-orange-500/20 transform hover:-translate-y-0.5">
              Launch Projector Screen
            </Link>
            <Link href="/captain" className="px-6 py-3 font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 rounded-xl transition-all duration-200 transform hover:-translate-y-0.5">
              Enter Captain Console
            </Link>
          </div>
        </div>
      </section>

      {/* Live Stats Ticker */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pool</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold">{totalPlayersCount}</span>
            <span className="text-xs text-slate-400">Players</span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-4 overflow-hidden">
            <div className="bg-amber-500 h-full" style={{ width: `${(soldPlayersCount / (totalPlayersCount || 1)) * 100}%` }} />
          </div>
        </div>
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sold Players</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-emerald-400">{soldPlayersCount}</span>
            <span className="text-xs text-slate-400">/ {totalPlayersCount}</span>
          </div>
          <p className="text-xs text-slate-400 mt-4">{availablePlayersCount} remaining in pool</p>
        </div>
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Unsold Players</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-rose-400">{unsoldPlayersCount}</span>
            <span className="text-xs text-slate-400">Players</span>
          </div>
          <p className="text-xs text-slate-400 mt-4">Can be re-introduced by Admin</p>
        </div>
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Highest Bid</span>
          <div className="flex flex-col mt-2">
            <span className="text-2xl font-extrabold text-amber-400">{highestBid > 0 ? formatPrice(highestBid) : '₹0'}</span>
            <span className="text-xs text-slate-300 truncate max-w-[180px]">
              {highestBidPlayer ? highestBidPlayer.name : 'No sales yet'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Record purchase</p>
        </div>
      </section>

      {/* House Profiles */}
      <section className="space-y-6">
        <h2 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
          <span>🛡️</span> HPL Franchises
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {houses.map((house) => {
            const roster = players.filter(p => p.purchased_by === house.id);
            const borderColors: Record<string, string> = {
              red: 'hover:border-red-500/50',
              blue: 'hover:border-blue-500/50',
              green: 'hover:border-green-500/50',
              yellow: 'hover:border-yellow-500/50'
            };
            const textColors: Record<string, string> = {
              red: 'text-red-400',
              blue: 'text-blue-400',
              green: 'text-green-400',
              yellow: 'text-yellow-400'
            };

            return (
              <div key={house.id} className={`glass-card p-6 rounded-2xl border border-white/5 relative overflow-hidden group ${borderColors[house.id] || ''}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-4xl">{house.logo}</span>
                    <h3 className="text-lg font-bold mt-2">{house.name}</h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-400 bg-slate-900 px-2 py-1 rounded">
                    Roster: {roster.length}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Captain</span>
                    <span className="font-semibold text-slate-200">{house.captain}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Vice Capt</span>
                    <span className="font-semibold text-slate-300">{house.vice_captain}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/5 pt-2 mt-2">
                    <span className="text-slate-400">Budget Left</span>
                    <span className={`font-extrabold ${textColors[house.id] || 'text-slate-200'}`}>
                      {formatPrice(house.remaining_budget)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rules & Schedule */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass p-8 rounded-3xl space-y-6">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <span>📜</span> Bidding Engine Rules
          </h2>
          <ul className="space-y-4 text-slate-300 text-sm">
            <li className="flex items-start gap-3">
              <span className="text-amber-500 font-bold">01.</span>
              <div>
                <strong className="text-slate-100">Base starting price:</strong> Every player enters the pool at a base starting bid of <strong className="text-amber-400">₹10 Lakhs</strong>.
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-amber-500 font-bold">02.</span>
              <div>
                <strong className="text-slate-100">Bidding increments:</strong> Increments automatically grow relative to the active price level:
                <ul className="list-disc list-inside mt-2 space-y-1 pl-2 text-slate-400">
                  <li>₹10L – ₹90L: ₹10 Lakhs increments</li>
                  <li>₹1Cr – ₹4.5Cr: ₹50 Lakhs increments</li>
                  <li>₹5Cr – ₹9Cr: ₹1 Crore increments</li>
                  <li>₹10Cr+: ₹2 Crores increments</li>
                </ul>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-amber-500 font-bold">03.</span>
              <div>
                <strong className="text-slate-100">Timer logic:</strong> Each bid resets the active clock to <strong className="text-amber-400">30 seconds</strong>. Hammer-striking can be completed by the auctioneer at any stage if no new bids are placed before 0s.
              </div>
            </li>
          </ul>
        </div>

        <div className="glass p-8 rounded-3xl space-y-6">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <span>📅</span> HPL Season Matches
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 font-semibold">
                  <th className="pb-3">Fixture</th>
                  <th className="pb-3">Teams</th>
                  <th className="pb-3">Time / Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                <tr>
                  <td className="py-3 font-semibold text-slate-200">Match 1</td>
                  <td className="py-3">Red Dragons vs Blue Hawks</td>
                  <td className="py-3 text-amber-500 font-medium">Tomorrow, 6:00 PM</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-slate-200">Match 2</td>
                  <td className="py-3">Green Titans vs Yellow Sparks</td>
                  <td className="py-3">July 1, 6:00 PM</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-slate-200">Match 3</td>
                  <td className="py-3">Blue Hawks vs Yellow Sparks</td>
                  <td className="py-3">July 2, 8:00 PM</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-slate-200">Match 4</td>
                  <td className="py-3">Red Dragons vs Green Titans</td>
                  <td className="py-3">July 3, 6:00 PM</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
