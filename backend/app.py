import psycopg2

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from psycopg2.extras import RealDictCursor, Json

from db import get_db_connection, ensure_csv_batch_schema
from main import main_bp, analyze_feedback_with_ai

app = Flask(__name__)
CORS(app)

# Register AI, CSV and Dashboard APIs
app.register_blueprint(main_bp)

# ==========================================
# DATABASE INITIALIZATION / MIGRATION
# ==========================================

def initialize_database():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        ensure_csv_batch_schema(cursor)

        connection.commit()
        print("Database schema initialized successfully.")

    except Exception as error:

        if connection:
            connection.rollback()

        print("Database Initialization Error:", error)
        raise

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# ==========================================
# FILTER CONFIGURATION
# ==========================================

DATE_RANGES = {
    "1d": ("1 day", "Last 1 Day"),
    "3d": ("3 days", "Last 3 Days"),
    "7d": ("7 days", "Last 7 Days"),
    "14d": ("14 days", "Last 2 Weeks"),
    "1m": ("30 days", "Last 1 Month"),
    "3m": ("90 days", "Last 3 Months"),
    "all": (None, "All Time")
}

def get_filter_values():

    date_range = request.args.get("range", "all").lower()
    view_mode = request.args.get("view", "all").lower()

    if date_range not in DATE_RANGES:
        date_range = "all"

    if view_mode not in ("all", "latest"):
        view_mode = "all"

    return date_range, view_mode

def build_feedback_filter(cursor, user_id, date_range, view_mode):

    conditions = ["f.user_id = %s"]
    params = [user_id]

    interval_value = DATE_RANGES[date_range][0]

    if interval_value:
        conditions.append("""
            f.created_at >= CURRENT_TIMESTAMP - (%s)::interval
        """)
        params.append(interval_value)

    if view_mode == "latest":

        cursor.execute("""
            SELECT batch_id
            FROM csv_upload_batches
            WHERE user_id = %s
            ORDER BY uploaded_at DESC, batch_id DESC
            LIMIT 1;
        """, (user_id,))

        latest_batch = cursor.fetchone()

        if latest_batch:
            conditions.append("f.upload_batch_id = %s")
            params.append(latest_batch["batch_id"])
        else:
            conditions.append("1 = 0")

    return " AND ".join(conditions), params

# ==========================================
# HOME API
# ==========================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "ProductPulse AI Backend is running!"
    }), 200

# ==========================================
# DATABASE HEALTH CHECK
# ==========================================

@app.route("/api/health", methods=["GET"])
def health_check():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("SELECT version();")
        db_version = cursor.fetchone()[0]

        return jsonify({
            "status": "success",
            "message": "PostgreSQL connected successfully!",
            "database": "productpulse_db",
            "version": db_version
        }), 200

    except Exception as error:

        print("Health Check Error:", error)

        return jsonify({
            "status": "error",
            "message": "Database connection failed."
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# ==========================================
# SIGNUP API
# ==========================================

@app.route("/api/signup", methods=["POST"])
def signup():

    connection = None
    cursor = None

    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({
                "status": "error",
                "message": "Invalid request data."
            }), 400

        full_name = data.get("full_name", "").strip()
        email = data.get("email", "").strip().lower()
        password = data.get("password", "")

        if not full_name or not email or not password:
            return jsonify({
                "status": "error",
                "message": "All fields are required."
            }), 400

        if len(password) < 8:
            return jsonify({
                "status": "error",
                "message": "Password must be at least 8 characters long."
            }), 400

        password_hash = generate_password_hash(password)

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO users (full_name, email, password_hash)
            VALUES (%s, %s, %s)
            RETURNING id;
        """, (full_name, email, password_hash))

        user_id = cursor.fetchone()[0]
        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Account created successfully!",
            "user_id": user_id
        }), 201

    except psycopg2.errors.UniqueViolation:

        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": "Email already registered. Please login."
        }), 409

    except Exception as error:

        if connection:
            connection.rollback()

        print("Signup Error:", error)

        return jsonify({
            "status": "error",
            "message": "Something went wrong. Please try again."
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# ==========================================
# LOGIN API
# ==========================================

@app.route("/api/login", methods=["POST"])
def login():

    connection = None
    cursor = None

    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({
                "status": "error",
                "message": "Invalid request data."
            }), 400

        email = data.get("email", "").strip().lower()
        password = data.get("password", "")

        if not email or not password:
            return jsonify({
                "status": "error",
                "message": "Email and password are required."
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT id, full_name, email, password_hash
            FROM users
            WHERE email = %s;
        """, (email,))

        user = cursor.fetchone()

        if user is None:
            return jsonify({
                "status": "error",
                "message": "Invalid email or password."
            }), 401

        user_id, full_name, user_email, stored_password_hash = user

        if not check_password_hash(stored_password_hash, password):
            return jsonify({
                "status": "error",
                "message": "Invalid email or password."
            }), 401

        return jsonify({
            "status": "success",
            "message": f"Welcome back, {full_name}!",
            "user": {
                "id": user_id,
                "full_name": full_name,
                "email": user_email
            }
        }), 200

    except Exception as error:

        print("Login Error:", error)

        return jsonify({
            "status": "error",
            "message": "Something went wrong. Please try again."
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# ==========================================
# SUBMIT MANUAL FEEDBACK
# ==========================================

@app.route("/api/feedback", methods=["POST"])
def submit_feedback():

    connection = None
    cursor = None

    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({
                "status": "error",
                "message": "Invalid request data."
            }), 400

        user_id = data.get("user_id")
        feedback_text = data.get("feedback_text", "")
        product_name = data.get("product_name", "")
        source = data.get("source", "Manual")

        if user_id is None or str(user_id).strip() == "":
            return jsonify({
                "status": "error",
                "message": "User ID is required."
            }), 400

        try:
            user_id = int(user_id)
        except (ValueError, TypeError):
            return jsonify({
                "status": "error",
                "message": "User ID must be a valid integer."
            }), 400

        if user_id <= 0:
            return jsonify({
                "status": "error",
                "message": "User ID must be greater than zero."
            }), 400

        if not isinstance(feedback_text, str):
            return jsonify({
                "status": "error",
                "message": "Feedback must be text."
            }), 400

        feedback_text = feedback_text.strip()

        if not feedback_text:
            return jsonify({
                "status": "error",
                "message": "Feedback is required."
            }), 400

        if len(feedback_text) > 10000:
            return jsonify({
                "status": "error",
                "message": "Feedback cannot exceed 10000 characters."
            }), 400

        if not isinstance(product_name, str):
            product_name = ""

        product_name = product_name.strip() or None

        if not isinstance(source, str):
            source = "Manual"

        source = source.strip() or "Manual"

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM users WHERE id = %s;",
            (user_id,)
        )

        if cursor.fetchone() is None:
            return jsonify({
                "status": "error",
                "message": "User not found. Please login first."
            }), 404

        cursor.execute("""
            INSERT INTO feedback (
                user_id, feedback_text, product_name, source
            )
            VALUES (%s, %s, %s, %s)
            RETURNING id;
        """, (
            user_id, feedback_text, product_name, source
        ))

        feedback_id = cursor.fetchone()[0]

        analysis = analyze_feedback_with_ai(
            feedback_text, product_name
        )

        cursor.execute("""
            INSERT INTO feedback_analysis (
                feedback_id, sentiment, emotion, category,
                summary, detected_issues, suggestions
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s);
        """, (
            feedback_id,
            analysis["sentiment"],
            analysis["emotion"],
            analysis["category"],
            analysis["summary"],
            Json(analysis["detected_issues"]),
            Json(analysis["suggestions"])
        ))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Feedback submitted and analyzed successfully!",
            "feedback_id": feedback_id,
            "analysis": analysis
        }), 201

    except Exception as error:

        if connection:
            connection.rollback()

        print("Feedback API Error:", error)

        return jsonify({
            "status": "error",
            "message": "Feedback analysis failed. Please check backend logs."
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# ==========================================
# GET FEEDBACK BY USER + FILTERS
# ==========================================

@app.route("/api/feedback", methods=["GET"])
def get_feedback():

    connection = None
    cursor = None

    try:
        user_id = request.args.get("user_id", type=int)

        if not user_id or user_id <= 0:
            return jsonify({
                "status": "error",
                "message": "Valid User ID is required."
            }), 400

        date_range, view_mode = get_filter_values()

        connection = get_db_connection()
        cursor = connection.cursor(cursor_factory=RealDictCursor)

        ensure_csv_batch_schema(cursor)

        where_clause, params = build_feedback_filter(
            cursor, user_id, date_range, view_mode
        )

        cursor.execute(f"""
            SELECT
                f.id AS feedback_id,
                f.user_id,
                f.feedback_text,
                f.product_name,
                f.source,
                f.created_at,
                f.upload_batch_id,
                a.sentiment,
                a.emotion,
                a.category,
                a.summary,
                a.detected_issues,
                a.suggestions,
                a.analyzed_at
            FROM feedback f
            LEFT JOIN feedback_analysis a
                ON f.id = a.feedback_id
            WHERE {where_clause}
            ORDER BY f.created_at DESC;
        """, params)

        feedback_records = cursor.fetchall()

        cursor.execute("""
            SELECT batch_id, filename, uploaded_at, uploaded_count
            FROM csv_upload_batches
            WHERE user_id = %s
            ORDER BY uploaded_at DESC, batch_id DESC
            LIMIT 1;
        """, (user_id,))

        latest_batch = cursor.fetchone()

        connection.commit()

        return jsonify({
            "status": "success",
            "total_feedback": len(feedback_records),
            "range": date_range,
            "range_label": DATE_RANGES[date_range][1],
            "view": view_mode,
            "latest_batch": latest_batch,
            "feedback": feedback_records
        }), 200

    except Exception as error:

        if connection:
            connection.rollback()

        print("Get Feedback Error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to retrieve feedback."
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# RUN SERVER

if __name__ == "__main__":

    initialize_database()

    app.run(debug=True, port=5000)