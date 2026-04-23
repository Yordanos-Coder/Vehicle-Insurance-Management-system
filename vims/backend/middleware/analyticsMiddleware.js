export const trackAPIRequest = (req, res, next) => {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    console.log(`📊 ${req.method} ${req.originalUrl} - ${res.statusCode} - ${responseTime}ms`);
  });

  next();
};

export const performanceMonitor = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const responseTime = Number(endTime - startTime) / 1000000;

    if (responseTime > 1000) {
      console.warn(`🐌 Slow request: ${req.method} ${req.originalUrl} - ${responseTime.toFixed(2)}ms`);
    }
  });

  next();
};