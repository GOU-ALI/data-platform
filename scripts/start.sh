#!/bin/bash
echo "🚀 Starting Data Platform..."

if [ ! -f ".env" ]; then
    echo "❌ .env file not found. Please run setup.sh first."
    exit 1
fi

echo "📥 Pulling latest Docker images..."
docker-compose pull

echo "🔧 Starting services..."
docker-compose up -d

echo "⏳ Waiting for services to be ready..."
sleep 30

echo "🏥 Checking service health..."
curl -f http://localhost:3000/health || echo "⚠️  API health check failed"

echo ""
echo "✅ Data Platform started successfully!"
echo ""
echo "🔗 Available Services:"
echo "  📊 Data Catalog API:  http://localhost:3000"
echo "  🗄️  MinIO Console:     http://localhost:9001"
echo "  ⚡ Spark Master UI:   http://localhost:8080"
echo "  📈 Grafana:           http://localhost:3001"
echo ""
echo "📚 Quick Commands:"
echo "  make test           # Test the API"
echo "  make upload-sample  # Upload sample data"
echo "  make logs           # View logs"
