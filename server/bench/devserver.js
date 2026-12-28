// Local demo API: real app + in-memory MongoDB with seeded data. `node bench/devserver.js`
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { seed } from "./seed.js";

process.env.JWT_SECRET ||= "dev-secret";
process.env.RATE_LIMIT_OFF ||= "1";
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await seed({ users: 20, contents: 120, doubts: 40, seminars: 12 });
const { default: app } = await import("../app.js");
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`demo API with seeded data on http://localhost:${port}`));
