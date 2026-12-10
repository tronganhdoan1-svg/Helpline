// Helpline scripts.
// The theme toggle and mobile menu buttons in header.html are placeholders for later.


// ---------- AJAX: sessions filter ----------
// On /sessions, changing the "Show" select fetches /sessionsJSON?range=...
// and rebuilds the list without reloading the page (like getPeople() in the course).
// Without JavaScript, the form's Update button still works the normal way.

async function getSessions(days) {

    const url = `/sessionsJSON?range=${days}`;

    const response = await fetch(url);

    const result = await response.json();
    console.log(result);

    let results = document.querySelector("#session-results");
    results.innerHTML = "";

    let heading = document.querySelector("#recent-title");
    heading.textContent = `Last ${days} days`;

    if (result.length == 0) {
        let emptyP = document.createElement("p");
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
        console.log("selected range: ", event.target.value);
        getSessions(event.target.value);
    });
}
