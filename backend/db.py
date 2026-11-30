import psycopg2
from config import Config

def get_db_connection():
    """Create a shared PostgreSQL connection."""
    return psycopg2.connect(
        dbname=Config.DB_NAME,
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
        host=Config.DB_HOST,
        port=Config.DB_PORT
    )

def ensure_csv_batch_schema(cursor):
    """Create CSV batch schema and apply safe migrations."""

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS csv_upload_batches (
            batch_id VARCHAR(36) PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            filename VARCHAR(255),
            uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            uploaded_count INTEGER NOT NULL DEFAULT 0
        );
    """)

    cursor.execute("""
        ALTER TABLE feedback
        ADD COLUMN IF NOT EXISTS upload_batch_id VARCHAR(36);
    """)

    cursor.execute("""
        ALTER TABLE feedback
        ALTER COLUMN product_name DROP NOT NULL;
    """)

    cursor.execute("""
        ALTER TABLE feedback_analysis
        ADD COLUMN IF NOT EXISTS analyzed_at
        TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_feedback_user_created
        ON feedback(user_id, created_at DESC);
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_feedback_batch
        ON feedback(upload_batch_id);
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_csv_batches_user_uploaded
        ON csv_upload_batches(user_id, uploaded_at DESC);
    """)