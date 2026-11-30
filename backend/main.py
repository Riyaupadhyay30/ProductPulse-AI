import csv
import io
import uuid
import json

from flask import Blueprint, jsonify, request
from psycopg2.extras import RealDictCursor, Json
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

from db import get_db_connection, ensure_csv_batch_schema


main_bp = Blueprint("main", __name__)
sentiment_analyzer = SentimentIntensityAnalyzer()


# ==========================================
# DATE RANGE CONFIGURATION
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
# LOCAL AI FEEDBACK ANALYSIS
# ==========================================

def analyze_feedback_with_ai(feedback_text, product_name=None):

    text = feedback_text.strip()
    lower_text = text.lower()

    # SENTIMENT

    scores = sentiment_analyzer.polarity_scores(text)
    compound = scores["compound"]

    if compound >= 0.05:
        sentiment = "Positive"
    elif compound <= -0.05:
        sentiment = "Negative"
    else:
        sentiment = "Neutral"

    # EMOTION

    emotion_rules = {
        "Anger": [
            "angry", "furious", "hate", "annoying",
            "frustrating", "worst", "terrible"
        ],
        "Frustration": [
            "frustrated", "disappointed", "upset",
            "unfortunately", "irritated"
        ],
        "Joy": [
            "happy", "love", "excellent", "amazing",
            "wonderful", "awesome", "fantastic"
        ],
        "Confusion": [
            "confused", "unclear", "don't understand",
            "difficult", "complicated"
        ],
        "Satisfaction": [
            "thank", "appreciate", "satisfied",
            "helpful", "easy to use"
        ]
    }

    emotion = "Neutral"

    for emotion_name, keywords in emotion_rules.items():
        if any(word in lower_text for word in keywords):
            emotion = emotion_name
            break

    if emotion == "Neutral":
        if sentiment == "Positive":
            emotion = "Satisfaction"
        elif sentiment == "Negative":
            emotion = "Disappointment"

    # CATEGORY

    category_rules = {
        "Bug / Technical Issue": [
            "crash", "bug", "error", "broken",
            "not working", "freeze", "failed",
            "failure", "exception"
        ],
        "Performance": [
            "slow", "lag", "loading", "speed",
            "performance", "latency"
        ],
        "UI / UX": [
            "design", "interface", "layout",
            "navigation", "look", "appearance",
            "user friendly", "ui", "ux"
        ],
        "Feature Request": [
            "feature", "wish", "would like",
            "suggest", "please add", "missing functionality"
        ],
        "Customer Support": [
            "support", "customer service",
            "customer care", "response time"
        ],
        "Pricing": [
            "price", "pricing", "cost",
            "expensive", "subscription", "affordable"
        ],
        "Security": [
            "security", "privacy", "password",
            "data leak", "vulnerability"
        ]
    }

    category = "General Feedback"

    for category_name, keywords in category_rules.items():
        if any(word in lower_text for word in keywords):
            category = category_name
            break

    # ISSUE DETECTION

    issue_rules = {
        "Application crash or error": [
            "crash", "error", "broken", "failed",
            "failure", "exception"
        ],
        "Slow performance": [
            "slow", "lag", "loading", "latency"
        ],
        "Usability problem": [
            "confusing", "difficult", "unclear",
            "complicated"
        ],
        "Feature limitation": [
            "missing feature", "wish",
            "would like", "please add"
        ],
        "Customer support problem": [
            "support", "customer care", "no response"
        ],
        "High pricing": [
            "expensive", "high price", "costly"
        ],
        "Security concern": [
            "security", "privacy", "data leak", "vulnerability"
        ]
    }

    detected_issues = []

    for issue_name, keywords in issue_rules.items():
        if any(word in lower_text for word in keywords):
            detected_issues.append(issue_name)

    # SUGGESTIONS

    suggestion_rules = {
        "Bug / Technical Issue":
            "Investigate the technical issue and improve error handling.",
        "Performance":
            "Optimize application performance and reduce loading time.",
        "UI / UX":
            "Improve interface design and navigation.",
        "Feature Request":
            "Evaluate the requested feature for future development.",
        "Customer Support":
            "Improve customer support response time and resolution quality.",
        "Pricing":
            "Review pricing plans and communicate their value clearly.",
        "Security":
            "Review security controls and strengthen data protection.",
        "General Feedback":
            "Review this feedback to identify improvement opportunities."
    }

    suggestions = [
        suggestion_rules.get(category, suggestion_rules["General Feedback"])
    ]

    if sentiment == "Negative":
        suggestions.append(
            "Prioritize this feedback to improve customer satisfaction."
        )
    elif sentiment == "Positive":
        suggestions.append(
            "Maintain the current experience and continue monitoring feedback."
        )

    summary = text[:250]

    if len(text) > 250:
        summary += "..."

    return {
        "sentiment": sentiment,
        "emotion": emotion,
        "category": category,
        "summary": summary,
        "detected_issues": detected_issues,
        "suggestions": suggestions
    }


# ==========================================
# CSV BULK UPLOAD API
# ==========================================

@main_bp.route("/api/feedback/upload-csv", methods=["POST"])
def upload_feedback_csv():

    connection = None
    cursor = None

    try:
        user_id = request.form.get("user_id", "").strip()

        if not user_id:
            return jsonify({
                "status": "error",
                "message": "User ID is required."
            }), 400

        try:
            user_id = int(user_id)
        except (ValueError, TypeError):
            return jsonify({
                "status": "error",
                "message": "Invalid User ID."
            }), 400

        if user_id <= 0:
            return jsonify({
                "status": "error",
                "message": "Invalid User ID."
            }), 400

        if "file" not in request.files:
            return jsonify({
                "status": "error",
                "message": "Please upload a CSV file."
            }), 400

        file = request.files["file"]

        if not file.filename:
            return jsonify({
                "status": "error",
                "message": "No file selected."
            }), 400

        if not file.filename.lower().endswith(".csv"):
            return jsonify({
                "status": "error",
                "message": "Only CSV files are allowed."
            }), 400

        try:
            csv_content = file.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return jsonify({
                "status": "error",
                "message": "CSV must use UTF-8 encoding."
            }), 400

        csv_reader = csv.DictReader(io.StringIO(csv_content))

        if not csv_reader.fieldnames:
            return jsonify({
                "status": "error",
                "message": "CSV file is empty."
            }), 400

        csv_reader.fieldnames = [
            name.strip().lower() if name else ""
            for name in csv_reader.fieldnames
        ]

        required_columns = {"product_name", "feedback_text"}

        if not required_columns.issubset(set(csv_reader.fieldnames)):
            return jsonify({
                "status": "error",
                "message": (
                    "CSV must contain product_name "
                    "and feedback_text columns."
                )
            }), 400

        rows = list(csv_reader)

        if not rows:
            return jsonify({
                "status": "error",
                "message": "CSV contains no feedback records."
            }), 400

        if len(rows) > 500:
            return jsonify({
                "status": "error",
                "message": "Maximum 500 feedback records allowed per upload."
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        ensure_csv_batch_schema(cursor)

        cursor.execute(
            "SELECT id FROM users WHERE id = %s;",
            (user_id,)
        )

        if cursor.fetchone() is None:
            return jsonify({
                "status": "error",
                "message": "User not found. Please login first."
            }), 404

        batch_id = str(uuid.uuid4())
        uploaded_count = 0
        skipped_count = 0
        uploaded_feedback_ids = []

        for row in rows:

            product_name = (row.get("product_name") or "").strip()
            feedback_text = (row.get("feedback_text") or "").strip()

            if not feedback_text:
                skipped_count += 1
                continue

            if len(feedback_text) > 10000:
                raise ValueError(
                    "A feedback entry exceeds 10000 characters."
                )

            product_name = product_name or None

            cursor.execute("""
                INSERT INTO feedback (
                    user_id, feedback_text, product_name,
                    source, upload_batch_id
                )
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id;
            """, (
                user_id, feedback_text, product_name,
                "CSV Upload", batch_id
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

            uploaded_count += 1
            uploaded_feedback_ids.append(feedback_id)

        if uploaded_count == 0:
            return jsonify({
                "status": "error",
                "message": "No valid feedback found in CSV."
            }), 400

        cursor.execute("""
            INSERT INTO csv_upload_batches (
                batch_id, user_id, filename, uploaded_count
            )
            VALUES (%s, %s, %s, %s);
        """, (
            batch_id, user_id, file.filename, uploaded_count
        ))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "CSV uploaded and analyzed successfully!",
            "user_id": user_id,
            "batch_id": batch_id,
            "filename": file.filename,
            "uploaded_count": uploaded_count,
            "skipped_count": skipped_count,
            "feedback_ids": uploaded_feedback_ids
        }), 201

    except Exception as error:

        if connection:
            connection.rollback()

        print("CSV Upload Error:", error)

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# ==========================================
# DASHBOARD ANALYTICS API
# ==========================================

@main_bp.route("/api/dashboard", methods=["GET"])
def get_dashboard_data():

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

        records = cursor.fetchall()

        total_feedback = len(records)
        positive_count = 0
        neutral_count = 0
        negative_count = 0
        analyzed_feedback_count = 0
        issue_frequency = {}
        recent_feedback = []

        for record in records:

            sentiment = record.get("sentiment")

            if sentiment:
                analyzed_feedback_count += 1
                sentiment = sentiment.strip().capitalize()

                if sentiment == "Positive":
                    positive_count += 1
                elif sentiment == "Neutral":
                    neutral_count += 1
                elif sentiment == "Negative":
                    negative_count += 1

            detected_issues = record.get("detected_issues") or []

            if isinstance(detected_issues, str):
                try:
                    detected_issues = json.loads(detected_issues)
                except (ValueError, TypeError):
                    detected_issues = []

            if isinstance(detected_issues, list):
                for issue in detected_issues:
                    if isinstance(issue, str) and issue.strip():
                        issue = issue.strip()
                        issue_frequency[issue] = (
                            issue_frequency.get(issue, 0) + 1
                        )

            recent_feedback.append({
                "feedback_id": record["feedback_id"],
                "feedback_text": record["feedback_text"],
                "product_name": record["product_name"],
                "source": record["source"],
                "created_at": record["created_at"],
                "upload_batch_id": record["upload_batch_id"],
                "sentiment": record["sentiment"],
                "emotion": record["emotion"],
                "category": record["category"],
                "summary": record["summary"],
                "detected_issues": detected_issues,
                "suggestions": record["suggestions"]
            })

        if analyzed_feedback_count:
            positive_percentage = round(
                positive_count / analyzed_feedback_count * 100, 1
            )
            neutral_percentage = round(
                neutral_count / analyzed_feedback_count * 100, 1
            )
            negative_percentage = round(
                negative_count / analyzed_feedback_count * 100, 1
            )
        else:
            positive_percentage = 0
            neutral_percentage = 0
            negative_percentage = 0

        total_issues_identified = sum(issue_frequency.values())

        sorted_issues = sorted(
            issue_frequency.items(),
            key=lambda item: item[1],
            reverse=True
        )

        top_issues = []

        for issue_name, mentions in sorted_issues[:5]:

            if mentions >= 10:
                priority = "High"
            elif mentions >= 5:
                priority = "Medium"
            else:
                priority = "Low"

            top_issues.append({
                "title": issue_name,
                "mentions": mentions,
                "priority": priority
            })

        connection.commit()

        return jsonify({
            "status": "success",
            "user_id": user_id,
            "filters": {
                "range": date_range,
                "range_label": DATE_RANGES[date_range][1],
                "view": view_mode
            },
            "stats": {
                "total_feedback": total_feedback,
                "analyzed_feedback": analyzed_feedback_count,
                "positive_count": positive_count,
                "neutral_count": neutral_count,
                "negative_count": negative_count,
                "positive_percentage": positive_percentage,
                "neutral_percentage": neutral_percentage,
                "negative_percentage": negative_percentage,
                "issues_identified": total_issues_identified,
                "ai_insights": len(top_issues)
            },
            "sentiment": {
                "positive": positive_count,
                "neutral": neutral_count,
                "negative": negative_count
            },
            "top_issues": top_issues,
            "recent_feedback": recent_feedback[:5]
        }), 200

    except Exception as error:

        if connection:
            connection.rollback()

        print("Dashboard API Error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to retrieve dashboard analytics."
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()