import "./loadEnv.js";
import app from "./app.js";
import { connectDB } from "./db.js";

if (!process.env.MONGO_URI) {
  console.error("ERROR: MONGO_URI is not set (server/.env locally, or the Vercel project settings)");
}
// Start connecting at boot; requests also wait for it through the requireDb middleware.
connectDB()
  .then(() => console.log("MongoDB connected"))
  .catch(() => {});

// On Vercel the exported app handles requests; locally we listen on a port.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

export default app;
