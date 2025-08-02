.PHONY: help setup start stop restart build clean logs test

RED    := \033[31m
GREEN  := \033[32m
YELLOW := \033[33m
BLUE   := \033[34m
RESET  := \033[0m

help:
	@echo "$(BLUE)Data Platform - Available Commands$(RESET)"
	@echo ""
	@echo "  $(GREEN)setup$(RESET)     - Initial project setup"
	@echo "  $(GREEN)start$(RESET)     - Start all services"
	@echo "  $(GREEN)stop$(RESET)      - Stop all services"
	@echo "  $(GREEN)restart$(RESET)   - Restart all services"
	@echo "  $(GREEN)build$(RESET)     - Build all images"
	@echo "  $(GREEN)clean$(RESET)     - Clean containers and volumes"
	@echo "  $(GREEN)logs$(RESET)      - Show logs"
	@echo "  $(GREEN)test$(RESET)      - Run tests"
	@echo "  $(GREEN)dev$(RESET)       - Start development mode"
	@echo "  $(GREEN)status$(RESET)    - Show service status"

start:
	@echo "$(BLUE)🚀 Starting Data Platform...$(RESET)"
	@docker-compose up -d
	@echo "$(GREEN)✅ Services started!$(RESET)"
	@echo "📊 API: http://localhost:3000"
	@echo "🗄️ MinIO: http://localhost:9001"
	@echo "⚡ Spark: http://localhost:8080"

stop:
	@docker-compose down

restart: stop start

build:
	@docker-compose build --no-cache

clean:
	@docker-compose down -v --rmi all

logs:
	@docker-compose logs -f

test:
	@chmod +x scripts/test-api.sh
	@./scripts/test-api.sh

dev:
	@docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

status:
	@docker-compose ps

upload-sample:
	@curl -X POST http://localhost:3000/api/v1/datasets/upload \
		-F "file=@data/samples/customers.csv" \
		-F "name=Sample Customers" \
		-F "description=Sample customer dataset"
