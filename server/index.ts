import './env.js';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import cookieParser from 'cookie-parser';
import { connectDB } from './db/connection.js';
import passport from 'passport';

// Routes
import authRoutes from './routes/auth.js';
import organizationRoutes from './routes/organizations.js';
import projectRoutes from './routes/projects.js';
import tenancyRoutes from './routes/tenancy.js';
import chatRoutes from './routes/chat.js';
import inviteRoutes from './routes/invites.js';
import setupRoutes from './routes/setup.js';
import taskRoutes from './routes/task.routes.js';
import missionsRoutes from './routes/missions.js';
import advancedChatRoutes from './routes/advanced-chat.js';


import { Server } from 'socket.io';

const app = express();
const httpServer = createServer(app);

// Socket.IO Initialization
export const io = new Server(httpServer, {
  cors: {
    origin: (process.env.FRONTEND_URL || 'http://localhost:3000').split(','),
    methods: ['GET', 'POST'],
    credentials: true
  }
});

io.on('connection', (socket: any) => {
  console.log(`🔌 New client connected: ${socket.id}`);

  socket.on('join_room', (room: string) => {
    socket.join(room);
    console.log(`🔌 Socket ${socket.id} joined room: ${room}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Middleware
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',');
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes); // Handle /auth/google/callback directly
app.use('/api/organizations', organizationRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/workspaces', projectRoutes);
app.use('/api/tenancy', tenancyRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/chats', chatRoutes); // Fallback for various frontend versions
app.use('/api/advanced-chat', advancedChatRoutes); // Advanced chat system
app.use('/api/invites', inviteRoutes);
app.use('/api/setup', setupRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/missions', missionsRoutes); // Mission creation & AI analysis


// Failsafe: If the backend redirects to itself for oauth-callback (port 5000), matches this and bounces to 3000
app.get('/oauth-callback', (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL?.split(',')[0] || 'http://localhost:3000';
  const target = `${frontendUrl}/oauth-callback${req.url.substring(req.url.indexOf('?'))}`;
  console.log(`⚠️ Catching backend hit to /oauth-callback, redirecting to: ${target}`);
  res.redirect(target);
});

const PORT = process.env.PORT || 5005;

// Start server
// Helper to kill process on port
import { exec } from 'child_process';
import { promisify } from 'util';
const execAsync = promisify(exec);

const killPort = async (port: number) => {
  try {
    if (process.platform === 'win32') {
      // Aggressively kill any process on the port and its children/workers
      const command = `powershell -Command "Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }"`;
      await execAsync(command);
      // Fallback for tsx/node specifically if they are hanging
      await execAsync('taskkill /F /IM tsx.exe /T 2>nul || set errorlevel=0').catch(() => { });
    } else {
      await execAsync(`lsof -ti:${port} | xargs kill -9 2>/dev/null || true`);
    }
    console.log(`♻️  Port ${port} cleanup initiated.`);
  } catch (err) {
    // Ignore errors
  }
};

const startServer = async () => {
  try {
    // 1. Cleanup Port (Professional Fix)
    // await killPort(Number(PORT));
    // Brief pause to ensure OS releases the port fully
    // await new Promise(resolve => setTimeout(resolve, 1500));

    // 2. Connect Database
    await connectDB();

    // 3. Start Server
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`✅ Neural Uplink: ONLINE`);
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();


// Restart Triggered
