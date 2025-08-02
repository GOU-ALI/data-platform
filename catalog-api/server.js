require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const Redis = require('redis');
const Minio = require('minio');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const compression = require('compression');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const db = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'data_catalog',
  user: process.env.DB_USER || 'catalog_user',
  password: process.env.DB_PASSWORD || 'catalog_pass123',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Redis client
const redis = Redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
});
redis.on('error', (err) => console.log('Redis Client Error', err));
redis.connect();

// MinIO client
const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT) || 9000,
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(compression());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// File upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'text/csv',
      'application/json',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type'), false);
    }
  }
});

// Initialize database
async function initializeDatabase() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS datasets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        source_type VARCHAR(100) NOT NULL,
        bucket_name VARCHAR(255),
        object_name VARCHAR(500),
        file_size BIGINT,
        file_format VARCHAR(50),
        schema_info JSONB,
        tags TEXT[],
        status VARCHAR(50) DEFAULT 'active',
        created_by VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Database tables initialized');
  } catch (error) {
    console.error('❌ Database initialization error:', error);
  }
}

// HATEOAS links generator
function generateLinks(dataset, req) {
  const baseUrl = `${req.protocol}://${req.get('host')}/api/v1`;
  return {
    self: { href: `${baseUrl}/datasets/${dataset.id}`, method: 'GET' },
    update: { href: `${baseUrl}/datasets/${dataset.id}`, method: 'PUT' },
    delete: { href: `${baseUrl}/datasets/${dataset.id}`, method: 'DELETE' },
    download: { href: `${baseUrl}/datasets/${dataset.id}/download`, method: 'GET' }
  };
}

// Health check
app.get('/health', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {}
  };

  try {
    await db.query('SELECT 1');
    health.services.database = 'healthy';
  } catch (error) {
    health.services.database = 'unhealthy';
    health.status = 'degraded';
  }

  try {
    await redis.ping();
    health.services.cache = 'healthy';
  } catch (error) {
    health.services.cache = 'unhealthy';
    health.status = 'degraded';
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
});

// API info
app.get('/api', (req, res) => {
  res.json({
    name: 'Data Catalog API',
    version: '1.0.0',
    description: 'RESTful API for data catalog management',
    endpoints: {
      datasets: '/api/v1/datasets',
      upload: '/api/v1/datasets/upload',
      health: '/health'
    },
    external_services: {
      spark_ui: 'http://localhost:8080',
      minio_console: 'http://localhost:9001'
    }
  });
});

// List datasets
app.get('/api/v1/datasets', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;

    const result = await db.query(
      'SELECT * FROM datasets WHERE status = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      ['active', limit, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) FROM datasets WHERE status = $1',
      ['active']
    );

    const total = parseInt(countResult.rows[0].count);

    res.json({
      data: result.rows.map(dataset => ({
        ...dataset,
        _links: generateLinks(dataset, req)
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching datasets:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific dataset
app.get('/api/v1/datasets/:id', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM datasets WHERE id = $1 AND status = $2',
      [req.params.id, 'active']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dataset not found' });
    }

    const dataset = result.rows[0];
    res.json({
      ...dataset,
      _links: generateLinks(dataset, req)
    });
  } catch (error) {
    console.error('Error fetching dataset:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload dataset
app.post('/api/v1/datasets/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { name, description, tags, created_by } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Dataset name is required' });
    }

    const objectName = `${uuidv4()}-${req.file.originalname}`;
    const bucketName = 'raw-data';

    // Upload to MinIO
    await minioClient.putObject(
      bucketName,
      objectName,
      req.file.buffer,
      req.file.size,
      {
        'Content-Type': req.file.mimetype,
        'Original-Name': req.file.originalname
      }
    );

    // Save to database
    const insertResult = await db.query(`
      INSERT INTO datasets (
        name, description, source_type, bucket_name, object_name, 
        file_size, file_format, tags, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      name,
      description || '',
      'upload',
      bucketName,
      objectName,
      req.file.size,
      req.file.mimetype === 'text/csv' ? 'CSV' : 'JSON',
      tags ? tags.split(',').map(t => t.trim()) : [],
      created_by || 'anonymous'
    ]);

    const dataset = insertResult.rows[0];

    res.status(201).json({
      message: 'Dataset uploaded successfully',
      dataset: {
        ...dataset,
        _links: generateLinks(dataset, req)
      }
    });

  } catch (error) {
    console.error('Error uploading dataset:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Global error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `The requested endpoint ${req.originalUrl} does not exist`
  });
});

// Start server
async function startServer() {
  try {
    await initializeDatabase();
    
    app.listen(PORT, () => {
      console.log(`🚀 Data Catalog API running on port ${PORT}`);
      console.log(`📊 API Info: http://localhost:${PORT}/api`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
