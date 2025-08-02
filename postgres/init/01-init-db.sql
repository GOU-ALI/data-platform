-- Create database
CREATE DATABASE data_catalog;

-- Create user
CREATE USER catalog_user WITH PASSWORD 'catalog_pass123';
GRANT ALL PRIVILEGES ON DATABASE data_catalog TO catalog_user;
