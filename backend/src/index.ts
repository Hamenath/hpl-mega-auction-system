import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import auctionManager from './services/auctionState';
import { generateCertificatePDF } from './services/pdfService';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Attach socket manager to the state engine
auctionManager.setIo(io);

// Rest API Routes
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
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/bid', (req, res) => {
  const { houseId, amount } = req.body;
  try {
    auctionManager.placeBid(houseId, amount);
    res.json({ success: true, state: auctionManager.getState() });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/undo', (req, res) => {
  try {
    auctionManager.undoLastBid();
    res.json({ success: true, state: auctionManager.getState() });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/sell', (req, res) => {
  try {
    auctionManager.sellActivePlayer();
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auction/unsold', (req, res) => {
  try {
    auctionManager.unsoldActivePlayer();
    res.json({ success: true });
  } catch (error: any) {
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

// PDF certificate generation
app.post('/api/certificates/generate', async (req, res) => {
  const { type, recipientName, subText, dateString } = req.body;
  if (!recipientName) {
    return res.status(400).json({ error: 'recipientName is required' });
  }

  try {
    const pdfBuffer = await generateCertificatePDF({
      type: type || 'winner',
      recipientName,
      subText,
      dateString
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=certificate_${type || 'winner'}.pdf`);
    res.send(pdfBuffer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Socket connection
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  
  // Send current state to newly connected client
  socket.emit('state_update', {
    state: auctionManager.getState(),
    houses: auctionManager.getHouses(),
    players: auctionManager.getPlayers(),
    nextBid: auctionManager.getNextBid(auctionManager.getState().currentBid),
    bidLogs: auctionManager.getBidLogs()
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
