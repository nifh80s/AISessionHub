import { closeDatabase, getDatabasePath, initializeDatabase } from "./client";

initializeDatabase({ seedDemoData: true });

console.log(`Session Hub database initialized at ${getDatabasePath()}`);
closeDatabase();
