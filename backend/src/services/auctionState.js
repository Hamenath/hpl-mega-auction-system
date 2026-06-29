const { INITIAL_PLAYERS, INITIAL_HOUSES } = require('../data/mockData');

class AuctionStateManager {
  constructor() {
    this.players = INITIAL_PLAYERS.map(p => ({ ...p }));
    this.houses = INITIAL_HOUSES.map(h => ({ ...h }));
    this.state = {
      activePlayerId: null,
      currentBid: 0,
      highestBidderHouseId: null,
      timerSeconds: 5,
      isPaused: true,
      auctionStatus: 'idle'
    };
    this.bidLogs = [];
    this.clients = new Set(); // Set of active native WebSocket clients
    this.timerInterval = null;
    
    // Automatic Auction System State
    this.isAutoMode = false;
    this.autoPlayerQueue = [];
    this.autoQueueIndex = 0;
  }

  addClient(ws) {
    this.clients.add(ws);
  }

  removeClient(ws) {
    this.clients.delete(ws);
  }

  broadcast(event, payload) {
    const dataString = JSON.stringify({ event, ...payload });
    for (const client of this.clients) {
      try {
        if (client.readyState === 1) { // 1 = OPEN
          client.send(dataString);
        }
      } catch (err) {
        // failed to send, client might be dead
      }
    }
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

  setPlayers(players) {
    this.players = players;
  }

  setHouses(houses) {
    this.houses = houses;
  }

  getNextBid(currentBid) {
    if (currentBid === 0) {
      return 1000000;
    }
    if (currentBid < 10000000) {
      return currentBid + 1000000;
    } else if (currentBid < 50000000) {
      return currentBid + 5000000;
    } else if (currentBid < 100000000) {
      return currentBid + 10000000;
    } else {
      return currentBid + 20000000;
    }
  }

  revealPlayer(playerId) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) throw new Error('Player not found');

    this.state.activePlayerId = playerId;
    this.state.currentBid = 0;
    this.state.highestBidderHouseId = null;
    this.state.timerSeconds = 5;
    this.state.isPaused = true;
    this.state.auctionStatus = 'revealed';
    this.broadcastState();
  }

  placeBid(houseId, bidAmount) {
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

    const newBid = {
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
    
    if (this.isAutoMode) {
      this.state.timerSeconds = 5;
      this.startCountdownTimer(); // Reset/Start timer
    } else {
      this.state.timerSeconds = 5; // Manual default
    }
    
    this.broadcastState();
    this.broadcastBid(newBid);
  }

  undoLastBid() {
    const activePlayerBids = this.bidLogs.filter(b => b.playerId === this.state.activePlayerId);
    if (activePlayerBids.length === 0) {
      this.state.currentBid = 0;
      this.state.highestBidderHouseId = null;
      this.state.auctionStatus = 'revealed';
      this.state.timerSeconds = 5;
    } else {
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
      this.state.timerSeconds = 5;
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

    this.players[playerIndex].status = 'sold';
    this.players[playerIndex].purchased_by = house.id;
    this.players[playerIndex].purchase_price = finalPrice;
    this.players[playerIndex].sold_at = new Date().toISOString();
    this.houses[houseIndex].remaining_budget -= finalPrice;

    this.state.auctionStatus = 'sold';
    this.state.isPaused = true;

    this.broadcastState();
    this.broadcast('player_sold', {
      player: this.players[playerIndex],
      house: house,
      price: finalPrice
    });
  }

  unsoldActivePlayer() {
    if (!this.state.activePlayerId) throw new Error('No active player');

    const playerIndex = this.players.findIndex(p => p.id === this.state.activePlayerId);
    if (playerIndex === -1) throw new Error('Player not found');

    this.players[playerIndex].status = 'unsold';
    this.state.auctionStatus = 'unsold';
    this.state.isPaused = true;

    this.broadcastState();
    this.broadcast('player_unsold', {
      player: this.players[playerIndex]
    });
  }

  // AUTOMATIC AUCTION LOGIC
  buildAutoQueue() {
    const available = this.players.filter(p => p.status === 'available');
    
    const seniors = available.filter(p => p.year && (p.year.includes('3') || p.year.includes('4') || p.year.includes('Third') || p.year.includes('Fourth')));
    const juniors = available.filter(p => p.year && (p.year.includes('2') || p.year.includes('Second')));
    const freshers = available.filter(p => p.year && (p.year.includes('1') || p.year.includes('First') || p.year.includes('1st')));
    const others = available.filter(p => !seniors.includes(p) && !juniors.includes(p) && !freshers.includes(p));

    const shuffle = (array) => {
      const arr = [...array];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };

    this.autoPlayerQueue = [
      ...shuffle(seniors),
      ...shuffle(juniors),
      ...shuffle(freshers),
      ...shuffle(others)
    ];
    this.autoQueueIndex = 0;
  }

  startAutoAuction() {
    this.isAutoMode = true;
    this.state.isPaused = false;

    // If queue is empty or index is out of bounds, rebuild it
    if (this.autoPlayerQueue.length === 0 || this.autoQueueIndex >= this.autoPlayerQueue.length) {
      this.buildAutoQueue();
    }

    // If there is no active player revealed, load the current one
    if (!this.state.activePlayerId || this.state.auctionStatus === 'sold' || this.state.auctionStatus === 'unsold' || this.state.auctionStatus === 'completed') {
      this.loadNextAutoPlayer();
    } else {
      // Just resume the countdown timer
      this.startCountdownTimer();
    }
  }

  stopAutoAuction() {
    this.isAutoMode = false;
    this.state.isPaused = true;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.broadcastState();
  }

  loadNextAutoPlayer() {
    if (this.autoQueueIndex >= this.autoPlayerQueue.length) {
      // No more players! Completed!
      this.state.activePlayerId = null;
      this.state.currentBid = 0;
      this.state.highestBidderHouseId = null;
      this.state.timerSeconds = 0;
      this.state.isPaused = true;
      this.state.auctionStatus = 'completed';

      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
      this.broadcastState();
      this.broadcast('auction_completed', {});
      return;
    }

    const nextPlayer = this.autoPlayerQueue[this.autoQueueIndex];
    this.state.activePlayerId = nextPlayer.id;
    this.state.currentBid = 0;
    this.state.highestBidderHouseId = null;
    this.state.timerSeconds = 5;
    this.state.isPaused = false;
    this.state.auctionStatus = 'revealed';

    this.broadcastState();
    this.startCountdownTimer();
  }

  startCountdownTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
    this.timerInterval = setInterval(() => {
      if (this.state.isPaused) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
        return;
      }

      if (this.state.timerSeconds > 0) {
        this.state.timerSeconds -= 1;
        this.broadcastState();
        if (this.state.timerSeconds === 0) {
          // Timer finished!
          clearInterval(this.timerInterval);
          this.timerInterval = null;

          if (this.isAutoMode) {
            this.handleAutoTimerEnd();
          } else {
            this.state.isPaused = true;
            this.broadcastState();
            this.broadcastAudioTrigger('timer_ended');
          }
        }
      }
    }, 1000);
  }

  handleAutoTimerEnd() {
    if (this.state.highestBidderHouseId) {
      this.sellActivePlayer();
    } else {
      this.unsoldActivePlayer();
    }

    // Wait 2 seconds, then load next player
    setTimeout(() => {
      if (this.isAutoMode) {
        this.autoQueueIndex += 1;
        this.loadNextAutoPlayer();
      }
    }, 2000);
  }

  startTimer() {
    if (!this.state.isPaused) return;
    this.state.isPaused = false;
    this.broadcastState();
    this.startCountdownTimer();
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
      timerSeconds: 5,
      isPaused: true,
      auctionStatus: 'idle'
    };
    this.bidLogs = [];
    this.isAutoMode = false;
    this.autoPlayerQueue = [];
    this.autoQueueIndex = 0;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.broadcastState();
    this.broadcast('auction_reset', {});
  }

  broadcastState() {
    this.broadcast('state_update', {
      state: this.state,
      houses: this.houses,
      players: this.players,
      nextBid: this.getNextBid(this.state.currentBid),
      bidLogs: this.getBidLogs()
    });
  }

  broadcastBid(bid) {
    this.broadcast('new_bid', {
      bid,
      house: this.houses.find(h => h.id === bid.houseId)
    });
  }

  broadcastAudioTrigger(effect) {
    this.broadcast('play_sound', { effect });
  }
}

const auctionManager = new AuctionStateManager();
module.exports = auctionManager;
