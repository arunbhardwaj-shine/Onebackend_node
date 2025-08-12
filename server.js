// server.js
import 'dotenv/config';
import app from './app.js';
import './src/config/mongo.cjs';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    
    console.log(`Server running on port ${PORT}`);
});
