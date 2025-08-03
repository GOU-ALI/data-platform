# 🚀 Data Platform - Plateforme de Données Microservices

Une plateforme complète de gestion de données construite avec Apache Spark, MinIO, PostgreSQL, et une API REST moderne pour la gestion de catalogues de données.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Docker](https://img.shields.io/badge/docker-compose-blue.svg)
![Node.js](https://img.shields.io/badge/node.js-18+-green.svg)
![Python](https://img.shields.io/badge/python-3.8+-blue.svg)
![GitHub stars](https://img.shields.io/github/stars/GOU-ALI/data-platform)
![GitHub forks](https://img.shields.io/github/forks/GOU-ALI/data-platform)

## 📋 Table des Matières

- [🏗️ Architecture](#️-architecture)
- [✨ Fonctionnalités](#-fonctionnalités)
- [🚀 Démarrage Rapide](#-démarrage-rapide)
- [📊 Services & Ports](#-services--ports)
- [🔗 API Documentation](#-api-documentation)
- [⚡ Traitement Spark](#-traitement-spark)
- [🛠️ Développement](#️-développement)
- [📈 Monitoring](#-monitoring)
- [🧪 Tests](#-tests)
- [🚢 Déploiement](#-déploiement)
- [🤝 Contribution](#-contribution)

## 🏗️ Architecture

Notre plateforme suit une architecture microservices moderne avec séparation claire des responsabilités.



### 🎯 Flux de Données Simplifié
![Architecture Data Platform](./flux.jpg)


### 🎯 Composants Principaux

- **🔗 Data Catalog API** : API REST complète avec HATEOAS, validation, et cache
- **⚡ Apache Spark** : Cluster de traitement distribué (1 master + 2 workers)
- **📦 MinIO** : Stockage objet S3-compatible pour fichiers de données
- **🗄️ PostgreSQL** : Base de données pour métadonnées et catalogue
- **⚡ Redis** : Cache haute performance pour optimisation API
- **📈 Monitoring** : Stack Prometheus + Grafana pour observabilité

## ✨ Fonctionnalités

### 📊 Gestion de Catalogue de Données
- ✅ **Upload de fichiers** (CSV, JSON, XLSX, TXT)
- ✅ **Métadonnées automatiques** (taille, format, timestamps)
- ✅ **Recherche et filtrage** par nom, tags, format
- ✅ **Pagination intelligente** avec navigation HATEOAS
- ✅ **Versioning** et historique des modifications
- ✅ **Tags personnalisés** pour organisation

### ⚡ Traitement de Données
- 🔍 **Inférence de schéma** automatique
- 📊 **Analyse de qualité** (nulls, duplicatas, types)
- 🔄 **Pipelines ETL** configurables
- 📈 **Métriques de performance** des jobs
- 🔗 **Traçabilité (Data Lineage)** complète

### 🔐 Sécurité & Performance
- 🛡️ **Rate limiting** (1000 req/15min par IP)
- ✅ **Validation stricte** des entrées
- 🚀 **Cache Redis** pour performance
- 🔒 **Headers de sécurité** (Helmet.js)
- 📝 **Logs détaillés** pour audit

### 🌐 API REST Moderne
- 🔗 **HATEOAS** pour auto-découverte
- 📋 **OpenAPI/Swagger** documentation
- 🔄 **Versioning** d'API (/api/v1/)
- ⚡ **Réponses optimisées** avec compression
- 🎯 **Codes de statut HTTP** appropriés

## 🚀 Démarrage Rapide

### Prérequis

- **Docker** & **Docker Compose** (version récente)
- **Git** pour cloner le projet
- **8GB RAM** minimum
- **Ports disponibles** : 3000, 5432, 6379, 8080, 9000, 9001

### Installation en 4 étapes

```bash
# 1. Cloner le projet depuis GitHub
git clone https://github.com/GOU-ALI/data-platform.git
cd data-platform

# 2. Démarrer tous les services
docker-compose up -d

# 3. Attendre que les services démarrent (30-60 secondes)
echo "⏳ Attente du démarrage des services..."
sleep 60

# 4. Vérifier que tout fonctionne
curl http://localhost:3000/health
```

### ⚡ Script de Démarrage Automatique

```bash
#!/bin/bash
# Script de démarrage rapide
echo "🚀 Démarrage de la Data Platform..."

# Cloner le projet
git clone https://github.com/GOU-ALI/data-platform.git
cd data-platform

# Démarrer tous les services
docker-compose up -d

# Attendre le démarrage
echo "⏳ Initialisation des services (60 secondes)..."
sleep 60

# Tests de santé
echo "🧪 Vérification des services..."
curl -f http://localhost:3000/health && echo "✅ API OK"
curl -f http://localhost:9000/minio/health/live && echo "✅ MinIO OK"
curl -f http://localhost:8080 && echo "✅ Spark OK"

echo "🎉 Plateforme démarrée avec succès!"
echo "🌐 Accès: http://localhost:3000"
```

### Première utilisation

```bash
# Télécharger un dataset d'exemple
curl -X POST http://localhost:3000/api/v1/datasets/upload \
  -F "file=@data/samples/customers.csv" \
  -F "name=Données Clients" \
  -F "description=Dataset de test clients" \
  -F "created_by=votre-nom"

# Lister les datasets
curl http://localhost:3000/api/v1/datasets

# Lancer une analyse Spark
docker exec spark-master spark-submit \
  --master spark://spark-master:7077 \
  /opt/bitnami/spark/apps/data_processor.py \
  schema s3a://raw-data/votre-fichier.csv csv
```

## 📊 Services & Ports

| Service | URL | Accès | Identifiants | Description |
|---------|-----|-------|--------------|-------------|
| **🔗 API Catalogue** | http://localhost:3000 | Public | - | Interface principale REST API |
| **🗄️ MinIO Console** | http://localhost:9001 | Admin | `minioadmin` / `minioadmin123` | Gestion stockage fichiers |
| **⚡ Spark Master UI** | http://localhost:8080 | Public | - | Interface cluster Spark |
| **📈 Grafana** | http://localhost:3001 | Admin | `admin` / `admin123` | Dashboards monitoring |
| **🔍 Prometheus** | http://localhost:9090 | Public | - | Métriques système |
| **🗄️ pgAdmin (dev)** | http://localhost:5050 | Admin | `admin@example.com` / `admin123` | Interface PostgreSQL |
| **⚡ Redis Commander (dev)** | http://localhost:8081 | Public | - | Interface Redis |

### 🔗 Accès Rapide aux Services

```bash
# Ouvrir toutes les interfaces dans le navigateur (Linux/Mac)
open http://localhost:3000   # API
open http://localhost:9001   # MinIO
open http://localhost:8080   # Spark
open http://localhost:3001   # Grafana

# Windows
start http://localhost:3000
start http://localhost:9001
start http://localhost:8080
start http://localhost:3001
```

### Accès aux bases de données

```bash
# PostgreSQL - Accès direct
docker exec -it postgres-catalog psql -U catalog_user -d data_catalog

# Redis - Accès direct
docker exec -it redis-cache redis-cli

# MinIO CLI - Gestion fichiers
docker exec -it minio mc ls myminio/
```

## 🔗 API Documentation

### Endpoints Principaux

#### 📋 Gestion des Datasets

```bash
# Lister tous les datasets (avec pagination)
GET /api/v1/datasets?page=1&limit=20&sort=created_at&order=desc

# Obtenir un dataset spécifique
GET /api/v1/datasets/{id}

# Télécharger un dataset
GET /api/v1/datasets/{id}/download

# Supprimer un dataset
DELETE /api/v1/datasets/{id}
```

#### 📤 Upload de Données

```bash
# Upload avec métadonnées complètes
POST /api/v1/datasets/upload
Content-Type: multipart/form-data

Fields:
- file: fichier binaire (CSV, JSON, XLSX, TXT)
- name: nom du dataset (requis)
- description: description détaillée
- tags: tags séparés par virgules
- created_by: nom du créateur
```

#### 🔍 Recherche & Filtrage

```bash
# Recherche par nom ou description
GET /api/v1/datasets?search=customer

# Filtrage par format
GET /api/v1/datasets?file_format=CSV

# Filtrage par tags
GET /api/v1/datasets?tags=sales,marketing

# Combinaison de filtres
GET /api/v1/datasets?search=sales&file_format=JSON&page=2
```

### Exemples de Réponses

#### Dataset avec HATEOAS

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Données Clients",
  "description": "Dataset principal des clients",
  "file_format": "CSV",
  "file_size": 1048576,
  "tags": ["clients", "ventes"],
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z",
  "_links": {
    "self": {"href": "/api/v1/datasets/550e8400-e29b-41d4-a716-446655440000", "method": "GET"},
    "update": {"href": "/api/v1/datasets/550e8400-e29b-41d4-a716-446655440000", "method": "PUT"},
    "delete": {"href": "/api/v1/datasets/550e8400-e29b-41d4-a716-446655440000", "method": "DELETE"},
    "download": {"href": "/api/v1/datasets/550e8400-e29b-41d4-a716-446655440000/download", "method": "GET"}
  }
}
```

#### Liste Paginée

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  },
  "_links": {
    "self": {"href": "/api/v1/datasets?page=1&limit=20"},
    "next": {"href": "/api/v1/datasets?page=2&limit=20"},
    "last": {"href": "/api/v1/datasets?page=8&limit=20"}
  }
}
```

## ⚡ Traitement Spark

### Applications Spark Disponibles

#### 🔍 Inférence de Schéma

```bash
# Analyser la structure d'un fichier CSV
docker exec spark-master spark-submit \
  --master spark://spark-master:7077 \
  /opt/bitnami/spark/apps/data_processor.py \
  schema s3a://raw-data/customers.csv csv

# Résultat : analyse complète des colonnes, types, statistiques
```

#### 📊 Analyse de Qualité

```bash
# Vérifier la qualité des données
docker exec spark-master spark-submit \
  --master spark://spark-master:7077 \
  /opt/bitnami/spark/apps/data_quality.py \
  s3a://raw-data/customers.csv

# Résultat : métriques de qualité, valeurs nulles, duplicatas
```

#### 🔄 Pipeline ETL

```bash
# Transformer et nettoyer les données
docker exec spark-master spark-submit \
  --master spark://spark-master:7077 \
  --executor-memory 2g \
  --total-executor-cores 4 \
  /opt/bitnami/spark/apps/data_processor.py \
  process s3a://raw-data/input.csv s3a://processed-data/output.parquet
```

### Création d'Applications Spark Personnalisées

```python
# spark/apps/mon_pipeline.py
from pyspark.sql import SparkSession
from pyspark.sql.functions import *

def main():
    spark = SparkSession.builder \
        .appName("MonPipelinePersonnalisé") \
        .config("spark.hadoop.fs.s3a.endpoint", "http://minio:9000") \
        .config("spark.hadoop.fs.s3a.access.key", "minioadmin") \
        .config("spark.hadoop.fs.s3a.secret.key", "minioadmin123") \
        .config("spark.hadoop.fs.s3a.path.style.access", "true") \
        .getOrCreate()
    
    # Votre logique de traitement ici
    df = spark.read.csv("s3a://raw-data/input.csv", header=True)
    processed_df = df.filter(col("age") > 18).withColumn("processed_at", current_timestamp())
    processed_df.write.mode("overwrite").parquet("s3a://processed-data/adults.parquet")
    
    spark.stop()

if __name__ == "__main__":
    main()
```

## 🛠️ Développement

### Configuration de l'Environnement de Développement

```bash
# Mode développement avec hot reload
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Développement API local
cd catalog-api
npm install
npm run dev

# Ouvrir dans VS Code avec configuration optimisée
code .
```

### Structure du Projet

```
data-platform/
├── 📁 catalog-api/              # API REST Node.js
│   ├── 📄 server.js            # Serveur principal
│   ├── 📁 src/                 # Code source organisé
│   ├── 📁 tests/               # Tests unitaires
│   └── 📄 Dockerfile           # Image Docker API
├── 📁 spark/                   # Applications Spark
│   ├── 📁 apps/                # Scripts Python Spark
│   └── 📁 data/                # Données temporaires
├── 📁 postgres/                # Configuration PostgreSQL
│   └── 📁 init/                # Scripts d'initialisation
├── 📁 monitoring/              # Configuration monitoring
├── 📁 data/samples/            # Données d'exemple
├── 📁 scripts/                 # Scripts utilitaires
├── 📁 docs/                    # Documentation
└── 📄 docker-compose.yml       # Orchestration services
```

### Commandes de Développement

```bash
# Gestion des services
docker-compose up -d            # Démarrer la plateforme
docker-compose down             # Arrêter la plateforme
docker-compose restart          # Redémarrer
docker-compose logs -f          # Voir les logs
docker-compose ps               # État des services

# Développement
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d  # Mode développement
./scripts/test-api.sh           # Lancer les tests
```

### Tests

```bash
# Tests API
cd catalog-api
npm test

# Tests d'intégration
npm run test:integration

# Tests de charge
ab -n 1000 -c 10 http://localhost:3000/api/v1/datasets

# Coverage
npm run test:coverage
```

## 📈 Monitoring

### Métriques Disponibles

#### 📊 API Metrics
- **Requêtes/seconde** par endpoint
- **Temps de réponse** moyen et P95
- **Taux d'erreur** par code de statut
- **Utilisation cache** Redis

#### ⚡ Spark Metrics
- **Jobs actifs** et terminés
- **Utilisation ressources** (CPU, mémoire)
- **Durée des jobs** et goulots d'étranglement
- **Throughput** de traitement

#### 💾 Infrastructure Metrics
- **PostgreSQL** : connexions, requêtes lentes, stockage
- **MinIO** : objets stockés, I/O, espace utilisé
- **Redis** : hit rate, mémoire, connexions
- **Système** : CPU, RAM, disque, réseau

### Dashboards Grafana

Accédez à http://localhost:3001 avec `admin`/`admin123` pour voir :

- **📊 Vue d'ensemble** : métriques clés de la plateforme
- **🔗 API Performance** : monitoring détaillé de l'API
- **⚡ Spark Jobs** : suivi des traitements de données
- **💾 Infrastructure** : état des services et ressources

### Alertes

Configurez des alertes pour :
- 🚨 **API down** ou temps de réponse > 5s
- 🚨 **Échec de jobs Spark** répétés
- 🚨 **Espace disque** < 10%
- 🚨 **Taux d'erreur API** > 5%

## 🧪 Tests

### Tests Unitaires

```bash
# API Tests
cd catalog-api
npm test

# Couverture de code
npm run test:coverage
```

### Tests d'Intégration

```bash
# Test complet de la plateforme
./scripts/test-api.sh

# Test upload et traitement
curl -X POST http://localhost:3000/api/v1/datasets/upload \
  -F "file=@data/samples/test.csv" \
  -F "name=Test Dataset"
```

### Tests de Performance

```bash
# Tests de charge avec Apache Bench
ab -n 1000 -c 10 http://localhost:3000/api/v1/datasets

# Tests de stress avec wrk
wrk -t12 -c400 -d30s http://localhost:3000/api/v1/datasets
```

## 🚢 Déploiement

### Environnement de Production

```bash
# Variables d'environnement production
export NODE_ENV=production
export POSTGRES_PASSWORD=motdepasse_securise
export MINIO_ROOT_PASSWORD=motdepasse_securise
export JWT_SECRET=cle_jwt_securisee

# Déploiement
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Configuration SSL/TLS

```nginx
# nginx/nginx.conf
server {
    listen 443 ssl;
    server_name votre-domaine.com;
    
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    
    location / {
        proxy_pass http://catalog-api:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Sauvegarde et Restauration

```bash
# Sauvegarde automatique
./scripts/backup.sh

# Restauration
./scripts/restore.sh backup_20240115_120000
```

## 🤝 Contribution

### Comment Contribuer

1. **Fork** le projet
2. **Créer** une branche feature (`git checkout -b feature/AmazingFeature`)
3. **Commit** vos changements (`git commit -m 'Add AmazingFeature'`)
4. **Push** vers la branche (`git push origin feature/AmazingFeature`)
5. **Ouvrir** une Pull Request

### Standards de Code

- **ESLint** et **Prettier** pour JavaScript
- **PEP 8** pour Python
- **Tests unitaires** obligatoires
- **Documentation** mise à jour
- **Commit messages** descriptifs

### Signalement de Bugs

Utilisez les [GitHub Issues](https://github.com/GOU-ALI/data-platform/issues) avec :
- 🐛 **Description** du problème
- 🔄 **Étapes** pour reproduire
- 💻 **Environnement** (OS, Docker version)
- 📝 **Logs** pertinents

## 📄 Licence

Ce projet est sous licence **MIT** - voir le fichier [LICENSE](LICENSE) pour plus de détails.

## 🙏 Remerciements

- [Apache Spark](https://spark.apache.org/) pour le traitement distribué
- [MinIO](https://min.io/) pour le stockage objet
- [PostgreSQL](https://www.postgresql.org/) pour la base de données
- [Redis](https://redis.io/) pour le cache
- [Express.js](https://expressjs.com/) pour l'API REST
- [Docker](https://www.docker.com/) pour la conteneurisation

## 📞 Support

- 📧 **Email** : abdellatif.gouali@gmail.com
- 💬 **GitHub Issues** : [Signaler un problème](https://github.com/GOU-ALI/data-platform/issues)
- 📚 **Documentation** : [Wiki du projet](https://github.com/GOU-ALI/data-platform/wiki)
- 🔗 **LinkedIn** : [Profil professionnel](https://linkedin.com/in/gou-ali)

---

**⭐ Si ce projet vous a été utile, n'hésitez pas à lui donner une étoile !**

**🚀 Happy Data Engineering!**