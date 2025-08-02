#!/usr/bin/env python3
"""
Data Processor - Main Spark application for data processing
"""

from pyspark.sql import SparkSession
from pyspark.sql.functions import *
from pyspark.sql.types import *
import sys
import json

def create_spark_session(app_name="DataProcessor"):
    """Create and configure Spark session"""
    return SparkSession.builder \
        .appName(app_name) \
        .config("spark.sql.adaptive.enabled", "true") \
        .config("spark.sql.adaptive.coalescePartitions.enabled", "true") \
        .config("spark.hadoop.fs.s3a.endpoint", "http://minio:9000") \
        .config("spark.hadoop.fs.s3a.access.key", "minioadmin") \
        .config("spark.hadoop.fs.s3a.secret.key", "minioadmin123") \
        .config("spark.hadoop.fs.s3a.path.style.access", "true") \
        .getOrCreate()

def process_csv_data(spark, input_path, output_path):
    """Process CSV data with basic transformations"""
    print(f"Processing CSV data from {input_path}")
    
    df = spark.read \
        .option("header", "true") \
        .option("inferSchema", "true") \
        .csv(input_path)
    
    total_rows = df.count()
    print(f"Total rows: {total_rows}")
    
    processed_df = df.withColumn("processed_at", current_timestamp()) \
                     .withColumn("data_source", lit("csv_upload")) \
                     .withColumn("processing_job_id", lit(spark.sparkContext.applicationId))
    
    processed_df.write \
        .mode("overwrite") \
        .option("compression", "snappy") \
        .parquet(output_path)
    
    print(f"Data processed and saved to {output_path}")
    return processed_df.schema.json()

def infer_schema(spark, input_path, file_format="csv"):
    """Infer and return schema information"""
    print(f"Inferring schema for {input_path}")
    
    if file_format.lower() == "csv":
        df = spark.read \
            .option("header", "true") \
            .option("inferSchema", "true") \
            .csv(input_path)
    elif file_format.lower() == "json":
        df = spark.read.json(input_path)
    else:
        raise ValueError(f"Unsupported file format: {file_format}")
    
    row_count = df.count()
    column_count = len(df.columns)
    
    schema_info = {
        "row_count": row_count,
        "column_count": column_count,
        "columns": [],
        "schema_json": df.schema.json()
    }
    
    for field in df.schema.fields:
        col_info = {
            "name": field.name,
            "type": str(field.dataType),
            "nullable": field.nullable
        }
        
        if isinstance(field.dataType, (IntegerType, LongType, FloatType, DoubleType)):
            stats = df.select(
                min(col(field.name)).alias("min"),
                max(col(field.name)).alias("max"),
                avg(col(field.name)).alias("avg"),
                count(when(col(field.name).isNull(), 1)).alias("null_count")
            ).collect()[0]
            
            col_info.update({
                "min_value": stats["min"],
                "max_value": stats["max"],
                "avg_value": stats["avg"],
                "null_count": stats["null_count"]
            })
        
        schema_info["columns"].append(col_info)
    
    return schema_info

def main():
    if len(sys.argv) < 3:
        print("Usage: spark-submit data_processor.py <operation> <input_path> [output_path]")
        print("Operations: process, schema")
        sys.exit(1)
    
    operation = sys.argv[1]
    input_path = sys.argv[2]
    output_path = sys.argv[3] if len(sys.argv) > 3 else None
    
    spark = create_spark_session()
    
    try:
        if operation == "process":
            if not output_path:
                print("Output path required for process operation")
                sys.exit(1)
            schema_json = process_csv_data(spark, input_path, output_path)
            print(f"Schema: {schema_json}")
            
        elif operation == "schema":
            file_format = sys.argv[4] if len(sys.argv) > 4 else "csv"
            schema_info = infer_schema(spark, input_path, file_format)
            print(json.dumps(schema_info, indent=2))
            
        else:
            print(f"Unknown operation: {operation}")
            sys.exit(1)
            
    except Exception as e:
        print(f"Error: {str(e)}")
        sys.exit(1)
    finally:
        spark.stop()

if __name__ == "__main__":
    main()
