const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const app = express();
const PORT = process.env.PORT || 3000;
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'super-secret-token-change-me';
const DATA_FILE = path.join(__dirname, 'signals.json');

app.use(cors());
app.use(bodyParser.json());

// Ensure signals file exists
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]));

function loadSignals(){ return JSON.parse(fs.readFileSync(DATA_FILE)); }
function saveSignals(arr){ fs.writeFileSync(DATA_FILE, JSON.stringify(arr, null, 2)); }

// Simple token middleware
app.use((req,res,next)=>{
  const token = req.headers['x-api-key'] || req.query.token;
  if (!token || token !== AUTH_TOKEN) return res.status(401).json({error:'Unauthorized - set X-API-KEY or ?token'});
  next();
});

// Post a new signal (creates and stores, status: pending)
app.post('/signals', (req,res)=>{
  const {symbol, action, lot, sl, tp, comment} = req.body;
  if (!symbol || !action || !lot) return res.status(400).json({error:'symbol, action, lot required'});
  const signals = loadSignals();
  const sig = { id: uuidv4(), symbol, action, lot, sl: sl||0, tp: tp||0, comment: comment||'', status:'pending', created_at: new Date().toISOString() };
  signals.push(sig);
  saveSignals(signals);
  res.json(sig);
});

// Get pending signals (EA will poll this endpoint)
app.get('/signals/pending', (req,res)=>{
  const signals = loadSignals();
  const pending = signals.filter(s=>s.status==='pending');
  res.json(pending);
});

// Mark signal executed (EA calls this after executing)
app.post('/signals/mark_executed', (req,res)=>{
  const { id, mt5_ticket, executed_price } = req.body;
  if (!id) return res.status(400).json({error:'id required'});
  const signals = loadSignals();
  const i = signals.findIndex(s=>s.id===id);
  if (i===-1) return res.status(404).json({error:'signal not found'});
  signals[i].status = 'executed';
  signals[i].executed_at = new Date().toISOString();
  if (mt5_ticket) signals[i].mt5_ticket = mt5_ticket;
  if (executed_price) signals[i].executed_price = executed_price;
  saveSignals(signals);
  res.json(signals[i]);
});

// Simple health route
app.get('/health', (req,res)=> res.json({ok:true, time: new Date().toISOString()}));

app.listen(PORT, ()=> console.log('Server running on port',PORT));
