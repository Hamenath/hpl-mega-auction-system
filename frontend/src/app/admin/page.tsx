'use client';

import React, { useState } from 'react';
import { useAuction } from '../../context/AuctionContext';

export default function AdminPanel() {
  const {
    state,
    players,
    houses,
    startAutoAuction,
    stopAutoAuction,
    resetAuction,
    connected
  } = useAuction();

  // Certificate inputs
  const [recipientName, setRecipientName] = useState('');
  const [certType, setCertType] = useState<'winner' | 'runner' | 'volunteer' | 'organizer'>('winner');
  const [downloadingCert, setDownloadingCert] = useState(false);

  const activePlayer = players.find(p => p.id === state.activePlayerId);
  const availablePlayers = players.filter(p => p.status === 'available');
  const soldPlayers = players.filter(p => p.status === 'sold');
  const unsoldPlayers = players.filter(p => p.status === 'unsold');

  const formatPrice = (price: number) => {
    if (price === 0) return '₹0';
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(price / 100000).toFixed(0)} Lakhs`;
  };

  const handleGenerateCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName) return;
    setDownloadingCert(true);

    try {
      const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';
      const response = await fetch(`${BACKEND_URL}/api/certificates/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: certType,
          recipientName
        })
      });

      if (!response.ok) throw new Error('Failed to generate PDF');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `HPL_Certificate_${recipientName.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDownloadingCert(false);
    }
  };

  // Helper function to download plain text or CSV content from client
  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  // 1. Generate Auction Report
  const handleExportAuctionReport = () => {
    const totalSpent = soldPlayers.reduce((sum, p) => sum + (p.purchase_price || 0), 0);
    const mostExp = [...soldPlayers].sort((a, b) => (b.purchase_price || 0) - (a.purchase_price || 0))[0];

    const content = `================================================================================
                           HPL MEGA AUCTION 2026 OFFICIAL REPORT
================================================================================
Generated on: ${new Date().toLocaleString()}
Connection Status: ${connected ? 'ONLINE' : 'OFFLINE'}
--------------------------------------------------------------------------------
SUMMARY METRICS:
Total Registered Pool:   ${players.length} Students
Total Players Sold:      ${soldPlayers.length}
Total Players Unsold:    ${unsoldPlayers.length}
Total Allocation Spent:  ${formatPrice(totalSpent)}

MOST EXPENSIVE PURCHASE:
${mostExp ? `${mostExp.name} (${mostExp.roll_number}) - Sold to ${houses.find(h => h.id === mostExp.purchased_by)?.name} for ${formatPrice(mostExp.purchase_price || 0)}` : 'None'}

FRANCHISE SUMMARY:
${houses.map(h => {
  const roster = players.filter(p => p.purchased_by === h.id);
  const spent = h.budget - h.remaining_budget;
  return `- ${h.name} ${h.logo} : Acquired ${roster.length} players | Budget Left: ${formatPrice(h.remaining_budget)} | Total Spent: ${formatPrice(spent)}`;
}).join('\n')}
================================================================================`;

    downloadFile(content, 'HPL_Auction_Report.txt', 'text/plain');
  };

  // 2. Generate Player Allocation List (CSV)
  const handleExportAllocationList = () => {
    let csv = 'Name,Roll Number,Department,Year,Status,Allocated House,Price\n';
    players.forEach(p => {
      const houseName = p.purchased_by ? houses.find(h => h.id === p.purchased_by)?.name : 'Unallocated';
      const priceVal = p.purchase_price || 0;
      csv += `"${p.name}","${p.roll_number}","${p.department}","${p.year}","${p.status}","${houseName}",${priceVal}\n`;
    });
    downloadFile(csv, 'HPL_Player_Allocation_List.csv', 'text/csv');
  };

  // 3. Generate House Roster
  const handleExportHouseRoster = () => {
    let content = `================================================================================
                           HPL 2026 FRANCHISE ROSTERS
================================================================================\n\n`;

    houses.forEach(h => {
      const roster = players.filter(p => p.purchased_by === h.id);
      content += `FRANCHISE: ${h.name.toUpperCase()} ${h.logo}
Captain: ${h.captain} | Vice Captain: ${h.vice_captain}
Remaining Budget: ${formatPrice(h.remaining_budget)}
Total Roster Count: ${roster.length}

SQUAD MEMBERS:
--------------------------------------------------------------------------------
${roster.length === 0 ? 'No players acquired.' : roster.map((p, i) => `${i + 1}. ${p.name.padEnd(28)} (${p.roll_number}) - ${p.department} - ${formatPrice(p.purchase_price || 0)}`).join('\n')}
--------------------------------------------------------------------------------\n\n`;
    });

    downloadFile(content, 'HPL_Franchise_Rosters.txt', 'text/plain');
  };

  // 4. Generate Budget Summary
  const handleExportBudgetSummary = () => {
    let content = `HPL MEGA AUCTION 2026 - FRANCHISE BUDGET SUMMARY
================================================================================\n`;
    let grandTotalSpent = 0;

    houses.forEach(h => {
      const roster = players.filter(p => p.purchased_by === h.id);
      const spent = h.budget - h.remaining_budget;
      grandTotalSpent += spent;
      const avg = roster.length > 0 ? spent / roster.length : 0;
      content += `Franchise: ${h.name} ${h.logo}
- Starting Budget:  ${formatPrice(h.budget)}
- Spent Budget:     ${formatPrice(spent)}
- Remaining Budget: ${formatPrice(h.remaining_budget)}
- Squad Size:       ${roster.length} players
- Avg Player Cost:  ${formatPrice(avg)}
--------------------------------------------------------------------------------\n`;
    });

    content += `GRAND TOTAL SPENT ACROSS ALL FRANCHISES: ${formatPrice(grandTotalSpent)}
================================================================================`;

    downloadFile(content, 'HPL_Budget_Summary.txt', 'text/plain');
  };

  // Find most expensive player
  const highestBid = soldPlayers.reduce((max, p) => (p.purchase_price! > max ? p.purchase_price! : max), 0);
  const highestBidPlayer = players.find(p => p.purchase_price === highestBid && p.status === 'sold');

  // House Rankings: Rank by points/wins or simply squad size and remaining budget as a score.
  const rankedHouses = [...houses].sort((a, b) => b.points - a.points);

  // Render Completion Screen if Completed
  if ((state.auctionStatus as string) === 'completed') {
    return (
      <div className="space-y-8">
        <div className="glass rounded-3xl p-8 border border-amber-500/20 text-center space-y-6">
          <span className="text-8xl block animate-bounce">🏆</span>
          <h1 className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-linear-to-r from-amber-400 via-amber-200 to-amber-500 text-glow-yellow">
            HPL MEGA AUCTION COMPLETED
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            All registered students have been processed. Roster budgets have been deducted, and the team rosters are now finalized.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={handleExportAuctionReport}
              className="px-6 py-3 font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-all"
            >
              📄 Download Auction Report
            </button>
            <button
              onClick={handleExportAllocationList}
              className="px-6 py-3 font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all border border-white/5"
            >
              📊 Export Allocation CSV
            </button>
            <button
              onClick={handleExportHouseRoster}
              className="px-6 py-3 font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all border border-white/5"
            >
              📋 Download Squad Rosters
            </button>
            <button
              onClick={handleExportBudgetSummary}
              className="px-6 py-3 font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all border border-white/5"
            >
              💰 Download Budget Summary
            </button>
          </div>
        </div>

        {/* Statistics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="glass-card p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Total Players Sold</span>
            <div className="text-4xl font-black mt-2 text-emerald-400">{soldPlayers.length}</div>
          </div>
          <div className="glass-card p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Unsold Players</span>
            <div className="text-4xl font-black mt-2 text-rose-400">{unsoldPlayers.length}</div>
          </div>
          <div className="glass-card p-6 rounded-2xl lg:col-span-2">
            <span className="text-xs text-slate-400 uppercase font-semibold">Most Expensive Player</span>
            <div className="text-xl font-bold mt-2 text-amber-400 truncate">
              {highestBidPlayer ? `${highestBidPlayer.name} (${formatPrice(highestBid)})` : 'None'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {highestBidPlayer && `Acquired by ${houses.find(h => h.id === highestBidPlayer.purchased_by)?.name}`}
            </p>
          </div>
        </div>

        {/* House Rankings & Squad lists */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Rankings Card */}
          <div className="lg:col-span-4 glass rounded-3xl p-6 border border-white/10 space-y-4">
            <h2 className="text-xl font-extrabold flex items-center gap-2 text-white">
              <span>📊</span> Franchise Rankings
            </h2>
            <div className="space-y-4">
              {rankedHouses.map((house, idx) => {
                const roster = players.filter(p => p.purchased_by === house.id);
                return (
                  <div key={house.id} className="flex justify-between items-center p-3.5 bg-slate-900/50 rounded-xl border border-white/5">
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-black text-slate-400">#{idx + 1}</span>
                      <span className="text-2xl">{house.logo}</span>
                      <div>
                        <span className="font-semibold text-slate-200 block">{house.name}</span>
                        <span className="text-[10px] text-slate-400 block">Squad: {roster.length} Players</span>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-slate-300 font-extrabold">{formatPrice(house.remaining_budget)} Left</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* squad rosters list */}
          <div className="lg:col-span-8 glass rounded-3xl p-6 border border-white/10 space-y-4">
            <h2 className="text-xl font-extrabold flex items-center gap-2 text-white">
              <span>📋</span> Franchise Squad Rosters
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2">
              {houses.map(house => {
                const roster = players.filter(p => p.purchased_by === house.id);
                return (
                  <div key={house.id} className="p-4 bg-slate-900/60 rounded-2xl border border-white/5 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{house.logo}</span>
                        <span className="font-bold text-slate-200">{house.name}</span>
                      </div>
                      <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">Roster: {roster.length}</span>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {roster.length === 0 ? (
                        <div className="text-xs text-slate-500 italic">No players acquired.</div>
                      ) : (
                        roster.map(p => (
                          <div key={p.id} className="flex justify-between items-center text-xs">
                            <span className="text-slate-300 truncate max-w-[120px]">{p.name}</span>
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

        {/* Certificate Generator Panel */}
        <div className="glass rounded-3xl p-6 border border-white/10 max-w-2xl mx-auto space-y-4">
          <h2 className="text-xl font-extrabold">Generate HPL Certificates</h2>
          <form onSubmit={handleGenerateCertificate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 block">Recipient Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Aarav Mehta"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-200 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400 block">Template Type</label>
              <select
                value={certType}
                onChange={(e: any) => setCertType(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-200 focus:outline-none"
              >
                <option value="winner">Winner (Champion House)</option>
                <option value="runner">Runner-up House</option>
                <option value="volunteer">Volunteer Appreciation</option>
                <option value="organizer">Organizer Appreciation</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={downloadingCert}
              className="md:col-span-2 w-full bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 py-2.5 rounded-xl text-xs font-semibold disabled:bg-slate-800 disabled:text-slate-500 transition-all"
            >
              {downloadingCert ? 'Generating Certificate...' : 'Download Certificate PDF'}
            </button>
          </form>
        </div>

        {/* Danger reset option */}
        <div className="glass rounded-3xl p-6 border border-rose-500/20 max-w-md mx-auto text-center space-y-4">
          <h2 className="text-lg font-bold text-rose-400">Danger Zone</h2>
          <p className="text-xs text-slate-400">Reset the auction to clear all squad rosters and budget lists and start again.</p>
          <button
            onClick={() => {
              if (confirm('Are you absolutely sure you want to reset? This clears everything.')) {
                resetAuction();
              }
            }}
            className="px-6 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all"
          >
            Reset Board & Start Fresh
          </button>
        </div>
      </div>
    );
  }

  // Active Bidding/Idle state Panel
  return (
    <div className="space-y-8">
      {!connected && (
        <div className="bg-rose-500/10 text-rose-400 border border-rose-500/20 p-3 rounded-lg text-center text-sm font-semibold animate-pulse">
          Connection lost. Live websocket feed disconnected.
        </div>
      )}

      {/* Control Console */}
      <div className="max-w-4xl mx-auto glass rounded-3xl p-8 border border-white/10 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex justify-center items-center gap-3">
            <span>⚙️</span> HPL Mega Auction Admin Control Room
          </h1>
          <p className="text-sm text-slate-400">
            Control the fully automated bidding workflow. Press START to load players sequentially and run the auction automatically.
          </p>
        </div>

        {/* Status Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 space-y-1">
            <span className="text-xs text-slate-400">Bidding State</span>
            <div className="font-bold text-slate-200 capitalize border-amber-500">
              {state.auctionStatus === 'idle' ? 'Idle / Ready' : state.auctionStatus}
            </div>
          </div>
          <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 space-y-1">
            <span className="text-xs text-slate-400">Current Player</span>
            <div className="font-bold truncate text-amber-400">
              {activePlayer ? activePlayer.name : 'None on Board'}
            </div>
          </div>
          <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 space-y-1">
            <span className="text-xs text-slate-400">Remaining Pool</span>
            <div className="font-bold text-slate-200">
              {availablePlayers.length} / {players.length} Players
            </div>
          </div>
        </div>

        {/* Admin Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={startAutoAuction}
            disabled={!state.isPaused || (state.auctionStatus as string) === 'completed'}
            className="w-full py-5 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-lg uppercase tracking-wider rounded-2xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            🚀 START HPL MEGA AUCTION
          </button>
          <button
            onClick={stopAutoAuction}
            disabled={state.isPaused || (state.auctionStatus as string) === 'completed'}
            className="w-full py-5 bg-linear-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-extrabold text-lg uppercase tracking-wider rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            🛑 STOP HPL MEGA AUCTION
          </button>
        </div>

        <div className="flex flex-wrap gap-4 justify-between pt-6 border-t border-white/5">
          <button
            onClick={() => {
              if (confirm('Are you absolutely sure you want to reset the entire HPL Mega Auction?')) {
                resetAuction();
              }
            }}
            className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-rose-400 border border-rose-500/20 font-bold rounded-xl text-sm transition-all"
          >
            🔄 RESET AUCTION BOARD
          </button>
          <button
            onClick={handleExportAuctionReport}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-md shadow-amber-500/10"
          >
            📤 EXPORT RESULTS REPORT
          </button>
        </div>
      </div>

      {/* Progress status card list */}
      <div className="max-w-4xl mx-auto glass rounded-3xl p-6 border border-white/10 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <span>📋</span> Players Processing List ({availablePlayers.length} Available)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2">
          {players.map((player) => (
            <div
              key={player.id}
              className={`p-3 bg-slate-900/60 rounded-xl border flex items-center justify-between gap-4 ${
                player.id === state.activePlayerId ? 'border-amber-500' : 'border-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={player.photo_url} alt={player.name} className="w-10 h-10 rounded-full object-cover" />
                <div>
                  <div className="text-sm font-semibold text-slate-200">
                    {player.name}
                    {player.id === state.activePlayerId && (
                      <span className="ml-2 text-[10px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded">ACTIVE</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">{player.roll_number} • {player.year}</div>
                </div>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded font-bold uppercase ${
                player.status === 'sold' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                player.status === 'unsold' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                'bg-slate-800 text-slate-400'
              }`}>
                {player.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
