const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { env } = require('./config/env');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

function createApp() {
  const app = express();

  // Trust proxy headers when deployed behind Render's reverse proxy
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // Disable upgrade-insecure-requests on local HTTP so localhost:4000 can load Vite assets
          upgradeInsecureRequests: env.COOKIE_SECURE ? [] : null
        }
      }
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api', apiRoutes);

  app.use('/api', (req, _res, next) => {
    next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
  });

  // Serve built React app in production (single deployable unit)
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  const clientIndexPath = path.join(clientDistPath, 'index.html');
  if (fs.existsSync(clientIndexPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (_req, res) => {
      res.sendFile(clientIndexPath);
    });
  }

  app.use(errorHandler);

  return app;
}

module.exports = createApp;
