const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const routes = require('./routes');
const db = require('./db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
app.use('/api', routes);

// Fallback to index.html for SPA routing
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Start Server
const PORT = config.server.port;
app.listen(PORT, async () => {
  console.log('====================================================');
  console.log(`🚀 CloudKillChain Application running at: http://localhost:${PORT}`);
  console.log(`⚙️  Environment: ${config.server.env}`);
  console.log('====================================================');
  
  // Verify database connection asynchronously
  const status = await db.verifyConnection();
  if (status.connected) {
    console.log(`🟢 Active Database: CognoDB Cloud (${status.uri})`);
  } else {
    console.log(`🟡 Operating in Resilient In-Memory Demo Mode (${status.message})`);
  }
});
