import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 4000;

function stop(error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}

await connectDB(process.env.MONGODB_URI).catch(stop);

app.listen(PORT, (error) => {
  if (error) return stop(error);
  console.log(`API running at http://localhost:${PORT}`);
});