#!/usr/bin/env python3
"""
Data Quality Checker - Spark application for data quality assessment
"""

from pyspark.sql import SparkSession
from pyspark.sql.functions import *
import json
import sys

def create_spark_session():
    return SparkSession.builder \
        .appName("DataQualityChecker") \
        .config("spark.hadoop.fs.s3a.endpoint", "http://minio:9000") \
        .config("spark.hadoop.fs.s3a.access.key", "minioadmin") \
        .config("spark.hadoop.fs.s3a.secret.key", "minioadmin123") \
        .config("spark.hadoop.fs.s3a.path.style.access", "true") \
        .getOrCreate()

def check_data_quality(spark, input_path):
    """Perform comprehensive data quality checks"""
    df = spark.read \
        .option("header", "true") \
        .option("inferSchema", "true") \
        .csv(input_path)
    
    total_rows = df.count()
    quality_report = {
        "total_rows": total_rows,
        "total_columns": len(df.columns),
        "quality_checks": []
    }
    
    for column in df.columns:
        col_type = dict(df.dtypes)[column]
        
        null_count = df.filter(col(column).isNull()).count()
        null_percentage = (null_count / total_rows) * 100 if total_rows > 0 else 0
        
        check_result = {
            "column": column,
            "data_type": col_type,
            "null_count": null_count,
            "null_percentage": null_percentage,
            "issues": []
        }
        
        if null_percentage > 50:
            check_result["issues"].append("High null percentage")
        
        if "id" in column.lower():
            distinct_count = df.select(column).distinct().count()
            if distinct_count < total_rows:
                check_result["issues"].append("Duplicate values in ID column")
                check_result["distinct_count"] = distinct_count
        
        quality_report["quality_checks"].append(check_result)
    
    return quality_report

def main():
    if len(sys.argv) < 2:
        print("Usage: spark-submit data_quality.py <input_path>")
        sys.exit(1)
    
    input_path = sys.argv[1]
    spark = create_spark_session()
    
    try:
        quality_report = check_data_quality(spark, input_path)
        print(json.dumps(quality_report, indent=2))
    except Exception as e:
        print(f"Error: {str(e)}")
        sys.exit(1)
    finally:
        spark.stop()

if __name__ == "__main__":
    main()
