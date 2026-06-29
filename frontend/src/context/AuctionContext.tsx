'use client';

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';

export interface Player {
  id: string;
  name: string;
  roll_number: string;
  department: string;
  year: string;
  room_number: string;
  sports: string[];
  skills: string[];
  height: string;
  weight: string;
  achievements: string[];
  photo_url: string;
  status: 'available' | 'sold' | 'unsold';
  purchased_by: string | null;
  purchase_price: number | null;
  sold_at: string | null;
}

export interface House {
  id: string;
  name: string;
  logo: string;
  captain: string;
  vice_captain: string;
  budget: number;
  remaining_budget: number;
  wins: number;
  losses: number;
  points: number;
}

export interface BidRecord {
  id: string;
  playerId: string;
  houseId: string;
  amount: number;
  timestamp: string;
}

export interface AuctionState {
  activePlayerId: string | null;
  currentBid: number;
  highestBidderHouseId: string | null;
  timerSeconds: number;
  isPaused: boolean;
  auctionStatus: 'idle' | 'revealed' | 'bidding' | 'sold' | 'unsold' | 'completed';
}

interface AuctionContextType {
  state: AuctionState;
  houses: House[];
  players: Player[];
  nextBid: number;
  bidLogs: BidRecord[];
  connected: boolean;
  latestBid: BidRecord | null;
  latestSold: { player: Player; house: House; price: number } | null;
  latestUnsold: { player: Player } | null;
  revealPlayer: (playerId: string) => Promise<void>;
  placeBid: (houseId: string, amount?: number) => Promise<void>;
  undoLastBid: () => Promise<void>;
  sellActivePlayer: () => Promise<void>;
  unsoldActivePlayer: () => Promise<void>;
  startTimer: () => Promise<void>;
  pauseTimer: () => Promise<void>;
  resetAuction: () => Promise<void>;
  startAutoAuction: () => Promise<void>;
  stopAutoAuction: () => Promise<void>;
  soundEffect: string | null;
  clearSoundEffect: () => void;
}

const AuctionContext = createContext<AuctionContextType | undefined>(undefined);

export const AuctionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuctionState>({
    activePlayerId: null,
    currentBid: 0,
    highestBidderHouseId: null,
    timerSeconds: 30,
    isPaused: true,
    auctionStatus: 'idle'
  });
  const [houses, setHouses] = useState<House[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [nextBid, setNextBid] = useState<number>(1000000);
  const [bidLogs, setBidLogs] = useState<BidRecord[]>([]);
  const [connected, setConnected] = useState(false);
  const [latestBid, setLatestBid] = useState<BidRecord | null>(null);
  const [latestSold, setLatestSold] = useState<{ player: Player; house: House; price: number } | null>(null);
  const [latestUnsold, setLatestUnsold] = useState<{ player: Player } | null>(null);
  const [soundEffect, setSoundEffect] = useState<string | null>(null);

  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Determine WS address based on backend URL
    const wsUrl = BACKEND_URL.replace(/^http/, 'ws');
    
    const connectWS = () => {
      console.log(`Connecting to WebSocket: ${wsUrl}`);
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        setConnected(true);
        console.log('Connected to backend WebSocket');
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const { event: wsEvent, ...payload } = data;

          switch (wsEvent) {
            case 'state_update':
              setState(payload.state);
              setHouses(payload.houses);
              setPlayers(payload.players);
              setNextBid(payload.nextBid);
              setBidLogs(payload.bidLogs);
              break;

            case 'new_bid':
              setLatestBid(payload.bid);
              setSoundEffect('bid');
              break;

            case 'player_sold':
              setLatestSold(payload);
              setSoundEffect('sold');
              break;

            case 'player_unsold':
              setLatestUnsold(payload);
              setSoundEffect('unsold');
              break;

            case 'play_sound':
              setSoundEffect(payload.effect);
              break;

            case 'auction_reset':
              setLatestBid(null);
              setLatestSold(null);
              setLatestUnsold(null);
              setSoundEffect('reset');
              break;
          }
        } catch (err) {
          console.error('Error parsing WS message:', err);
        }
      };

      socket.onclose = (event: CloseEvent) => {
        setConnected(false);
        console.log(`WebSocket closed: URL=${wsUrl}, ReadyState=${socket.readyState}, Code=${event.code}, Reason=${event.reason || 'None'}`);
        console.log('Reconnecting in 3s...');
        setTimeout(connectWS, 3000);
      };

      socket.onerror = (err) => {
        console.error(`WebSocket error encountered: URL=${wsUrl}, ReadyState=${socket.readyState}, Error=`, err);
        socket.close();
      };
    };

    connectWS();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [BACKEND_URL]);

  const clearSoundEffect = () => setSoundEffect(null);

  const revealPlayer = async (playerId: string) => {
    await fetch(`${BACKEND_URL}/api/auction/reveal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId })
    });
  };

  const placeBid = async (houseId: string, amount?: number) => {
    await fetch(`${BACKEND_URL}/api/auction/bid`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ houseId, amount })
    });
  };

  const undoLastBid = async () => {
    await fetch(`${BACKEND_URL}/api/auction/undo`, {
      method: 'POST'
    });
  };

  const sellActivePlayer = async () => {
    await fetch(`${BACKEND_URL}/api/auction/sell`, {
      method: 'POST'
    });
  };

  const unsoldActivePlayer = async () => {
    await fetch(`${BACKEND_URL}/api/auction/unsold`, {
      method: 'POST'
    });
  };

  const startTimer = async () => {
    await fetch(`${BACKEND_URL}/api/auction/timer/start`, {
      method: 'POST'
    });
  };

  const pauseTimer = async () => {
    await fetch(`${BACKEND_URL}/api/auction/timer/pause`, {
      method: 'POST'
    });
  };

  const resetAuction = async () => {
    await fetch(`${BACKEND_URL}/api/auction/reset`, {
      method: 'POST'
    });
  };

  const startAutoAuction = async () => {
    await fetch(`${BACKEND_URL}/api/auction/auto/start`, {
      method: 'POST'
    });
  };

  const stopAutoAuction = async () => {
    await fetch(`${BACKEND_URL}/api/auction/auto/stop`, {
      method: 'POST'
    });
  };

  return (
    <AuctionContext.Provider
      value={{
        state,
        houses,
        players,
        nextBid,
        bidLogs,
        connected,
        latestBid,
        latestSold,
        latestUnsold,
        revealPlayer,
        placeBid,
        undoLastBid,
        sellActivePlayer,
        unsoldActivePlayer,
        startTimer,
        pauseTimer,
        resetAuction,
        startAutoAuction,
        stopAutoAuction,
        soundEffect,
        clearSoundEffect
      }}
    >
      {children}
    </AuctionContext.Provider>
  );
};

export const useAuction = () => {
  const context = useContext(AuctionContext);
  if (!context) {
    throw new Error('useAuction must be used within an AuctionProvider');
  }
  return context;
};
