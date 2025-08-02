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

// Redis client - CORRECTION ICI
const redis = Redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || 'redis',  // Utilise 'redis' au lieu de 'localhost'
    port: process.env.REDIS_PORT || 6379
  },
  retry_strategy: (options) => {
    if (options.error && options.error.code === 'ECONNREFUSED') {
      console.log('Redis connection refused, retrying...');
      return Math.min(options.attempt * 100, 3000);
    }
    if (options.total_retry_time > 1000 * 60 * 60) {
      return new Error('Retry time exhausted');
    }
    return Math.min(options.attempt * 100, 3000);
  }
});

redis.on('error', (err) => {
  console.log('Redis Client Error', err);
  // Ne pas arrêter l'application si Redis n'est pas disponible
});

redis.on('connect', () => {
  console.log('✅ Redis connected successfully');
});

redis.on('ready', () => {
  console.log('✅ Redis ready to use');
});

// Connexion Redis avec gestion d'erreur
async function connectRedis() {
  try {
    await redis.connect();
    console.log('✅ Redis connection established');
  } catch (error) {
    console.warn('⚠️ Redis connection failed, continuing without cache:', error.message);
  }
}

connectRedis();

// MinIO client
const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || 'minio',  // Utilise 'minio' au lieu de 'localhost'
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

// File upload configuration - CORRIGÉ POUR ACCEPTER PLUS DE TYPES
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    console.log('=== UPLOAD DEBUG ===');
    console.log('Original name:', file.originalname);
    console.log('MIME type:', file.mimetype);
    
    // Types MIME acceptés - VERSION ÉLARGIE
    const allowedTypes = [
      'text/csv',
      'application/csv',
      'text/comma-separated-values',
      'application/json',
      'text/json',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/tab-separated-values',
      'application/octet-stream'  // Pour les fichiers avec MIME type générique
    ];
    
    // Vérification par extension de fichier
    const fileExtension = file.originalname.toLowerCase().split('.').pop();
    const allowedExtensions = ['csv', 'json', 'txt', 'xlsx', 'xls', 'tsv'];
    
    const isMimeTypeAllowed = allowedTypes.includes(file.mimetype);
    const isExtensionAllowed = allowedExtensions.includes(fileExtension);
    
    console.log('MIME type allowed:', isMimeTypeAllowed);
    console.log('Extension allowed:', isExtensionAllowed);
    console.log('File extension:', fileExtension);
    
    // Accepter si soit le MIME type soit l'extension est valide
    if (isMimeTypeAllowed || isExtensionAllowed) {
      console.log('✅ File accepted');
      cb(null, true);
    } else {
      console.log('❌ File rejected');
      console.log('Available MIME types:', allowedTypes);
      console.log('Available extensions:', allowedExtensions);
      cb(new Error(`Unsupported file type: ${file.mimetype} (.${fileExtension})`), false);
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

// Cache helper avec gestion d'erreur
async function getFromCache(key) {
  try {
    if (!redis.isReady) return null;
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.warn('Cache get error:', error.message);
    return null;
  }
}

async function setCache(key, data, ttl = 300) {
  try {
    if (!redis.isReady) return;
    await redis.setEx(key, ttl, JSON.stringify(data));
  } catch (error) {
    console.warn('Cache set error:', error.message);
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

  // Check database
  try {
    await db.query('SELECT 1');
    health.services.database = 'healthy';
  } catch (error) {
    health.services.database = 'unhealthy';
    health.status = 'degraded';
  }

  // Check Redis
  try {
    if (redis.isReady) {
      await redis.ping();
      health.services.cache = 'healthy';
    } else {
      health.services.cache = 'connecting';
    }
  } catch (error) {
    health.services.cache = 'unhealthy';
    // Ne pas marquer comme dégradé pour Redis
  }

  // Check MinIO
  try {
    await minioClient.listBuckets();
    health.services.storage = 'healthy';
  } catch (error) {
    health.services.storage = 'unhealthy';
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

    // Try cache first
    const cacheKey = `datasets:${page}:${limit}`;
    let cached = await getFromCache(cacheKey);
    
    if (cached) {
      return res.json(cached);
    }

    const result = await db.query(
      'SELECT * FROM datasets WHERE status = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      ['active', limit, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) FROM datasets WHERE status = $1',
      ['active']
    );

    const total = parseInt(countResult.rows[0].count);

    const response = {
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
    };

    // Cache for 5 minutes
    await setCache(cacheKey, response, 300);

    res.json(response);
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

// Upload dataset - AMÉLIORÉ AVEC PLUS DE DEBUG ET GESTION D'ERREUR
app.post('/api/v1/datasets/upload', upload.single('file'), async (req, res) => {
  try {
    console.log('=== UPLOAD REQUEST DEBUG ===');
    console.log('File received:', req.file ? 'YES' : 'NO');
    console.log('Request body:', req.body);
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    console.log('File details:', {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      buffer_length: req.file.buffer ? req.file.buffer.length : 0
    });

    const { name, description, tags, created_by } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Dataset name is required' });
    }

    const objectName = `${uuidv4()}-${req.file.originalname}`;
    const bucketName = 'raw-data';

    console.log('Attempting MinIO upload:', { bucketName, objectName });

    // Vérifier si le bucket existe et le créer si nécessaire
    try {
      const bucketExists = await minioClient.bucketExists(bucketName);
      if (!bucketExists) {
        console.log(`Creating bucket: ${bucketName}`);
        await minioClient.makeBucket(bucketName);
      }
    } catch (bucketError) {
      console.warn('Bucket check/creation warning:', bucketError.message);
    }

    // Upload to MinIO
    try {
      await minioClient.putObject(
        bucketName,
        objectName,
        req.file.buffer,
        req.file.size,
        {
          'Content-Type': req.file.mimetype,
          'Original-Name': req.file.originalname,
          'Upload-Date': new Date().toISOString()
        }
      );
      console.log('✅ MinIO upload successful');
    } catch (minioError) {
      console.error('❌ MinIO upload error:', minioError);
      return res.status(500).json({ 
        error: 'File upload failed', 
        details: minioError.message 
      });
    }

    // Déterminer le format de fichier de manière plus robuste
    let fileFormat = 'UNKNOWN';
    const fileName = req.file.originalname.toLowerCase();
    const mimeType = req.file.mimetype.toLowerCase();
    
    if (mimeType.includes('csv') || fileName.endsWith('.csv')) {
      fileFormat = 'CSV';
    } else if (mimeType.includes('json') || fileName.endsWith('.json')) {
      fileFormat = 'JSON';
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      fileFormat = 'XLSX';
    } else if (fileName.endsWith('.txt')) {
      fileFormat = 'TXT';
    }

    console.log('Determined file format:', fileFormat);
    console.log('Saving to database...');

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
      fileFormat,
      tags ? tags.split(',').map(t => t.trim()) : [],
      created_by || 'anonymous'
    ]);

    const dataset = insertResult.rows[0];
    console.log('✅ Database save successful, dataset ID:', dataset.id);

    // Invalidate cache
    try {
      // Supprimer les clés de cache des datasets
      const cacheKeys = await redis.keys('datasets:*');
      if (cacheKeys.length > 0) {
        await redis.del(cacheKeys);
      }
    } catch (cacheError) {
      console.warn('Cache invalidation warning:', cacheError.message);
    }

    res.status(201).json({
      message: 'Dataset uploaded successfully',
      dataset: {
        ...dataset,
        _links: generateLinks(dataset, req)
      },
      debug: {
        file_uploaded: true,
        database_saved: true,
        minio_location: `${bucketName}/${objectName}`
      }
    });

  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed', 
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Global error:', error);
  
  // Gestion spéciale des erreurs Multer
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large (max 100MB)' });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Unexpected field name. Use "file".' });
    }
  }
  
  // Erreur de type de fichier
  if (error.message && error.message.includes('Unsupported file type')) {
    return res.status(400).json({ 
      error: 'Unsupported file type',
      message: error.message,
      supported_formats: ['CSV', 'JSON', 'TXT', 'XLSX', 'XLS']
    });
  }
  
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
      console.log(`📤 Upload endpoint: http://localhost:${PORT}/api/v1/datasets/upload`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();