#!/bin/bash
echo "🧪 Testing Data Platform API..."

BASE_URL="http://localhost:3000"

echo "1. Testing health endpoint..."
curl -f $BASE_URL/health && echo " ✅" || echo " ❌"

echo "2. Testing API info..."
curl -f $BASE_URL/api && echo " ✅" || echo " ❌"

echo "3. Testing dataset list..."
curl -f $BASE_URL/api/v1/datasets && echo " ✅" || echo " ❌"

echo "4. Uploading test dataset..."
if [ -f "data/samples/customers.csv" ]; then
    curl -X POST $BASE_URL/api/v1/datasets/upload \
         -F "file=@data/samples/customers.csv" \
         -F "name=Test Customers" \
         -F "description=Test customer dataset" \
         -F "created_by=test-user" && echo " ✅" || echo " ❌"
else
    echo "Sample file not found ❌"
fi

echo ""
echo "✅ API tests completed"
