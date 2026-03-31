import { closeDatabase, initializeDatabase } from "../src/client";

initializeDatabase({ reset: true, seedDemoData: true });

console.log("Session Hub database reseeded.");
closeDatabase();
