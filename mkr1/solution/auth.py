
import re
import sqlite3
import secrets

from functools import wraps

from flask import (
    Blueprint,
    render_template,
    request,
    redirect,
    url_for,
    session,
    jsonify
)

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from database import get_db


auth = Blueprint("auth", __name__)


# ========================================
# CURRENT USER
# ========================================

def get_current_user():

    user_id = session.get("user_id")

    if not user_id:
        return None

    with get_db() as db:

        user = db.execute(
            """
            SELECT id, name, email, created_at
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

    return dict(user) if user else None


# ========================================
# LOGIN REQUIRED
# ========================================

def login_required(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        if not get_current_user():

            if request.path.startswith("/api/"):

                return jsonify({
                    "error": "Authentication required."
                }), 401

            return redirect(
                url_for("auth.login")
            )

        return function(*args, **kwargs)

    return wrapper


# ========================================
# CSRF PROTECTION
# ========================================

def csrf_token():

    if "csrf_token" not in session:

        session["csrf_token"] = (
            secrets.token_urlsafe(32)
        )

    return session["csrf_token"]


def valid_csrf():

    expected = session.get("csrf_token", "")
    received = request.form.get("csrf_token", "")

    return bool(
        expected
        and received
        and secrets.compare_digest(
            expected,
            received
        )
    )


# ========================================
# REGISTRATION
# ========================================

@auth.route("/register", methods=["GET", "POST"])
def register():

    if get_current_user():
        return redirect(url_for("index"))

    error = None

    if request.method == "POST":

        name = request.form.get(
            "name", ""
        ).strip()

        email = request.form.get(
            "email", ""
        ).strip().lower()

        password = request.form.get(
            "password", ""
        )

        confirm_password = request.form.get(
            "confirm_password", ""
        )

        if not valid_csrf():

            error = "Invalid session. Please try again."

        elif not 2 <= len(name) <= 80:

            error = "Enter a valid name."

        elif (
            len(email) > 254
            or not re.fullmatch(
                r"[^@\s]+@[^@\s]+\.[^@\s]+",
                email
            )
        ):

            error = "Enter a valid email address."

        elif not 8 <= len(password) <= 128:

            error = (
                "Password must contain "
                "8–128 characters."
            )

        elif password != confirm_password:

            error = "Passwords do not match."

        else:

            try:

                password_hash = (
                    generate_password_hash(password)
                )

                with get_db() as db:

                    cursor = db.execute(
                        """
                        INSERT INTO users (
                            name,
                            email,
                            password_hash
                        )
                        VALUES (?, ?, ?)
                        """,
                        (
                            name,
                            email,
                            password_hash
                        )
                    )

                    user_id = cursor.lastrowid

                    db.execute(
                        """
                        INSERT INTO user_progress (
                            user_id
                        )
                        VALUES (?)
                        """,
                        (user_id,)
                    )

                session.clear()

                session["user_id"] = user_id

                session.permanent = True

                return redirect(
                    url_for("index")
                )

            except sqlite3.IntegrityError:

                error = (
                    "An account with this email "
                    "already exists."
                )

    return render_template(
        "register.html",
        error=error,
        csrf_token=csrf_token()
    )


# ========================================
# LOGIN
# ========================================

@auth.route("/login", methods=["GET", "POST"])
def login():

    if get_current_user():
        return redirect(url_for("index"))

    error = None

    if request.method == "POST":

        email = request.form.get(
            "email", ""
        ).strip().lower()

        password = request.form.get(
            "password", ""
        )

        if not valid_csrf():

            error = "Invalid session. Please try again."

        elif not email or not password:

            error = "Enter your email and password."

        elif len(email) > 254 or len(password) > 128:

            error = "Invalid email or password."

        else:

            with get_db() as db:

                user = db.execute(
                    """
                    SELECT *
                    FROM users
                    WHERE email = ?
                    """,
                    (email,)
                ).fetchone()

            if user and check_password_hash(
                user["password_hash"],
                password
            ):

                session.clear()

                session["user_id"] = user["id"]

                session.permanent = True

                return redirect(
                    url_for("index")
                )

            error = "Invalid email or password."

    return render_template(
        "login.html",
        error=error,
        csrf_token=csrf_token()
    )


# ========================================
# LOGOUT
# ========================================

@auth.route("/logout", methods=["POST"])
@login_required
def logout():

    if not valid_csrf():

        return "Invalid session token.", 400

    session.clear()

    return redirect(
        url_for("auth.login")
    )


# ========================================
# USER PROFILE API
# ========================================

@auth.route("/api/me")
@login_required
def current_user():

    return jsonify({
        "user": get_current_user(),
        "csrf_token": csrf_token()
    })
