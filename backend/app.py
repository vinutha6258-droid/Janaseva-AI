
from flask import Flask, request, jsonify
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)

# Database location
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATABASE = os.path.join(BASE_DIR, "database", "complaints.db")

os.makedirs(os.path.dirname(DATABASE), exist_ok=True)


# Database connection
def get_db_connection():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


# Create and update database table
def create_table():
    connection = get_db_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            selected_category TEXT,
            ai_category TEXT,
            description TEXT NOT NULL,
            location TEXT NOT NULL,
            department TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    # Check existing columns
    columns = [
        row["name"] for row in
        connection.execute("PRAGMA table_info(complaints)").fetchall()
    ]

    if "selected_category" not in columns:
        connection.execute(
            "ALTER TABLE complaints ADD COLUMN selected_category TEXT"
        )

    if "ai_category" not in columns:
        connection.execute(
            "ALTER TABLE complaints ADD COLUMN ai_category TEXT"
        )

    # Fill missing fields in old complaint records
    # Original values cannot be recovered, so use stored category as fallback.
    connection.execute("""
        UPDATE complaints
        SET selected_category = COALESCE(selected_category, category),
            ai_category = COALESCE(ai_category, category)
        WHERE selected_category IS NULL
           OR ai_category IS NULL
    """)

    connection.commit()
    connection.close()


# Assign department
def get_department(category):
    departments = {
        "Road": "Public Works Department",
        "Water": "Water Supply Department",
        "Garbage": "Waste Management Department",
        "Streetlight": "Electricity Department",
        "Drainage": "Drainage Department",
        "Other": "General Administration"
    }

    return departments.get(category, "General Administration")


# Smart keyword-based classification
def classify_complaint(description):
    text = description.lower()

    keywords = {
        "Road": ["pothole", "road", "damaged road", "broken road"],
        "Water": ["water", "leakage", "no water", "water shortage"],
        "Garbage": ["garbage", "waste", "dustbin", "rubbish"],
        "Streetlight": [
            "streetlight", "street light", "lamp", "dark road"
        ],
        "Drainage": [
            "drainage", "drain", "sewage", "blocked drain"
        ]
    }

    for category, words in keywords.items():
        for word in words:
            if word in text:
                return category

    return "Other"


# CORS configuration
@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = (
        "GET, POST, PUT, OPTIONS"
    )
    return response


# Home route
@app.route("/")
def home():
    return jsonify({
        "message": "Welcome to Janaseva AI Backend!",
        "status": "Running successfully"
    })


# Submit complaint
@app.route("/api/complaints", methods=["POST"])
def submit_complaint():

    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    selected_category = data.get("category", "").strip()
    description = data.get("description", "").strip()
    location = data.get("location", "").strip()

    if not all([name, selected_category, description, location]):
        return jsonify({
            "error": "Please provide all complaint details."
        }), 400

    allowed_categories = [
        "Road", "Water", "Garbage",
        "Streetlight", "Drainage", "Other"
    ]

    if selected_category not in allowed_categories:
        return jsonify({
            "error": "Invalid complaint category."
        }), 400

    # Classify complaint description
    ai_category = classify_complaint(description)

    # Final category
    category = (
        ai_category if ai_category != "Other"
        else selected_category
    )

    department = get_department(category)

    # Generate complaint ID
    complaint_id = "JAI" + datetime.now().strftime("%y%m%d%H%M%S%f")

    connection = get_db_connection()

    cursor = connection.execute("""
        INSERT INTO complaints
        (complaint_id, name, category, selected_category,
         ai_category, description, location, department,
         status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        complaint_id,
        name,
        category,
        selected_category,
        ai_category,
        description,
        location,
        department,
        "Submitted",
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ))

    connection.commit()

    complaint = connection.execute(
        "SELECT * FROM complaints WHERE id = ?",
        (cursor.lastrowid,)
    ).fetchone()

    connection.close()

    return jsonify({
        "message": "Complaint submitted successfully!",
        "complaint": dict(complaint)
    }), 201


# Track complaint
@app.route("/api/complaints/<complaint_id>", methods=["GET"])
def track_complaint(complaint_id):

    connection = get_db_connection()

    complaint = connection.execute(
        "SELECT * FROM complaints WHERE complaint_id = ?",
        (complaint_id,)
    ).fetchone()

    connection.close()

    if complaint is None:
        return jsonify({
            "error": "Complaint not found."
        }), 404

    return jsonify({
        "complaint": dict(complaint)
    })


# Get all complaints for Admin Dashboard
@app.route("/api/admin/complaints", methods=["GET"])
def get_all_complaints():

    connection = get_db_connection()

    complaints = connection.execute(
        "SELECT * FROM complaints ORDER BY id DESC"
    ).fetchall()

    connection.close()

    return jsonify({
        "complaints": [dict(item) for item in complaints]
    })


# Update complaint status
@app.route("/api/admin/complaints/<complaint_id>", methods=["PUT"])
def update_complaint_status(complaint_id):

    data = request.get_json(silent=True) or {}
    new_status = data.get("status", "").strip()

    allowed_statuses = [
        "Submitted", "In Progress", "Resolved"
    ]

    if new_status not in allowed_statuses:
        return jsonify({
            "error": "Invalid complaint status."
        }), 400

    connection = get_db_connection()

    cursor = connection.execute(
        "UPDATE complaints SET status = ? WHERE complaint_id = ?",
        (new_status, complaint_id)
    )

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({
            "error": "Complaint not found."
        }), 404

    return jsonify({
        "message": "Complaint status updated successfully!"
    })


# Initialize database
create_table()

# Start application locally
if __name__ == "__main__":
    app.run(debug=False)