const root = document.documentElement;
const room = document.querySelector('.room');
const themeToggle = document.getElementById('themeToggle');
const loginForm = document.getElementById('loginForm');
const createForm = document.getElementById('createForm');
const signInView = document.getElementById('signInView');
const createView = document.getElementById('createView');
const newPassword = document.getElementById('newPassword');
const confirmPassword = document.getElementById('confirmPassword');

requestAnimationFrame(() => {
    requestAnimationFrame(() => room.classList.add('on'));
});

themeToggle.addEventListener('change', () => {
    const isLight = themeToggle.checked;

    root.setAttribute('data-theme', isLight ? 'light' : 'dark');
    themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
});

function showView(moveFocus) {
    const isCreate = window.location.hash === '#create-account';
    const activeView = isCreate ? createView : signInView;

    signInView.hidden = isCreate;
    createView.hidden = !isCreate;
    document.title = isCreate ? 'Create account | Helpline' : 'Sign in | Helpline';

    if (moveFocus) {
        activeView.querySelector('h2').focus();
    }
}

showView(false);
window.addEventListener('hashchange', () => showView(true));

document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
});

loginForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(loginForm);

    console.log('Sign in requested for', formData.get('email'));
});

function checkPasswordsMatch() {
    const matches = confirmPassword.value === '' || confirmPassword.value === newPassword.value;

    confirmPassword.setCustomValidity(matches ? '' : "Passwords don't match.");
}

newPassword.addEventListener('input', checkPasswordsMatch);
confirmPassword.addEventListener('input', checkPasswordsMatch);

createForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(createForm);

    console.log('Account requested for', formData.get('email'));
});
