// server.ts - Next.js Standalone + Socket.IO
import { setupSocket } from '@/lib/socket';
import { disconnectDatabase } from '@/lib/db';
import { createServer } from 'http';
import { Server } from 'socket.io';
import next from 'next';

const dev = process.env.NODE_ENV !== 'production';
const currentPort = parseInt(process.env.PORT || '3000', 10);
const hostname = process.env.HOSTNAME || '0.0.0.0';

// Graceful shutdown handler
const gracefulShutdown = async (server: any, signal: string) => {
  console.log(`🛑 Received ${signal}, starting graceful shutdown...`);
  
  // Close HTTP server
  server.close(() => {
    console.log('✅ HTTP server closed');
  });
  
  // Disconnect from database
  try {
    await disconnectDatabase();
    console.log('✅ Database disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting from database:', error);
  }
  
  // Force exit after timeout
  setTimeout(() => {
    console.log('⚠️  Forcing shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
};

// Custom server with Socket.IO integration
async function createCustomServer() {
  let server: any;
  
  try {
    console.log(`🚀 Starting server in ${dev ? 'development' : 'production'} mode...`);
    console.log(`📍 Environment: ${process.env.RENDER === 'true' ? 'Render' : 'Local'}`);
    console.log(`🔗 Port: ${currentPort}, Host: ${hostname}`);

    // Create Next.js app
    const nextApp = next({ 
      dev,
      dir: process.cwd(),
      // In production, use the current directory where .next is located
      conf: dev ? undefined : { distDir: './.next' }
    });

    await nextApp.prepare();
    const handle = nextApp.getRequestHandler();

    // Create HTTP server that will handle both Next.js and Socket.IO
    server = createServer((req, res) => {
      // Skip socket.io requests from Next.js handler
      if (req.url?.startsWith('/api/socketio')) {
        return;
      }
      handle(req, res);
    });

    // Setup Socket.IO
    const io = new Server(server, {
      path: '/api/socketio',
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    setupSocket(io);

    // Handle graceful shutdown
    process.on('SIGTERM', () => gracefulShutdown(server, 'SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown(server, 'SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      gracefulShutdown(server, 'uncaughtException');
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      gracefulShutdown(server, 'unhandledRejection');
    });

    // Start the server
    server.listen(currentPort, hostname, () => {
      console.log(`✅ Server ready on http://${hostname}:${currentPort}`);
      console.log(`🔌 Socket.IO server running at ws://${hostname}:${currentPort}/api/socketio`);
      console.log(`🏥 Health check available at http://${hostname}:${currentPort}/api/health`);
      
      if (dev) {
        console.log('🛠️  Development mode - hot reload enabled');
      } else {
        console.log('🚀 Production mode - optimized for performance');
      }
    });

  } catch (err) {
    console.error('❌ Server startup error:', err);
    
    // Try to clean up resources
    if (server) {
      try {
        await disconnectDatabase();
        server.close();
      } catch (cleanupError) {
        console.error('❌ Error during cleanup:', cleanupError);
      }
    }
    
    process.exit(1);
  }
}

// Start the server
createCustomServer();
