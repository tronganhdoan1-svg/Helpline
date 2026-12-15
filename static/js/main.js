// Helpline scripts.
// Runs on every page (footer.html loads it), so each part checks that its elements exist first.


// ---------- Theme toggle ----------
// style.css switches colours with <html data-theme="light|dark">.
// The choice is saved so it stays the same on every page (head.html reads it early).

const themeButton = document.querySelector("#theme-toggle");

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (themeButton) {
        const isLight = theme === "light";
        themeButton.setAttribute("aria-pressed", String(isLight));
        themeButton.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    }
}

if (themeButton) {
    applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");

    themeButton.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        applyTheme(next);
        try {
            localStorage.setItem("helpline-theme", next);
        } catch (error) {
            // Private browsing can block storage; the theme still changes for this page.
        }
    });
}


// ---------- Mobile menu ----------
// Under 900px wide the sidebar slides in when .app has the menu-open class.

const app = document.querySelector(".app");
const menuOpenButton = document.querySelector("#menu-open");
const menuCloseButton = document.querySelector("#menu-close");
const backdrop = document.querySelector("#backdrop");

function setMenu(open) {
    app.classList.toggle("menu-open", open);
    if (menuOpenButton) {
        menuOpenButton.setAttribute("aria-expanded", String(open));
    }
}

if (app && menuOpenButton) {
    menuOpenButton.addEventListener("click", () => setMenu(true));

    if (menuCloseButton) {
        menuCloseButton.addEventListener("click", () => setMenu(false));
    }
    if (backdrop) {
        backdrop.addEventListener("click", () => setMenu(false));
    }
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && app.classList.contains("menu-open")) {
            setMenu(false);
            menuOpenButton.focus();
        }
    });
}


// ---------- Cookie banner ----------

const cookieBanner = document.querySelector("#cookie-banner");
const acceptCookies = document.querySelector("#accept-cookies");

if (cookieBanner && acceptCookies) {
    try {
        if (localStorage.getItem("helpline-cookies") === "accepted") {
            cookieBanner.hidden = true;
        }
    } catch (error) {}

    acceptCookies.addEventListener("click", (event) => {
        event.preventDefault();
        cookieBanner.hidden = true;
        try {
            localStorage.setItem("helpline-cookies", "accepted");
        } catch (error) {}
    });
}


// ---------- Greeting (home page) ----------

const greeting = document.querySelector("#greeting");
if (greeting) {
    const hour = new Date().getHours();
    let partOfDay = "evening";
    if (hour < 12) {
        partOfDay = "morning";
    } else if (hour < 18) {
        partOfDay = "afternoon";
    }
    greeting.textContent = `Good ${partOfDay}`;
}


// ---------- AJAX: sessions filter ----------
// On /sessions, changing the "Show" select fetches /sessionsJSON?range=...
// and rebuilds the list without reloading the page (like getPeople() in the course).
// Without JavaScript, the form's Update button still works the normal way.

async function getSessions(days) {

    const url = `/sessionsJSON?range=${days}`;

    const response = await fetch(url);
    if (!response.ok) {
        // Signed out in another tab, or the server had a problem: load the page the normal way
        window.location.href = `/sessions?range=${days}`;
        return;
    }

    const result = await response.json();

    let results = document.querySelector("#session-results");
    results.innerHTML = "";

    let heading = document.querySelector("#recent-title");
    heading.textContent = `Last ${days} days`;

    if (result.length == 0) {
        let emptyP = document.createElement("p");
        emptyP.className = "empty-note";
        emptyP.textContent = "No app sessions here yet. Start one before you open an app, and it shows up here.";
        results.appendChild(emptyP);
        return;
    }

    let totalMinutes = 0;
    for (let i = 0; i < result.length; i++) {
        totalMinutes = totalMinutes + result[i].used_minutes;
    }

    let summaryP = document.createElement("p");
    summaryP.className = "summary";
    summaryP.textContent = `Sessions: ${result.length} · ${totalMinutes} min in apps`;
    results.appendChild(summaryP);

    for (let i = 0; i < result.length; i++) {
        let s = result[i];

        let article = document.createElement("article");
        article.className = "session-card";
        if (s.active) {
            article.className = "session-card is-active";
        }

        let h3 = document.createElement("h3");
        let appLink = document.createElement("a");
        appLink.href = `/sessions/${s.sID}`;
        appLink.textContent = s.app;
        h3.appendChild(appLink);

        let timeP = document.createElement("p");
        timeP.className = "time";
        timeP.textContent = s.start_text;

        let minutesP = document.createElement("p");
        minutesP.textContent = `Planned ${s.planned_minutes} min · Used ${s.used_minutes} min`;

        let statusP = document.createElement("p");
        statusP.className = "status";
        statusP.textContent = s.status;

        let deleteLink = document.createElement("a");
        deleteLink.href = `/sessions/${s.sID}/delete`;
        deleteLink.className = "delete-link";
        deleteLink.setAttribute("aria-label", `Delete ${s.app} session from ${s.start_text}`);
        deleteLink.textContent = "Delete";

        article.appendChild(h3);
        article.appendChild(timeP);
        article.appendChild(minutesP);
        article.appendChild(statusP);
        article.appendChild(deleteLink);

        results.appendChild(article);
    }
}

// main.js runs on every page, so only set this up where the select exists
let rangeSelect = document.querySelector("#range");
if (rangeSelect) {
    // The list updates on change, so the Update button isn't needed
    document.querySelector("#range-submit").remove();

    rangeSelect.addEventListener("change", (event) => {
        getSessions(event.target.value);
    });
}
