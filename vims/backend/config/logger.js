import winston from 'winston';
import 'winston-mongodb';

const { combine, timestamp, errors, json, colorize, simple, printf } = winston.format;
const consoleFormat = printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    json()
  ),
  defaultMeta: { service: 'vims-backend' },
  transports: [

    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'HH:mm:ss' }),
        consoleFormat
      )
    }),
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880,
      maxFiles: 5
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880,
      maxFiles: 5
    })
  ]
});
if (process.env.NODE_ENV === 'production' && process.env.MONGO_URI) {
  logger.add(new winston.transports.MongoDB({
    db: process.env.MONGO_URI,
    collection: 'logs',
    level: 'error',
    options: {
      useUnifiedTopology: true
    },
    format: combine(
      timestamp(),
      json()
    )
  }));
}
import fs from 'fs';
import path from 'path';

const logsDir = 'logs';
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}
logger.stream = {
  write: (message) => {
    logger.info(message.trim());
  }
};

export default logger;