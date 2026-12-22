import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 4000;

try {
  await connectDB(process.env.MONGODB_URI);
  app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`API running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}