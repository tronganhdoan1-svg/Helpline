var root = document.documentElement;
var room = document.querySelector('.room');
var themeToggle = document.getElementById('themeToggle');
var signInView = document.getElementById('signInView');
var createView = document.getElementById('createView');
var newPassword = document.getElementById('newPassword');
var confirmPassword = document.getElementById('confirmPassword');
var terms = document.querySelector('input[name="terms"]');


// ---------- fade the page in ----------

setTimeout(function () {
    room.classList.add('on');
}, 50);


// ---------- light / dark theme ----------
// Saved under the same key as main.js, so the choice carries over to the app.

function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    themeToggle.checked = theme === 'light';
    themeToggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
}

setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('change', function () {
    var theme = themeToggle.checked ? 'light' : 'dark';
    setTheme(theme);
    try {
        localStorage.setItem('helpline-theme', theme);
    } catch (error) {}
});


// ---------- switch between "Sign in" and "Create account" ----------

function showView() {
    if (window.location.hash === '#create-account') {
        signInView.hidden = true;
        createView.hidden = false;
        document.title = 'Create account | Helpline';
    } else {
        signInView.hidden = false;
        createView.hidden = true;
        document.title = 'Sign in | Helpline';
    }
}

showView();
window.addEventListener('hashchange', showView);


// ---------- placeholder links (Forgot password, Terms...) ----------

var emptyLinks = document.querySelectorAll('a[href="#"]');
for (var i = 0; i < emptyLinks.length; i++) {
    emptyLinks[i].addEventListener('click', function (event) {
        event.preventDefault();
    });
}


// ---------- passwords must match ----------

function checkPasswordsMatch() {
    if (confirmPassword.value === '' || confirmPassword.value === newPassword.value) {
        confirmPassword.setCustomValidity('');
    } else {
        confirmPassword.setCustomValidity("Passwords don't match.");
    }
}

newPassword.addEventListener('input', checkPasswordsMatch);
confirmPassword.addEventListener('input', checkPasswordsMatch);


// ---------- tell people when they forgot to tick "I agree" ----------

terms.addEventListener('invalid', function () {
    alert('Please agree to the Terms and Privacy Policy first.');
});

