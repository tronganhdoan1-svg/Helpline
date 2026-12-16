import mysql.connector
import os
import random, time
from dotenv import load_dotenv
from flask import Flask, session, request, render_template, jsonify, url_for, redirect
from werkzeug.security import generate_password_hash, check_password_hash

load_dotenv()

app = Flask(__name__)

app.config['SECRET_KEY'] = os.getenv('SECRET_KEY')
ANONYMOUS_TIMEOUT = 30 * 60  # seconds an anonymous visit lasts without any activity


@app.before_request
def expire_anonymous():
    """End an anonymous visit after ANONYMOUS_TIMEOUT seconds of no activity."""
    if session.get("anonymous"):
        if time.time() - session.get("last_seen", 0) > ANONYMOUS_TIMEOUT:
            session.clear()
        else:
            session["last_seen"] = time.time()


@app.context_processor
def identity():
    """header.html needs these on every page, including error pages, so they are
    added here once instead of in every render_template call."""
    return {
        "nickname": session.get("nickname", ""),
        "signed_in": "pID" in session,
        "anonymous": bool(session.get("anonymous")),
    }


# ---------- database ----------
# The connection settings are the same for every route, so they live in one function.

def get_connection():
    return mysql.connector.connect(
        host=os.getenv('MYSQL_HOST'),
        user=os.getenv('MYSQL_USER'),
        password=os.getenv('MYSQL_PASSWORD'),
        database=os.getenv('MYSQL_DB')
    )


# ---------- nickname ideas for the sign-up form ----------

ADJECTIVES = ["Amazing", "Cozy", "Gentle", "Quiet", "Sunny", "Calm", "Brave", "Soft",
              "Bright", "Kind", "Sleepy", "Mellow", "Warm", "Dreamy", "Steady", "Lucky"]
NOUNS = ["Apple", "Meadow", "River", "Willow", "Pebble", "Cloud", "Fern", "Harbor",
         "Lantern", "Maple", "Otter", "Sparrow", "Tide", "Clover", "Ember", "Moss"]


def random_name():
    adjective = ADJECTIVES[random.randint(0, len(ADJECTIVES) - 1)]
    noun = NOUNS[random.randint(0, len(NOUNS) - 1)]
    return adjective + " " + noun


def not_allowed():
    return render_template("not-allowed.html",
                           page_title="Please sign in · Helpline",
                           page_description="Sign in to use this page.")


def is_admin():
    """True if the signed-in person is an admin (Person.role = 1)."""
    return "pID" in session and "role" in session and session["role"] == 1


def error_page(message, link_url, link_text):
    return render_template("error.html",
                           page_title="Something went wrong · Helpline",
                           page_description=message,
                           message=message, link_url=link_url, link_text=link_text)


# ---------- home ----------

@app.route("/anonymous")
def continue_anonymously():
    session.clear()
    session.permanent = False          # cookie dies when the browser closes
    session["anonymous"] = True
    session["nickname"] = random_name()
    session["last_seen"] = time.time()
    return redirect(url_for('home'))

@app.route("/")
def home():
    if "pID" not in session and not session.get("anonymous"):
        return redirect(url_for('login'))

    return render_template("index.html",
                           page_title="Helpline",
                           page_description="Wellness app Helpline. We're here to help you deal with burnout and be free of distractors.",
                           active="home",
                           nickname=session.get("nickname", ""))


@app.route("/private-space")
def private_space():
    if "pID" not in session:
        return not_allowed()

    return render_template("private_space.html",
                           page_title="Private space · Helpline",
                           page_description="Breathing, ambient sound, a meditation timer and grounding, all in your browser.",
                           active="private-space",
                           scripts=["private-space.js"])


# Support lines are open to everyone, signed in or not: nobody should have to
# make an account to find a crisis number.
@app.route("/support")
def support():
    return render_template("support.html",
                           page_title="Support · Helpline",
                           page_description="Free, confidential crisis and support lines, and the people you can reach out to.",
                           active="support",
                           scripts=["support.js"])


# ---------- account: sign up, sign in, log out ----------

@app.route("/login")
def login():
    if "pID" in session:
        return redirect(url_for('home'))
    return render_template("login.html",
                           page_title="Sign in or sign up · Helpline",
                           page_description="Save your Helpline space with an email and a nickname.",
                           suggested_name=random_name())

@app.route("/account")
def account():
    return render_template("account.html",
                           page_title="Sign in or sign up · Helpline",
                           page_description="Save your Helpline space with an email and a nickname.",
                           suggested_name=random_name())


@app.route("/signup", methods=["POST"])
def signup():
    nickname = (request.form.get('nickname') or "").strip()
    email = (request.form.get('email') or "").strip()
    password = request.form.get('password') or ""
    DOB = request.form.get('DOB')
    if DOB == "":
        DOB = None

    # The browser checks these too, but a form can be sent without a browser
    if email == "" or len(password) < 8:
        return error_page("Please give an email and a password of at least 8 characters.",
                          "/account", "Back to sign up")
    if nickname == "":
        nickname = session.get("nickname") or random_name()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    # Is the email already used?
    cursor.execute('''
        SELECT `pID` FROM `Person`
        WHERE `email` = %s
        ''', (email,))
    row = cursor.fetchone()

    if row:
        cursor.close()
        conn.close()
        return error_page("That email already has an account. Try signing in instead.",
                          "/account", "Back to sign in")

    # Only a hash of the password is stored, never the password itself
    cursor.execute('''
        INSERT INTO `Person` (nickname, email, password, DOB)
        VALUES (%s, %s, %s, %s)
        ''', (nickname, email, generate_password_hash(password), DOB))
    conn.commit()
    pID = cursor.lastrowid

    cursor.close()
    conn.close()

    session.clear()  # leaves anonymous mode, if they were in it
    session["pID"] = pID
    session["nickname"] = nickname
    session["email"] = email
    session["role"] = 0
    return redirect(url_for('home'))


@app.route("/signin", methods=["POST"])
def signin():
    email = (request.form.get('email') or "").strip()
    password = request.form.get('password') or ""

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT `pID`, `nickname`, `email`, `role`, `password` FROM `Person`
        WHERE `email` = %s
        ''', (email,))
    row = cursor.fetchone()

    ok = False
    if row:
        if check_password_hash(row["password"], password):
            ok = True
        elif row["password"] == password:
            # An older account saved before passwords were hashed (like the sample
            # data in helpline.sql): let them in and store the hash from now on.
            ok = True
            cursor.execute('''
                UPDATE `Person` SET `password` = %s
                WHERE `pID` = %s
                ''', (generate_password_hash(password), row["pID"]))
            conn.commit()

    cursor.close()
    conn.close()

    if ok:
        session.clear()
        session["pID"] = row["pID"]
        session["nickname"] = row["nickname"]
        session["email"] = row["email"]
        session["role"] = row["role"]
        return redirect(url_for('home'))
    else:
        return error_page("That email and password don't match.", "/account", "Back to sign in")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for('home'))


# ---------- journal ----------

@app.route("/journal")
def journal():
    if "pID" not in session:
        return not_allowed()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT `body`, DATE_FORMAT(`created_at`, '%a %b %e, %l:%i %p') AS created_text
        FROM `JournalEntry`
        WHERE `pID` = %s
        ORDER BY `created_at` DESC
        ''', (session["pID"],))
    entries = cursor.fetchall()

    cursor.close()
    conn.close()

    return render_template("journal.html",
                           page_title="Journal · Helpline",
                           page_description="An anonymous journal. Put down what you're carrying.",
                           active="journal",
                           entries=entries,
                           scripts=["journal.js"])


@app.route("/process-journal", methods=["POST"])
def process_journal():
    if "pID" not in session:
        return not_allowed()

    body = (request.form.get('body') or "").strip()
    if body == "":
        return redirect(url_for('journal'))

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO `JournalEntry` (pID, body)
        VALUES (%s, %s)
        ''', (session["pID"], body))
    conn.commit()

    cursor.close()
    conn.close()

    return redirect(url_for('journal'))


# ---------- app sessions ----------
# An app session is a stretch of time spent in a distracting app (TikTok, YouTube...),
# started with a plan ("15 minutes") and ended by the user. Bedtime from the profile
# is the second plan every session is checked against.
#
# MySQL does the time math in the SELECT (see SESSION_COLUMNS):
#   used_minutes     minutes from start to end (or to now, if still going)
#   start_text       start time written out, e.g. "Tue Dec 8, 7:42 PM"
#   planned_end_text when the plan runs out, e.g. "7:57 PM"
#   start_clock      start time as "HH:MM", to compare with bedtime
#   end_clock        end time (or now) as "HH:MM"
#   plan_over        1 if the planned time has passed, 0 if not
# MySQL functions used: DATE_FORMAT, TIMESTAMPDIFF, IFNULL, NOW, INTERVAL
# https://dev.mysql.com/doc/refman/8.4/en/date-and-time-functions.html

SESSION_COLUMNS = '''
    `sID`, `app`, `planned_minutes`, `end`,
    TIMESTAMPDIFF(MINUTE, `start`, IFNULL(`end`, NOW())) AS used_minutes,
    DATE_FORMAT(`start`, '%a %b %e, %l:%i %p') AS start_text,
    DATE_FORMAT(`start` + INTERVAL `planned_minutes` MINUTE, '%l:%i %p') AS planned_end_text,
    DATE_FORMAT(`start`, '%H:%i') AS start_clock,
    DATE_FORMAT(IFNULL(`end`, NOW()), '%H:%i') AS end_clock,
    NOW() >= `start` + INTERVAL `planned_minutes` MINUTE AS plan_over
'''

WAKE_UP = "06:00"  # guess: anything between bedtime and 6 AM counts as "past bedtime"


def get_bedtime():
    """The signed-in person's bedtime as text like "23:30", or None."""
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT `bedtime` FROM `Person`
        WHERE `pID` = %s
        ''', (session["pID"],))
    row = cursor.fetchone()

    cursor.close()
    conn.close()

    if not row:
        return None  # the account was removed while they were signed in
    return row["bedtime"]


def past_bedtime(clock, bedtime):
    """True if a "HH:MM" time is after bedtime and before WAKE_UP.
    "HH:MM" text sorts like time, so plain < and >= work."""
    if bedtime is None:
        return False
    if bedtime > WAKE_UP:
        # usual case, e.g. bedtime 23:30: late night or early morning
        return clock >= bedtime or clock < WAKE_UP
    else:
        # bedtime after midnight, e.g. 00:30
        return clock >= bedtime and clock < WAKE_UP


def describe(s, bedtime):
    """Add active, past_bedtime and status to one AppSession row, for the templates."""
    s["past_bedtime"] = past_bedtime(s["start_clock"], bedtime) or past_bedtime(s["end_clock"], bedtime)

    if s["end"] is None:
        s["active"] = True
        s["status"] = "In progress"
    else:
        s["active"] = False
        if s["past_bedtime"]:
            s["status"] = "Past bedtime"
        elif s["used_minutes"] > s["planned_minutes"]:
            s["status"] = "Went over plan"
        else:
            s["status"] = "Stayed within plan"


def get_sessions(days):
    """The signed-in person's app sessions from the last `days` days, newest first,
    with describe() already run on each one. Used by /sessions and /sessionsJSON."""
    bedtime = get_bedtime()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT ''' + SESSION_COLUMNS + '''
        FROM `AppSession`
        WHERE `pID` = %s AND `start` >= NOW() - INTERVAL %s DAY
        ORDER BY `start` DESC
        ''', (session["pID"], days))
    rows = cursor.fetchall()

    cursor.close()
    conn.close()

    for s in rows:
        describe(s, bedtime)

    return rows


def get_range():
    """How many days back to show: "7", "30", "90" or "365" (from ?range=)."""
    days = request.args.get('range')
    if days != "30" and days != "90" and days != "365":
        days = "7"
    return days


@app.route("/sessions")
def sessions():
    if "pID" not in session:
        return not_allowed()

    days = get_range()
    rows = get_sessions(days)

    total_minutes = 0
    for s in rows:
        total_minutes = total_minutes + s["used_minutes"]

    return render_template("session.html",
                           page_title="Your app sessions · Helpline",
                           page_description="See how your time in distracting apps compares to your plans and bedtime.",
                           active="sessions",
                           nickname=session["nickname"],
                           sessions=rows,
                           count=len(rows),
                           total_minutes=total_minutes,
                           days=days)


# AJAX: static/js/main.js fetches this when the "Show" select on /sessions changes,
# and rebuilds the list without reloading the page (like /peopleJSON in the course).
@app.route("/sessionsJSON")
def sessions_json():
    if "pID" not in session:
        return jsonify([]), 401  # main.js then reloads the page, which asks them to sign in

    rows = get_sessions(get_range())
    return jsonify(rows)


@app.route("/sessions/<sID>")
def session_detail(sID):
    if "pID" not in session:
        return not_allowed()

    bedtime = get_bedtime()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT ''' + SESSION_COLUMNS + '''
        FROM `AppSession`
        WHERE `sID` = %s AND `pID` = %s
        ''', (sID, session["pID"]))
    s = cursor.fetchone()

    cursor.close()
    conn.close()

    if not s:
        # not theirs, or doesn't exist: same answer either way
        return error_page("We couldn't find that app session.", "/sessions", "Back to your sessions")

    describe(s, bedtime)

    return render_template("session_detail.html",
                           page_title=s["app"] + " session · Helpline",
                           page_description="One app session in Helpline.",
                           active="sessions",
                           nickname=session["nickname"],
                           bedtime=bedtime,
                           s=s)


@app.route("/add")
def add_session():
    if "pID" not in session:
        return not_allowed()

    return render_template("add_session.html",
                           page_title="Start an app session · Helpline",
                           page_description="Plan how long you'll spend in a distracting app before you open it.",
                           active="sessions",
                           nickname=session["nickname"],
                           bedtime=get_bedtime())


@app.route("/process-session", methods=["POST"])
def process_session():
    if "pID" not in session:
        return not_allowed()

    app_name = (request.form.get('app') or "").strip()
    planned = request.form.get('duration')

    # Same choices as the <select> in add_session.html
    if app_name == "" or planned not in ("5", "10", "15", "20", "30", "45", "60"):
        return error_page("Please name the app and pick how long you plan to stay.",
                          "/add", "Back to the form")

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO `AppSession` (pID, app, planned_minutes)
        VALUES (%s, %s, %s)
        ''', (session["pID"], app_name, int(planned)))
    conn.commit()
    sID = cursor.lastrowid  # the id MySQL gave the new row

    cursor.close()
    conn.close()

    return redirect("/sessions/" + str(sID))


@app.route("/sessions/<sID>/end", methods=["POST"])
def end_session(sID):
    if "pID" not in session:
        return not_allowed()

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE `AppSession` SET `end` = NOW()
        WHERE `sID` = %s AND `pID` = %s AND `end` IS NULL
        ''', (sID, session["pID"]))
    conn.commit()

    cursor.close()
    conn.close()

    return redirect("/sessions/" + sID)


# Edit works like the course's /edit/<person_id> + /process-edit:
# a form filled in with the current values, then a POST with the id in a hidden input.

@app.route("/sessions/<sID>/edit")
def edit_session(sID):
    if "pID" not in session:
        return not_allowed()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT `sID`, `app`, `planned_minutes`
        FROM `AppSession`
        WHERE `sID` = %s AND `pID` = %s
        ''', (sID, session["pID"]))
    s = cursor.fetchone()

    cursor.close()
    conn.close()

    if not s:
        return error_page("We couldn't find that app session.", "/sessions", "Back to your sessions")

    return render_template("edit_session.html",
                           page_title="Edit this app session · Helpline",
                           page_description="Change the app or the planned minutes of one of your app sessions.",
                           active="sessions",
                           nickname=session["nickname"],
                           s=s)


@app.route("/process-edit-session", methods=["POST"])
def process_edit_session():
    if "pID" not in session:
        return not_allowed()

    sID = request.form.get('sID')
    app_name = (request.form.get('app') or "").strip()
    planned = request.form.get('duration')

    # Same checks as /process-session
    if app_name == "" or planned not in ("5", "10", "15", "20", "30", "45", "60"):
        return error_page("Please name the app and pick how long you plan to stay.",
                          "/sessions/" + str(sID) + "/edit", "Back to the form")

    # `pID` in the WHERE means people can only edit their own sessions
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE `AppSession` SET `app` = %s, `planned_minutes` = %s
        WHERE `sID` = %s AND `pID` = %s
        ''', (app_name, int(planned), sID, session["pID"]))
    conn.commit()

    cursor.close()
    conn.close()

    return redirect("/sessions/" + str(sID))


# Delete works like the course's /delete/<person_id> + /confirm-delete:
# a page that asks "are you sure?", then a POST form with the id in a hidden input.

@app.route("/sessions/<sID>/delete")
def delete_session(sID):
    if "pID" not in session:
        return not_allowed()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT ''' + SESSION_COLUMNS + '''
        FROM `AppSession`
        WHERE `sID` = %s AND `pID` = %s
        ''', (sID, session["pID"]))
    s = cursor.fetchone()

    cursor.close()
    conn.close()

    if not s:
        return error_page("We couldn't find that app session.", "/sessions", "Back to your sessions")

    return render_template("delete_session.html",
                           page_title="Delete this app session? · Helpline",
                           page_description="Delete one of your app sessions.",
                           active="sessions",
                           nickname=session["nickname"],
                           s=s)


@app.route("/confirm-delete-session", methods=["POST"])
def confirm_delete_session():
    if "pID" not in session:
        return not_allowed()

    sID = request.form.get('sID')

    # `pID` in the WHERE means people can only delete their own sessions
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        DELETE FROM `AppSession`
        WHERE `sID` = %s AND `pID` = %s
        ''', (sID, session["pID"]))
    conn.commit()

    cursor.close()
    conn.close()

    return redirect(url_for('sessions'))


# ---------- profile: nickname and bedtime ----------

@app.route("/profile")
def profile():
    if "pID" not in session:
        return not_allowed()

    return render_template("profile.html",
                           page_title="Your profile · Helpline",
                           page_description="Your nickname and bedtime in Helpline.",
                           active="profile",
                           nickname=session["nickname"],
                           email=session["email"],
                           admin=is_admin(),
                           bedtime=get_bedtime())


@app.route("/nickname", methods=["POST"])
def change_nickname():
    if "pID" not in session:
        return not_allowed()

    nickname = request.form.get('nickname')

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE `Person` SET `nickname` = %s
        WHERE `pID` = %s
        ''', (nickname, session["pID"]))
    conn.commit()

    cursor.close()
    conn.close()

    session["nickname"] = nickname
    return redirect(url_for('profile'))


@app.route("/bedtime", methods=["POST"])
def set_bedtime():
    if "pID" not in session:
        return not_allowed()

    # <input type="time"> sends text like "23:30", or "" when cleared
    bedtime = request.form.get('bedtime')
    if bedtime == "":
        bedtime = None

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE `Person` SET `bedtime` = %s
        WHERE `pID` = %s
        ''', (bedtime, session["pID"]))
    conn.commit()

    cursor.close()
    conn.close()

    return redirect(url_for('profile'))


# ---------- admin: remove users ----------
# `Person.role` is 1 for an admin and 0 for everyone else, like `role` in the course's
# sessions demo. Make someone an admin by setting their role to 1 in phpMyAdmin.
# is_admin() is near the top of this file.

@app.route("/admin")
def admin():
    if not is_admin():
        return not_allowed()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT `pID`, `nickname`, `email`, `role`,
            DATE_FORMAT(`created_at`, '%b %e, %Y') AS created_text
        FROM `Person`
        ORDER BY `pID`
        ''')
    people = cursor.fetchall()

    cursor.close()
    conn.close()

    return render_template("admin.html",
                           page_title="Manage users · Helpline",
                           page_description="Admin page: see and remove Helpline accounts.",
                           active="profile",
                           nickname=session["nickname"],
                           my_pID=session["pID"],
                           people=people)


@app.route("/admin/remove/<pID>")
def remove_user(pID):
    if not is_admin():
        return not_allowed()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('''
        SELECT `pID`, `nickname`, `email` FROM `Person`
        WHERE `pID` = %s
        ''', (pID,))
    person = cursor.fetchone()

    cursor.close()
    conn.close()

    if not person:
        return error_page("We couldn't find that user.", "/admin", "Back to manage users")

    if person["pID"] == session["pID"]:
        return error_page("You can't remove your own account from here.", "/admin", "Back to manage users")

    return render_template("remove_user.html",
                           page_title="Remove this user? · Helpline",
                           page_description="Admin page: remove one Helpline account.",
                           active="profile",
                           nickname=session["nickname"],
                           person=person)


@app.route("/admin/confirm-remove", methods=["POST"])
def confirm_remove_user():
    if not is_admin():
        return not_allowed()

    pID = request.form.get('pID')

    # Same check as the page before, in case someone sends the form by hand
    if pID == str(session["pID"]):
        return error_page("You can't remove your own account from here.", "/admin", "Back to manage users")

    # There are no FOREIGN KEYs, so delete the person's sessions and journal first,
    # then the person. Three DELETEs, one commit.
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        DELETE FROM `AppSession` WHERE `pID` = %s
        ''', (pID,))
    cursor.execute('''
        DELETE FROM `JournalEntry` WHERE `pID` = %s
        ''', (pID,))
    cursor.execute('''
        DELETE FROM `Person` WHERE `pID` = %s
        ''', (pID,))
    conn.commit()

    cursor.close()
    conn.close()

    return redirect(url_for('admin'))
