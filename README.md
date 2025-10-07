Backend (Node.js)
-----------------
- Uses a simple file (signals.json) to store signals.
- Protect the API with AUTH_TOKEN. Set environment variable AUTH_TOKEN or edit index.js.
- Routes (require X-API-KEY header or ?token=...):
  POST /signals                -> create new signal (body: symbol, action, lot, sl, tp, comment)
  GET  /signals/pending        -> returns pending signals (EA polls this)
  POST /signals/mark_executed  -> mark signal executed (body: id, mt5_ticket, executed_price)
  GET  /health                 -> simple health check
- To run:
  npm install
  AUTH_TOKEN=your_token node index.js
