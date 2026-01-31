# MongoDB Backup Service for SWAVE
# Implements daily automated backups to S3-compatible storage

import os
import subprocess
import logging
import boto3
from botocore.exceptions import ClientError
from datetime import datetime, timezone, timedelta
from pathlib import Path
import asyncio
import json

logger = logging.getLogger(__name__)

# Backup configuration from environment
S3_BUCKET = os.environ.get('BACKUP_S3_BUCKET', 'swave-backups')
S3_REGION = os.environ.get('BACKUP_S3_REGION', 'us-east-1')
S3_ENDPOINT = os.environ.get('BACKUP_S3_ENDPOINT')  # For S3-compatible services
AWS_ACCESS_KEY = os.environ.get('AWS_ACCESS_KEY_ID')
AWS_SECRET_KEY = os.environ.get('AWS_SECRET_ACCESS_KEY')
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'ai-growth-os')
BACKUP_RETENTION_DAYS = int(os.environ.get('BACKUP_RETENTION_DAYS', '30'))

# Local backup directory
BACKUP_DIR = Path('/app/backend/backups')
BACKUP_DIR.mkdir(exist_ok=True)

def get_s3_client():
    """Create S3 client with configured credentials"""
    config = {
        'region_name': S3_REGION,
    }
    
    if AWS_ACCESS_KEY and AWS_SECRET_KEY:
        config['aws_access_key_id'] = AWS_ACCESS_KEY
        config['aws_secret_access_key'] = AWS_SECRET_KEY
    
    if S3_ENDPOINT:
        config['endpoint_url'] = S3_ENDPOINT
    
    return boto3.client('s3', **config)

async def create_mongodb_backup() -> dict:
    """
    Create a MongoDB backup using mongodump.
    Returns backup info including filename and size.
    """
    timestamp = datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')
    backup_name = f"swave_backup_{timestamp}"
    backup_path = BACKUP_DIR / backup_name
    archive_path = BACKUP_DIR / f"{backup_name}.gz"
    
    try:
        # Run mongodump
        cmd = [
            'mongodump',
            '--uri', MONGO_URL,
            '--db', DB_NAME,
            '--out', str(backup_path),
            '--gzip'
        ]
        
        logger.info(f"Starting MongoDB backup: {backup_name}")
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        stdout, stderr = await process.communicate()
        
        if process.returncode != 0:
            error_msg = stderr.decode() if stderr else "Unknown error"
            logger.error(f"Backup failed: {error_msg}")
            return {
                "success": False,
                "error": error_msg,
                "timestamp": timestamp
            }
        
        # Create tar archive of the backup directory
        import tarfile
        tar_path = BACKUP_DIR / f"{backup_name}.tar.gz"
        
        with tarfile.open(tar_path, "w:gz") as tar:
            tar.add(backup_path, arcname=backup_name)
        
        # Get file size
        file_size = tar_path.stat().st_size
        file_size_mb = round(file_size / (1024 * 1024), 2)
        
        # Clean up uncompressed backup directory
        import shutil
        shutil.rmtree(backup_path, ignore_errors=True)
        
        logger.info(f"Backup created successfully: {tar_path} ({file_size_mb} MB)")
        
        return {
            "success": True,
            "filename": f"{backup_name}.tar.gz",
            "local_path": str(tar_path),
            "size_bytes": file_size,
            "size_mb": file_size_mb,
            "timestamp": timestamp
        }
        
    except Exception as e:
        logger.error(f"Backup creation error: {e}")
        return {
            "success": False,
            "error": str(e),
            "timestamp": timestamp
        }

async def upload_to_s3(local_path: str, s3_key: str) -> dict:
    """
    Upload backup file to S3-compatible storage.
    """
    if not AWS_ACCESS_KEY or not AWS_SECRET_KEY:
        logger.warning("S3 credentials not configured, skipping upload")
        return {
            "success": False,
            "error": "S3 credentials not configured",
            "uploaded": False
        }
    
    try:
        s3_client = get_s3_client()
        
        # Check if bucket exists, create if not
        try:
            s3_client.head_bucket(Bucket=S3_BUCKET)
        except ClientError:
            logger.info(f"Creating bucket: {S3_BUCKET}")
            s3_client.create_bucket(Bucket=S3_BUCKET)
        
        # Upload file
        logger.info(f"Uploading {local_path} to s3://{S3_BUCKET}/{s3_key}")
        
        s3_client.upload_file(
            local_path,
            S3_BUCKET,
            s3_key,
            ExtraArgs={
                'ContentType': 'application/gzip',
                'Metadata': {
                    'backup-date': datetime.now(timezone.utc).isoformat(),
                    'database': DB_NAME
                }
            }
        )
        
        logger.info(f"Upload successful: s3://{S3_BUCKET}/{s3_key}")
        
        return {
            "success": True,
            "uploaded": True,
            "bucket": S3_BUCKET,
            "key": s3_key,
            "url": f"s3://{S3_BUCKET}/{s3_key}"
        }
        
    except ClientError as e:
        error_code = e.response.get('Error', {}).get('Code', 'Unknown')
        logger.error(f"S3 upload error: {error_code} - {e}")
        return {
            "success": False,
            "error": f"S3 error: {error_code}",
            "uploaded": False
        }
    except Exception as e:
        logger.error(f"Upload error: {e}")
        return {
            "success": False,
            "error": str(e),
            "uploaded": False
        }

async def cleanup_old_backups() -> dict:
    """
    Remove backups older than retention period.
    Cleans both local and S3 storage.
    """
    cutoff_date = datetime.now(timezone.utc) - timedelta(days=BACKUP_RETENTION_DAYS)
    deleted_local = 0
    deleted_s3 = 0
    
    # Clean local backups
    for backup_file in BACKUP_DIR.glob("swave_backup_*.tar.gz"):
        try:
            # Parse timestamp from filename
            timestamp_str = backup_file.stem.replace("swave_backup_", "").replace(".tar", "")
            file_date = datetime.strptime(timestamp_str, '%Y%m%d_%H%M%S').replace(tzinfo=timezone.utc)
            
            if file_date < cutoff_date:
                backup_file.unlink()
                deleted_local += 1
                logger.info(f"Deleted old local backup: {backup_file.name}")
        except Exception as e:
            logger.warning(f"Error processing backup file {backup_file}: {e}")
    
    # Clean S3 backups
    if AWS_ACCESS_KEY and AWS_SECRET_KEY:
        try:
            s3_client = get_s3_client()
            paginator = s3_client.get_paginator('list_objects_v2')
            
            for page in paginator.paginate(Bucket=S3_BUCKET, Prefix='backups/'):
                for obj in page.get('Contents', []):
                    try:
                        key = obj['Key']
                        last_modified = obj['LastModified']
                        
                        if last_modified.replace(tzinfo=timezone.utc) < cutoff_date:
                            s3_client.delete_object(Bucket=S3_BUCKET, Key=key)
                            deleted_s3 += 1
                            logger.info(f"Deleted old S3 backup: {key}")
                    except Exception as e:
                        logger.warning(f"Error deleting S3 object: {e}")
        except Exception as e:
            logger.error(f"S3 cleanup error: {e}")
    
    return {
        "deleted_local": deleted_local,
        "deleted_s3": deleted_s3,
        "retention_days": BACKUP_RETENTION_DAYS
    }

async def run_daily_backup() -> dict:
    """
    Run the complete daily backup process:
    1. Create MongoDB dump
    2. Upload to S3
    3. Clean up old backups
    4. Log results
    """
    logger.info("Starting daily backup process...")
    
    results = {
        "started_at": datetime.now(timezone.utc).isoformat(),
        "backup": None,
        "upload": None,
        "cleanup": None,
        "success": False
    }
    
    # Step 1: Create backup
    backup_result = await create_mongodb_backup()
    results["backup"] = backup_result
    
    if not backup_result.get("success"):
        logger.error(f"Backup failed: {backup_result.get('error')}")
        results["completed_at"] = datetime.now(timezone.utc).isoformat()
        return results
    
    # Step 2: Upload to S3
    s3_key = f"backups/{backup_result['filename']}"
    upload_result = await upload_to_s3(backup_result['local_path'], s3_key)
    results["upload"] = upload_result
    
    # Step 3: Cleanup old backups
    cleanup_result = await cleanup_old_backups()
    results["cleanup"] = cleanup_result
    
    # Final status
    results["success"] = backup_result.get("success", False)
    results["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    # Log summary
    if results["success"]:
        logger.info(f"Daily backup completed successfully: {backup_result['filename']} ({backup_result['size_mb']} MB)")
    else:
        logger.error("Daily backup completed with errors")
    
    return results

async def get_backup_status() -> dict:
    """Get the status of backups for admin dashboard"""
    local_backups = []
    
    for backup_file in sorted(BACKUP_DIR.glob("swave_backup_*.tar.gz"), reverse=True):
        try:
            stat = backup_file.stat()
            local_backups.append({
                "filename": backup_file.name,
                "size_mb": round(stat.st_size / (1024 * 1024), 2),
                "created_at": datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat()
            })
        except Exception:
            pass
    
    s3_backups = []
    if AWS_ACCESS_KEY and AWS_SECRET_KEY:
        try:
            s3_client = get_s3_client()
            response = s3_client.list_objects_v2(Bucket=S3_BUCKET, Prefix='backups/', MaxKeys=10)
            
            for obj in response.get('Contents', []):
                s3_backups.append({
                    "key": obj['Key'],
                    "size_mb": round(obj['Size'] / (1024 * 1024), 2),
                    "last_modified": obj['LastModified'].isoformat()
                })
        except Exception as e:
            logger.warning(f"Could not list S3 backups: {e}")
    
    return {
        "local_backups": local_backups[:10],
        "s3_backups": s3_backups,
        "s3_configured": bool(AWS_ACCESS_KEY and AWS_SECRET_KEY),
        "retention_days": BACKUP_RETENTION_DAYS,
        "backup_directory": str(BACKUP_DIR)
    }
