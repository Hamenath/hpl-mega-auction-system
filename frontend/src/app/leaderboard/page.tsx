'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useAuction } from '../../context/AuctionContext';
import type { Player, House } from '../../context/AuctionContext';

/* ─── helpers ─────────────────────────────────────────────────── */
const fmt = (price: number) => {
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(0)} L`;
  return `₹${price}`;
};

const fmtTime = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const RANK_META: Record<number, { medal: string; rowCls: string; rankCls: string }> = {
  0: { medal: '🥇', rowCls: 'bg-amber-500/10 border-l-4 border-amber-400', rankCls: 'text-amber-400 font-black text-xl' },
  1: { medal: '🥈', rowCls: 'bg-slate-400/10 border-l-4 border-slate-400', rankCls: 'text-slate-300 font-black text-xl' },
  2: { medal: '🥉', rowCls: 'bg-orange-700/10 border-l-4 border-orange-700', rankCls: 'text-orange-400 font-black text-xl' },
};

const HOUSE_COLORS: Record<string, { bar: string; pill: string; text: string }> = {
  red:    { bar: 'bg-red-500',    pill: 'bg-red-500/20 text-red-300 border-red-500/40',    text: 'text-red-400' },
  blue:   { bar: 'bg-blue-500',   pill: 'bg-blue-500/20 text-blue-300 border-blue-500/40',   text: 'text-blue-400' },
  green:  { bar: 'bg-green-500',  pill: 'bg-green-500/20 text-green-300 border-green-500/40',  text: 'text-green-400' },
  yellow: { bar: 'bg-amber-500',  pill: 'bg-amber-500/20 text-amber-300 border-amber-500/40',  text: 'text-amber-400' },
};

/* ─── PDF/Excel export (no external deps, pure browser APIs) ─── */
function exportToCSV(rows: Player[], houses: House[]) {
  const header = ['Rank','Name','Roll No','Department','Year','House','Captain','Price','Sold At'];
  const data = rows.map((p, i) => {
    const h = houses.find(h => h.id === p.purchased_by);
    return [
      i + 1, p.name, p.roll_number, p.department, p.year,
      h?.name ?? '—', h?.captain ?? '—',
      p.purchase_price ?? 0,
      fmtTime(p.sold_at ?? null)
    ].join(',');
  });
  const csv = [header.join(','), ...data].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url;
  a.download = 'hpl_highest_purchased.csv'; a.click();
  URL.revokeObjectURL(url);
}

function exportToPDF(rows: Player[], houses: House[]) {
  let html = `<html><head><title>HPL Auction – Highest Purchased Players</title>
  <style>
    body{font-family:sans-serif;padding:24px;color:#1e293b}
    h1{font-size:22px;margin-bottom:16px}
    table{border-collapse:collapse;width:100%;font-size:12px}
    th{background:#1e293b;color:#f8fafc;padding:8px 10px;text-align:left}
    td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
    tr:nth-child(even)td{background:#f8fafc}
    .gold{background:#fef3c7!important} .silver{background:#f1f5f9!important} .bronze{background:#fef9ec!important}
  </style></head><body>
  <h1>🏆 HPL Mega Auction 2026 – Top Purchased Players</h1>
  <table><thead><tr>
    <th>Rank</th><th>Name</th><th>Roll No</th><th>Dept</th><th>Year</th>
    <th>House</th><th>Captain</th><th>Price</th><th>Sold At</th>
  </tr></thead><tbody>`;
  rows.forEach((p, i) => {
    const h = houses.find(h => h.id === p.purchased_by);
    const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
    html += `<tr class="${cls}"><td>${i+1}</td><td>${p.name}</td><td>${p.roll_number}</td>
      <td>${p.department}</td><td>${p.year}</td><td>${h?.name??'—'}</td>
      <td>${h?.captain??'—'}</td><td>${fmt(p.purchase_price??0)}</td>
      <td>${fmtTime(p.sold_at??null)}</td></tr>`;
  });
  html += '</tbody></table></body></html>';
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.print();
}

/* ─── StatCard ───────────────────────────────────────────────── */
function StatCard({ icon, label, value, sub, accent = 'text-amber-400' }: {
  icon: string; label: string; value: string; sub?: string; accent?: string;
}) {
  return (
    <div className="glass rounded-2xl p-5 border border-white/10 flex flex-col gap-1 hover:border-white/20 transition-all">
      <span className="text-2xl">{icon}</span>
      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{label}</span>
      <span className={`text-xl font-black ${accent} truncate`}>{value}</span>
      {sub && <span className="text-[10px] text-slate-500 truncate">{sub}</span>}
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function LeaderboardPage() {
  const { houses, players } = useAuction();

  /* --- filters --- */
  const [search, setSearch] = useState('');
  const [filterHouse, setFilterHouse] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterDept, setFilterDept] = useState('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  /* --- newly sold highlight tracking --- */
  const [newlyHighlighted, setNewlyHighlighted] = useState<Set<string>>(new Set());
  const prevSoldIdsRef = useRef<Set<string>>(new Set());

  /* --- derived sold players sorted by price desc, then sold_at asc --- */
  const soldPlayers = useMemo(() => {
    return players
      .filter(p => p.status === 'sold' && p.purchase_price !== null)
      .sort((a, b) => {
        const priceDiff = (b.purchase_price ?? 0) - (a.purchase_price ?? 0);
        if (priceDiff !== 0) return priceDiff;
        // same price – sold first wins
        const aTime = a.sold_at ? new Date(a.sold_at).getTime() : 0;
        const bTime = b.sold_at ? new Date(b.sold_at).getTime() : 0;
        return aTime - bTime;
      });
  }, [players]);

  /* --- detect newly sold players and highlight for 3s --- */
  useEffect(() => {
    const currentIds = new Set(soldPlayers.map(p => p.id));
    const incoming = new Set<string>();
    currentIds.forEach(id => {
      if (!prevSoldIdsRef.current.has(id)) incoming.add(id);
    });
    if (incoming.size > 0) {
      setNewlyHighlighted(prev => new Set([...prev, ...incoming]));
      const timer = setTimeout(() => {
        setNewlyHighlighted(prev => {
          const next = new Set(prev);
          incoming.forEach(id => next.delete(id));
          return next;
        });
      }, 3000);
      prevSoldIdsRef.current = currentIds;
      return () => clearTimeout(timer);
    }
    prevSoldIdsRef.current = currentIds;
  }, [soldPlayers]);

  /* --- unique filter options --- */
  const years = useMemo(() => [...new Set(soldPlayers.map(p => p.year))].sort(), [soldPlayers]);
  const depts = useMemo(() => [...new Set(soldPlayers.map(p => p.department))].sort(), [soldPlayers]);

  /* --- filtered + paginated --- */
  const filtered = useMemo(() => {
    return soldPlayers.filter(p => {
      const q = search.toLowerCase();
      const matchSearch = !q || p.name.toLowerCase().includes(q) || p.roll_number.toLowerCase().includes(q);
      const matchHouse = filterHouse === 'all' || p.purchased_by === filterHouse;
      const matchYear = filterYear === 'all' || p.year === filterYear;
      const matchDept = filterDept === 'all' || p.department === filterDept;
      return matchSearch && matchHouse && matchYear && matchDept;
    });
  }, [soldPlayers, search, filterHouse, filterYear, filterDept]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [search, filterHouse, filterYear, filterDept]);

  /* --- stats --- */
  const mostExpensive = soldPlayers[0] ?? null;
  const avgPrice = soldPlayers.length > 0
    ? soldPlayers.reduce((s, p) => s + (p.purchase_price ?? 0), 0) / soldPlayers.length
    : 0;

  const houseSpend = useMemo(() => {
    return houses.map(h => ({
      ...h,
      spent: h.budget - h.remaining_budget,
      roster: players.filter(p => p.purchased_by === h.id && p.status === 'sold').length,
    })).sort((a, b) => b.spent - a.spent);
  }, [houses, players]);

  const highestSpending = houseSpend[0] ?? null;
  const lowestSpending = houseSpend[houseSpend.length - 1] ?? null;

  /* --- house standings --- */
  const sortedHouses = useMemo(() =>
    [...houses].sort((a, b) => b.points !== a.points ? b.points - a.points : b.wins - a.wins),
    [houses]
  );

  const rankLabels = ['🥇', '🥈', '🥉', '4️⃣'];

  return (
    <div className="space-y-10">

      {/* ── Page Header ──────────────────────────────────────── */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
          <span>📊</span> Leaderboards &amp; Franchise Standings
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Real-time statistics — updates automatically on every SOLD event.
        </p>
      </div>

      {/* ── Stats Cards ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          icon="💎"
          label="Most Expensive"
          value={mostExpensive ? fmt(mostExpensive.purchase_price ?? 0) : '—'}
          sub={mostExpensive?.name}
          accent="text-amber-400"
        />
        <StatCard
          icon="📈"
          label="Avg Purchase Price"
          value={soldPlayers.length > 0 ? fmt(Math.round(avgPrice)) : '—'}
          accent="text-emerald-400"
        />
        <StatCard
          icon="✅"
          label="Players Sold"
          value={String(soldPlayers.length)}
          sub={`of ${players.length} total`}
          accent="text-sky-400"
        />
        <StatCard
          icon="🔥"
          label="Highest Spending"
          value={highestSpending ? fmt(highestSpending.spent) : '—'}
          sub={highestSpending ? `${highestSpending.logo} ${highestSpending.name}` : undefined}
          accent="text-rose-400"
        />
        <StatCard
          icon="💰"
          label="Lowest Spending"
          value={lowestSpending ? fmt(lowestSpending.spent) : '—'}
          sub={lowestSpending ? `${lowestSpending.logo} ${lowestSpending.name}` : undefined}
          accent="text-purple-400"
        />
        <div className="glass rounded-2xl p-5 border border-white/10 col-span-2 md:col-span-1 hover:border-white/20 transition-all">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block mb-2">Remaining Budgets</span>
          <div className="space-y-1.5">
            {houses.map(h => (
              <div key={h.id} className="flex justify-between text-xs items-center">
                <span className="flex items-center gap-1"><span>{h.logo}</span><span className="text-slate-300">{h.name}</span></span>
                <span className={`font-mono font-bold ${HOUSE_COLORS[h.id]?.text ?? 'text-white'}`}>{fmt(h.remaining_budget)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Budget & Roster Charts ─────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass rounded-3xl p-6 border border-white/10 space-y-5">
          <h3 className="text-lg font-bold text-slate-200">Budget Utilization</h3>
          <div className="space-y-4">
            {houses.map(h => {
              const spent = h.budget - h.remaining_budget;
              const pct = Math.min((spent / h.budget) * 100, 100);
              return (
                <div key={h.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300">
                    <span className="flex items-center gap-1.5"><span>{h.logo}</span><span>{h.name}</span></span>
                    <span>{fmt(spent)} spent ({pct.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 ${HOUSE_COLORS[h.id]?.bar ?? 'bg-slate-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass rounded-3xl p-6 border border-white/10 space-y-5">
          <h3 className="text-lg font-bold text-slate-200">Roster Capacity</h3>
          <div className="space-y-4">
            {houses.map(h => {
              const count = players.filter(p => p.purchased_by === h.id).length;
              const maxTarget = 8;
              const pct = Math.min((count / maxTarget) * 100, 100);
              return (
                <div key={h.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300">
                    <span className="flex items-center gap-1.5"><span>{h.logo}</span><span>{h.name}</span></span>
                    <span>{count} / {maxTarget} Players</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 ${HOUSE_COLORS[h.id]?.bar ?? 'bg-slate-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Tournament Standings ──────────────────────────── */}
      <div className="glass rounded-3xl border border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center gap-2">
          <span className="text-lg">🏆</span>
          <h3 className="text-lg font-bold text-slate-200">Official Tournament Standings</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-900/40 text-slate-400 font-semibold border-b border-white/5">
                <th className="px-6 py-3.5">Rank</th>
                <th className="px-6 py-3.5">Franchise</th>
                <th className="px-6 py-3.5">Captain</th>
                <th className="px-6 py-3.5 text-center">Played</th>
                <th className="px-6 py-3.5 text-center text-emerald-400">Wins</th>
                <th className="px-6 py-3.5 text-center text-rose-400">Losses</th>
                <th className="px-6 py-3.5 text-center text-amber-400">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {sortedHouses.map((house, idx) => (
                <tr key={house.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-100">
                    <span className="text-lg">{rankLabels[idx] ?? `#${idx + 1}`}</span>
                  </td>
                  <td className="px-6 py-4 font-bold text-white">
                    <span className="flex items-center gap-2">
                      <span>{house.logo}</span><span>{house.name}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-300">{house.captain}</td>
                  <td className="px-6 py-4 text-center font-mono">{house.wins + house.losses}</td>
                  <td className="px-6 py-4 text-center font-mono font-bold text-emerald-400">{house.wins}</td>
                  <td className="px-6 py-4 text-center font-mono font-bold text-rose-400">{house.losses}</td>
                  <td className="px-6 py-4 text-center font-mono font-extrabold text-amber-400 text-lg">{house.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Highest Purchased Players ─────────────────────── */}
      <div className="glass rounded-3xl border border-white/10 overflow-hidden">

        {/* Header */}
        <div className="px-6 py-5 border-b border-white/5 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">💎</span>
            <div>
              <h3 className="text-xl font-extrabold text-white">Highest Purchased Players</h3>
              <p className="text-slate-400 text-xs mt-0.5">
                Live — {soldPlayers.length} player{soldPlayers.length !== 1 ? 's' : ''} sold · updates on every SOLD event
              </p>
            </div>
          </div>
          {/* Export buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => exportToCSV(filtered, houses)}
              disabled={filtered.length === 0}
              className="text-xs px-3 py-2 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-semibold"
            >
              ⬇ Export CSV
            </button>
            <button
              onClick={() => exportToPDF(filtered, houses)}
              disabled={filtered.length === 0}
              className="text-xs px-3 py-2 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-semibold"
            >
              🖨 Export PDF
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 py-4 border-b border-white/5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input
              type="text"
              placeholder="Search name or roll no…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-900/60 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50 transition-colors"
            />
          </div>

          {/* House filter */}
          <select
            value={filterHouse}
            onChange={e => setFilterHouse(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-900/60 border border-white/10 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500/50 transition-colors"
          >
            <option value="all">All Houses</option>
            {houses.map(h => <option key={h.id} value={h.id}>{h.logo} {h.name}</option>)}
          </select>

          {/* Year filter */}
          <select
            value={filterYear}
            onChange={e => setFilterYear(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-900/60 border border-white/10 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500/50 transition-colors"
          >
            <option value="all">All Years</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>

          {/* Department filter */}
          <select
            value={filterDept}
            onChange={e => setFilterDept(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-900/60 border border-white/10 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500/50 transition-colors"
          >
            <option value="all">All Departments</option>
            {depts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
              <span className="text-5xl">{soldPlayers.length === 0 ? '⏳' : '🔍'}</span>
              <h4 className="text-lg font-bold text-slate-400">
                {soldPlayers.length === 0 ? 'Waiting for first SOLD event…' : 'No players match your filters'}
              </h4>
              <p className="text-slate-500 text-sm max-w-xs">
                {soldPlayers.length === 0
                  ? 'This table updates automatically in real-time.'
                  : 'Try clearing some filters to see results.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-900/60 text-slate-400 font-semibold border-b border-white/5">
                  <th className="px-5 py-4">Rank</th>
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Roll No</th>
                  <th className="px-5 py-4">Department</th>
                  <th className="px-5 py-4">Year</th>
                  <th className="px-5 py-4">House</th>
                  <th className="px-5 py-4">Captain</th>
                  <th className="px-5 py-4 text-right text-amber-400">Price</th>
                  <th className="px-5 py-4 text-right">Sold At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paginated.map((player, localIdx) => {
                  // global rank across all soldPlayers (not just filtered)
                  const globalRank = soldPlayers.findIndex(p => p.id === player.id);
                  const meta = RANK_META[globalRank];
                  const house = houses.find(h => h.id === player.purchased_by);
                  const houseCls = house ? (HOUSE_COLORS[house.id] ?? null) : null;
                  const isNew = newlyHighlighted.has(player.id);

                  return (
                    <tr
                      key={player.id}
                      className={[
                        'transition-all duration-500',
                        meta?.rowCls ?? 'hover:bg-white/5',
                        isNew ? 'animate-pulse bg-emerald-500/10 border-l-4 border-emerald-400' : '',
                      ].join(' ')}
                    >
                      {/* Rank */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {meta ? (
                            <span className="text-2xl">{meta.medal}</span>
                          ) : (
                            <span className="font-bold text-slate-400 text-sm w-6 text-center">#{globalRank + 1}</span>
                          )}
                        </div>
                      </td>

                      {/* Student name */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-white">{player.name}</div>
                        {isNew && (
                          <span className="text-[9px] bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider">
                            Just Sold!
                          </span>
                        )}
                      </td>

                      {/* Roll No */}
                      <td className="px-5 py-4 font-mono text-amber-400 text-xs">{player.roll_number}</td>

                      {/* Department */}
                      <td className="px-5 py-4 text-slate-300 text-xs">{player.department}</td>

                      {/* Year */}
                      <td className="px-5 py-4 text-slate-400 text-xs">{player.year}</td>

                      {/* House */}
                      <td className="px-5 py-4">
                        {house ? (
                          <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border font-semibold ${houseCls?.pill ?? 'bg-white/5 text-white border-white/10'}`}>
                            <span>{house.logo}</span>
                            <span>{house.name}</span>
                          </span>
                        ) : '—'}
                      </td>

                      {/* Captain */}
                      <td className="px-5 py-4 text-slate-300 text-xs">{house?.captain ?? '—'}</td>

                      {/* Price */}
                      <td className="px-5 py-4 text-right">
                        <span className="font-mono font-extrabold text-amber-400 text-base">
                          {fmt(player.purchase_price ?? 0)}
                        </span>
                      </td>

                      {/* Sold At */}
                      <td className="px-5 py-4 text-right text-slate-400 font-mono text-xs">
                        {fmtTime(player.sold_at ?? null)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} players
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-xs rounded-lg bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pg => (
                <button
                  key={pg}
                  onClick={() => setPage(pg)}
                  className={`w-8 h-8 text-xs rounded-lg font-bold transition-colors ${
                    pg === page
                      ? 'bg-amber-500 text-slate-900'
                      : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  {pg}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-xs rounded-lg bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
