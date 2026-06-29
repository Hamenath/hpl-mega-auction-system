import { Player, House, INITIAL_PLAYERS, INITIAL_HOUSES } from '../data/mockData';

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
  auctionStatus: 'idle' | 'revealed' | 'bidding' | 'sold' | 'unsold';
}

class AuctionStateManager {
  private players: Player[] = [...INITIAL_PLAYERS];
  private houses: House[] = [...INITIAL_HOUSES];
  private state: AuctionState = {
    activePlayerId: null,
    currentBid: 0,
    highestBidderHouseId: null,
    timerSeconds: 30,
    isPaused: true,
    auctionStatus: 'idle'
  };
  private bidLogs: BidRecord[] = [];
  private ioInstance: any = null;
  private timerInterval: NodeJS.Timeout | null = null;

  setIo(io: any) {
    this.ioInstance = io;
  }

  getState() {
    return this.state;
  }

  getPlayers() {
    return this.players;
  }

  getHouses() {
    return this.houses;
  }

  getBidLogs() {
    return this.bidLogs.filter(b => b.playerId === this.state.activePlayerId);
  }

  setPlayers(players: Player[]) {
    this.players = players;
  }

  setHouses(houses: House[]) {
    this.houses = houses;
  }

  // Bidding Increment Rule Engine
  getNextBid(currentBid: number): number {
    if (currentBid === 0) {
      return 1000000; // Starting Price: ₹10 Lakhs (1,000,000)
    }
    
    // Convert to Lakhs/Crores for calculation helper
    // 1 Lakh = 100,000
    // 1 Crore = 10,000,000
    if (currentBid < 10000000) {
      // ₹10 Lakhs – ₹90 Lakhs (1,000,000 - 9,000,000): Increment by ₹10 Lakhs (1,000,000)
      return currentBid + 1000000;
    } else if (currentBid < 50000000) {
      // ₹1 Crore – ₹4.5 Crores (10,000,000 - 45,000,000): Increment by ₹50 Lakhs (5,000,000)
      return currentBid + 5000000;
    } else if (currentBid < 100000000) {
      // ₹5 Crores – ₹9 Crores (50,000,000 - 90,000,000): Increment by ₹1 Crore (10,000,000)
      return currentBid + 10000000;
    } else {
      // ₹10 Crores and above (>= 100,000,000): Increment by ₹2 Crores (20,000,000)
      return currentBid + 20000000;
    }
  }

  revealPlayer(playerId: string) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) throw new Error('Player not found');

    this.state.activePlayerId = playerId;
    this.state.currentBid = 0;
    this.state.highestBidderHouseId = null;
    this.state.timerSeconds = 30;
    this.state.isPaused = true;
    this.state.auctionStatus = 'revealed';
    this.broadcastState();
  }

  placeBid(houseId: string, bidAmount?: number) {
    if (!this.state.activePlayerId) throw new Error('No active player');
    if (this.state.auctionStatus !== 'revealed' && this.state.auctionStatus !== 'bidding') {
      throw new Error('Not in bidding phase');
    }

    const house = this.houses.find(h => h.id === houseId);
    if (!house) throw new Error('House not found');

    const nextAmount = bidAmount !== undefined ? bidAmount : this.getNextBid(this.state.currentBid);

    if (house.remaining_budget < nextAmount) {
      throw new Error(`Insufficient budget for ${house.name}`);
    }

    // Record bid
    const newBid: BidRecord = {
      id: Math.random().toString(36).substr(2, 9),
      playerId: this.state.activePlayerId,
      houseId,
      amount: nextAmount,
      timestamp: new Date().toISOString()
    };

    this.bidLogs.push(newBid);
    this.state.currentBid = nextAmount;
    this.state.highestBidderHouseId = houseId;
    this.state.auctionStatus = 'bidding';
    this.state.timerSeconds = 30; // Reset timer back to 30s on fresh bid
    
    this.broadcastState();
    this.broadcastBid(newBid);
  }

  undoLastBid() {
    const activePlayerBids = this.bidLogs.filter(b => b.playerId === this.state.activePlayerId);
    if (activePlayerBids.length === 0) {
      // Reset back to revealed
      this.state.currentBid = 0;
      this.state.highestBidderHouseId = null;
      this.state.auctionStatus = 'revealed';
      this.state.timerSeconds = 30;
    } else {
      // Remove last bid
      const lastBid = activePlayerBids[activePlayerBids.length - 1];
      this.bidLogs = this.bidLogs.filter(b => b.id !== lastBid.id);

      const remainingBids = this.bidLogs.filter(b => b.playerId === this.state.activePlayerId);
      if (remainingBids.length === 0) {
        this.state.currentBid = 0;
        this.state.highestBidderHouseId = null;
        this.state.auctionStatus = 'revealed';
      } else {
        const prevBid = remainingBids[remainingBids.length - 1];
        this.state.currentBid = prevBid.amount;
        this.state.highestBidderHouseId = prevBid.houseId;
        this.state.auctionStatus = 'bidding';
      }
      this.state.timerSeconds = 30;
    }
    this.broadcastState();
  }

  sellActivePlayer() {
    if (!this.state.activePlayerId) throw new Error('No active player');
    if (!this.state.highestBidderHouseId) throw new Error('No bid has been placed');

    const playerIndex = this.players.findIndex(p => p.id === this.state.activePlayerId);
    const houseIndex = this.houses.findIndex(h => h.id === this.state.highestBidderHouseId);

    if (playerIndex === -1 || houseIndex === -1) throw new Error('Player or House not found');

    const finalPrice = this.state.currentBid;
    const house = this.houses[houseIndex];

    if (house.remaining_budget < finalPrice) {
      throw new Error(`Insufficient budget to finalize purchase`);
    }

    // Update Player
    this.players[playerIndex].status = 'sold';
    this.players[playerIndex].purchased_by = house.id;
    this.players[playerIndex].purchase_price = finalPrice;

    // Update House Budget
    this.houses[houseIndex].remaining_budget -= finalPrice;

    this.state.auctionStatus = 'sold';
    this.state.isPaused = true;

    this.broadcastState();
    if (this.ioInstance) {
      this.ioInstance.emit('player_sold', {
        player: this.players[playerIndex],
        house: house,
        price: finalPrice
      });
    }
  }

  unsoldActivePlayer() {
    if (!this.state.activePlayerId) throw new Error('No active player');

    const playerIndex = this.players.findIndex(p => p.id === this.state.activePlayerId);
    if (playerIndex === -1) throw new Error('Player not found');

    this.players[playerIndex].status = 'unsold';
    this.state.auctionStatus = 'unsold';
    this.state.isPaused = true;

    this.broadcastState();
    if (this.ioInstance) {
      this.ioInstance.emit('player_unsold', {
        player: this.players[playerIndex]
      });
    }
  }

  startTimer() {
    if (!this.state.isPaused) return;
    this.state.isPaused = false;
    this.broadcastState();

    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      if (this.state.isPaused) {
        if (this.timerInterval) clearInterval(this.timerInterval);
        return;
      }
      if (this.state.timerSeconds > 0) {
        this.state.timerSeconds -= 1;
        this.broadcastState();
        if (this.state.timerSeconds === 5) {
          this.broadcastAudioTrigger('countdown_warning');
        }
      } else {
        // Stop timer at 0
        this.state.isPaused = true;
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.broadcastState();
        this.broadcastAudioTrigger('timer_ended');
      }
    }, 1000);
  }

  pauseTimer() {
    this.state.isPaused = true;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.broadcastState();
  }

  resetAuction() {
    this.players = INITIAL_PLAYERS.map(p => ({ ...p, status: 'available', purchased_by: null, purchase_price: null }));
    this.houses = INITIAL_HOUSES.map(h => ({ ...h, remaining_budget: h.budget }));
    this.state = {
      activePlayerId: null,
      currentBid: 0,
      highestBidderHouseId: null,
      timerSeconds: 30,
      isPaused: true,
      auctionStatus: 'idle'
    };
    this.bidLogs = [];
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.broadcastState();
    if (this.ioInstance) {
      this.ioInstance.emit('auction_reset');
    }
  }

  private broadcastState() {
    if (this.ioInstance) {
      this.ioInstance.emit('state_update', {
        state: this.state,
        houses: this.houses,
        players: this.players,
        nextBid: this.getNextBid(this.state.currentBid),
        bidLogs: this.getBidLogs()
      });
    }
  }

  private broadcastBid(bid: BidRecord) {
    if (this.ioInstance) {
      this.ioInstance.emit('new_bid', {
        bid,
        house: this.houses.find(h => h.id === bid.houseId)
      });
    }
  }

  private broadcastAudioTrigger(effect: string) {
    if (this.ioInstance) {
      this.ioInstance.emit('play_sound', { effect });
    }
  }
}

export const auctionManager = new AuctionStateManager();
export default auctionManager;
