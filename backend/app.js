import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import pool from './config/db.js';
import { configureDeployment, apiTransportGuard, readinessHandler } from './config/deployment.js';
import { AppError, success } from './utils/http.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import consultationRoutes from './routes/consultationRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import engineerRoutes from './routes/engineerRoutes.js';
import { activityRoutes, notificationRoutes } from './routes/activityRoutes.js';

const app = express();
configureDeployment(app, env.production);
app.disable('x-powered-by');
app.use(helmet());
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', apiTransportGuard(env.production, (status, message) => new AppError(status, message)));
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, false);
    if (!env.origins.includes(origin)) return callback(new AppError(403, 'Origin not allowed'));
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

// Require a trusted Origin for every state-changing API request, including login.
app.use('/api', (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !env.origins.includes(req.get('Origin'))) {
    return next(new AppError(403, 'Trusted Origin required'));
  }
  next();
});
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => success(res, { status: 'ok' }, 'Nivaasa Dreams API is running'));
app.get('/api/ready', readinessHandler(pool, success, (status, message) => new AppError(status, message)));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/engineers', engineerRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin/activity', activityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
