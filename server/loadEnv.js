// Imported first by index.js so every later module sees the variables from server/.env.
import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

config({ path: join(dirname(fileURLToPath(import.meta.url)), ".env") });
