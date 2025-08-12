(() => {
  const mongoose = require("mongoose");
  const dbURI = process.env.MONGODB_URI;

  mongoose
    .connect(dbURI, {dbName:"onesource" })
    .then((client) => console.log("Connected to MongoDB"))
    .catch((error) => console.error("Connection error", error));
})();
