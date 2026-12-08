import mysql.connector
import os
from dotenv import load_dotenv
from flask import Flask, render_template, request, redirect


app = Flask(__name__)

load_dotenv()

app = Flask(__name__)

app.config['SECRET_KEY'] = os.getenv('SECRET_KEY')

# connect database
def get_connection():
    return mysql.connector.connect(
        host=os.getenv('MYSQL_HOST'),
        user=os.getenv('MYSQL_USER'),
        password=os.getenv('MYSQL_PASSWORD'),
        database=os.getenv('MYSQL_DB')
    )

# set up routes
@app.route("/")
def dashboard():
        return render_template('index.html')

@app.route("/session")
def sessions():
        return render_template('session.html')

@app.route("/journal")
def journal():
        return render_template('journal.html')

@app.route("/profile")
def profile():
        return render_template('profile.html')

@app.route("/signup")
def signup():
        return render_template('signup.html')

@app.route("/process-register", methods=["POST"])
def process_register():
    first = request.form["firstName"]
    last = request.form["lastName"]
    username = request.form["username"]
    dob = request.form.get("DOB")
    profession = request.form.get("profession") or None
    bedtime = request.form.get("bedtime") or None

    data = get_connection()
    cur = data.cursor()
    try:
        cur.execute(
            """INSERT INTO Person (firstName, lastName, username, DOB, profession, bedtime)
               VALUES (%s, %s, %s, %s, %s, %s)""",
            (first, last, username, dob, profession, bedtime)
        )
        data.commit()
    except mysql.connector.IntegrityError: # Throws exception when there is a duplicate username to avoid conflicts
        return "That username is taken.", 400
    finally:
        cur.close()
        data.close()

    return redirect("/sesion")

@app.route("/add")
def addSession():
        return render_template('add_session.html')