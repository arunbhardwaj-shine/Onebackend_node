// server.js
import "dotenv/config";
import app from "./app.js";

import "./src/config/mongo.cjs";
import "./src/prototypes/BigInt.js";

const PORT = process.env.PORT || 5000;
BigInt.prototype.toJSON = function () {
    return this.toString();
};

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
