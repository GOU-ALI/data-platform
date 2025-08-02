# 🚀 Data Platform

A complete data platform with Apache Spark, MinIO, PostgreSQL, and REST API for data catalog management.

## 🏗️ Architecture

- **Data Catalog API**: RESTful API for managing datasets and metadata
- **Apache Spark**: Distributed data processing engine  
- **MinIO**: S3-compatible object storage
- **PostgreSQL**: Metadata and catalog database
- **Redis**: Caching layer
- **Grafana**: Monitoring and visualization

## 🚀 Quick Start

```bash
# 1. Start the platform
make start

# 2. Test the API
make test

# 3. Upload sample data
make upload-sample

# 4. Access services
open http://localhost:3000    # API
open http://localhost:9001    # MinIO Console
open http://localhost:8080    # Spark UI
```

## 🔗 Service URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| **API** | http://localhost:3000 | - |
| **MinIO Console** | http://localhost:9001 | admin / minioadmin123 |
| **Spark UI** | http://localhost:8080 | - |
| **Grafana** | http://localhost:3001 | admin / admin123 |

## 📚 API Examples

### Upload Dataset
```bash
curl -X POST http://localhost:3000/api/v1/datasets/upload \
  -F "file=@data/samples/customers.csv" \
  -F "name=Customer Data" \
  -F "description=Sample customer dataset"
```

### List Datasets
```bash
curl http://localhost:3000/api/v1/datasets
```

### Get Dataset Details
```bash
curl http://localhost:3000/api/v1/datasets/{dataset-id}
```

## 🛠️ Development

```bash
# Development mode with hot reload
make dev

# Run tests
make test

# View logs
make logs

# Build containers
make build
```

## 📊 Spark Processing

```bash
# Submit Spark job for schema inference
docker exec spark-master spark-submit \
  --master spark://spark-master:7077 \
  /opt/bitnami/spark/apps/data_processor.py \
  schema s3a://raw-data/customers.csv csv

# Submit data quality check
docker exec spark-master spark-submit \
  --master spark://spark-master:7077 \
  /opt/bitnami/spark/apps/data_quality.py \
  s3a://raw-data/customers.csv
```

## 🔧 Available Commands

```bash
make help           # Show all commands
make start          # Start all services
make stop           # Stop all services  
make restart        # Restart services
make build          # Build containers
make clean          # Clean up
make test           # Run tests
make dev            # Development mode
make logs           # View logs
make upload-sample  # Upload test data
```

## 📁 Project Structure

```
data-platform/
├── catalog-api/           # REST API service
├── spark/apps/           # Spark applications
├── postgres/init/        # Database initialization
├── data/samples/         # Sample datasets
├── scripts/             # Utility scripts
├── monitoring/          # Prometheus config
├── .vscode/            # VS Code configuration
├── docker-compose.yml  # Main services
└── Makefile           # Development commands
```

## 🐛 Troubleshooting

### Check Service Status
```bash
make status
docker-compose ps
```

### View Service Logs
```bash
make logs
docker-compose logs catalog-api
docker-compose logs postgres
```

### Reset Everything
```bash
make clean
make build
make start
```

Happy coding! 🚀
