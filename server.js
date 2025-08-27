// server.js
import 'dotenv/config';
import app from './app.js';

// Updated paths after restructuring
import './src/config/mongo.cjs';  // Renamed from mongo.cjs
import './src/prototypes/BigInt.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});
