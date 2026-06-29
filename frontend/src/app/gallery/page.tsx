'use client';

import React, { useState } from 'react';
import { useAuction } from '../../context/AuctionContext';

export default function GalleryPage() {
  const { players, houses } = useAuction();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'sold' | 'unsold'>('all');
  const [sportFilter, setSportFilter] = useState('all');

  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(price / 100000).toFixed(0)} Lakhs`;
  };

  // Get all unique sports for filter dropdown
  const allSports = Array.from(
    new Set(players.flatMap(p => p.sports))
  );

  // Filter logic
  const filteredPlayers = players.filter((player) => {
    const matchesSearch = player.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          player.roll_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' ? true : player.status === statusFilter;
    const matchesSport = sportFilter === 'all' ? true : player.sports.includes(sportFilter);
    return matchesSearch && matchesStatus && matchesSport;
  });

  const getHouseName = (houseId: string | null) => {
    if (!houseId) return '';
    return houses.find(h => h.id === houseId)?.name || '';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Available</span>;
      case 'sold':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">Sold</span>;
      case 'unsold':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-white/5">Unsold</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
          <span>🖼️</span> HPL Player Gallery
        </h1>
        <p className="text-slate-400 text-sm mt-1">Browse and filter the complete athlete registration database.</p>
      </div>

      {/* Filter Toolbar */}
      <div className="glass p-6 rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="text-xs text-slate-400 block mb-1">Search Player</label>
          <input
            type="text"
            placeholder="Name or Roll Number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-xs text-slate-400 block mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="sold">Sold</option>
            <option value="unsold">Unsold</option>
          </select>
        </div>

        <div>
          <label className="text-xs text-slate-400 block mb-1">Sport Category</label>
          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Sports</option>
            {allSports.map((sport, i) => (
              <option key={i} value={sport}>{sport}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Players Cards Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="text-center py-20 text-slate-500 font-mono text-sm">
          No players match the chosen filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlayers.map((player) => (
            <div key={player.id} className="glass-card p-6 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between space-y-4">
              <div className="flex gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-800 border border-white/10 flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={player.photo_url} alt={player.name} className="w-full h-full object-cover" />
                </div>
                <div className="space-y-1 truncate">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono bg-slate-900 px-2 py-0.5 rounded text-slate-300">
                      {player.roll_number}
                    </span>
                    {getStatusBadge(player.status)}
                  </div>
                  <h3 className="text-lg font-bold text-white truncate">{player.name}</h3>
                  <p className="text-xs text-slate-400">{player.department} • {player.year}</p>
                </div>
              </div>

              {/* Sports / Skills */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Skills</span>
                <div className="flex flex-wrap gap-1.5">
                  {player.skills.map((skill, i) => (
                    <span key={i} className="text-[10px] bg-slate-900 text-slate-300 border border-white/5 px-2 py-0.5 rounded">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bidding Summary */}
              {player.status === 'sold' && player.purchase_price && (
                <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-xs flex justify-between items-center">
                  <div>
                    <span className="text-slate-400 block">Acquired By</span>
                    <span className="font-bold text-amber-300">{getHouseName(player.purchased_by)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Sold Price</span>
                    <span className="font-bold text-white">{formatPrice(player.purchase_price)}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
