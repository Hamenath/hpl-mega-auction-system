const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const auctionManager = require('./services/auctionState');
const { generateCertificatePDF } = require('./services/pdfService');

// Simple built-in env parser fallback (avoids external dotenv dependency)
if (fs.existsSync(path.join(__dirname, '../.env'))) {
  const envContent = fs.readFileSync(path.join(__dirname, '../.env'), 'utf8');
  envContent.split('\n').forEach(line => {
    const parts = line.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      if (key && val) {
        process.env[key] = val;
      }
    }
  });
}

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('WS Client connected');
  auctionManager.addClient(ws);

  // Send initial state update to client
  ws.send(JSON.stringify({
    event: 'state_update',
    state: auctionManager.getState(),
    houses: auctionManager.getHouses(),
    players: auctionManager.getPlayers(),
    nextBid: auctionManager.getNextBid(auctionManager.getState().currentBid),
    bidLogs: auctionManager.getBidLogs()
  }));

  ws.on('close', () => {
    console.log('WS Client disconnected');
    auctionManager.removeClient(ws);
  });
});

// REST HTTP API Routes
app.get('/api/state', (req, res) => {
  res.json({
    state: auctionManager.getState(),
    houses: auctionManager.getHouses(),
    players: auctionManager.getPlayers(),
    nextBid: auctionManager.getNextBid(auctionManager.getState().currentBid),
    bidLogs: auctionManager.getBidLogs()
  });
});

app.get('/api/players', (req, res) => {
  res.json(auctionManager.getPlayers());
});

app.post('/api/players', (req, res) => {
  if (Array.isArray(req.body)) {
    auctionManager.setPlayers(req.body);
    res.json({ success: true, count: req.body.length });
  } else {
    res.status(400).json({ error: 'Body must be an array of players' });
  }
});

app.get('/api/houses', (req, res) => {
  res.json(auctionManager.getHouses());
});

app.post('/api/auction/reveal', (req, res) => {
  const { playerId } = req.body;
  try {
    auctionManager.revealPlayer(playerId);
    res.json({ success: true, state: auctionManager.getState() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/bid', (req, res) => {
  const { houseId, amount } = req.body;
  try {
    auctionManager.placeBid(houseId, amount);
    res.json({ success: true, state: auctionManager.getState() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/undo', (req, res) => {
  try {
    auctionManager.undoLastBid();
    res.json({ success: true, state: auctionManager.getState() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/sell', (req, res) => {
  try {
    auctionManager.sellActivePlayer();
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/unsold', (req, res) => {
  try {
    auctionManager.unsoldActivePlayer();
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/timer/start', (req, res) => {
  auctionManager.startTimer();
  res.json({ success: true });
});

app.post('/api/auction/timer/pause', (req, res) => {
  auctionManager.pauseTimer();
  res.json({ success: true });
});

app.post('/api/auction/reset', (req, res) => {
  auctionManager.resetAuction();
  res.json({ success: true });
});

app.post('/api/auction/auto/start', (req, res) => {
  auctionManager.startAutoAuction();
  res.json({ success: true });
});

app.post('/api/auction/auto/stop', (req, res) => {
  auctionManager.stopAutoAuction();
  res.json({ success: true });
});

app.post('/api/certificates/generate', async (req, res) => {
  const { type, recipientName, subText, dateString } = req.body;
  if (!recipientName) {
    return res.status(400).json({ error: 'recipientName is required' });
  }

  try {
    const buffer = await generateCertificatePDF({
      type: type || 'winner',
      recipientName,
      subText,
      dateString
    });

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename=certificate_${type || 'winner'}.txt`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
