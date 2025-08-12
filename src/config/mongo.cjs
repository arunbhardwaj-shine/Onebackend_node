(() => {
  const mongoose = require("mongoose");
  const dbURI = process.env.MONGODB_URI;

  mongoose
    .connect(dbURI, { useNewUrlParser: true, useUnifiedTopology: true,dbName:"onesource" })
    .then((client) => console.log("Connected to MongoDB"))
    .catch((error) => console.error("Connection error", error));
})();
