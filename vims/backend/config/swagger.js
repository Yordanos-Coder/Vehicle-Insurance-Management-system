export const specs = {
  openapi: '3.0.0',
  info: {
    title: 'VIMS API Documentation',
    version: '1.0.0',
    description: 'Vehicle Insurance Management System API'
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Development server'
    }
  ]
};

export const swaggerUi = {
  serve: (req, res, next) => {
    res.send(`
      <html>
        <head><title>VIMS API Documentation</title></head>
        <body>
          <h1>VIMS API Documentation</h1>
          <p>API documentation will be available when swagger-ui-express is installed.</p>
          <h2>Available Endpoints:</h2>
          <ul>
            <li>GET /api/health - Health check</li>
            <li>POST /api/auth/login - User login</li>
            <li>POST /api/auth/register - User registration</li>
            <li>GET /api/users/me - Get current user</li>
            <li>GET /api/analytics/dashboard - Dashboard analytics</li>
            <li>GET /api/notifications - User notifications</li>
          </ul>
        </body>
      </html>
    `);
  },
  setup: () => (req, res, next) => next()
};