import { config } from "dotenv";
import { connect } from "mongoose";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

config({ path: join(__dirname, ".env") });

const { default: app } = await import("./app.js");

const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  console.error("ERROR: MONGO_URI is not defined in environment variables!");
  console.error(
    "Please set MONGO_URI in your .env file or Vercel environment variables"
  );
}

console.log(
  "Using MongoDB URI:",
  mongoUri?.includes("mongodb+srv") ? "Atlas Cloud Database" : "Local Database"
);

connect(mongoUri)
  .then(() => {
    console.log("MongoDB Connected successfully");
  })
  .catch((err) => {
    console.log("MongoDB Connection Error:", err.message);
    console.log("Server will continue without database connection");
  });

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
