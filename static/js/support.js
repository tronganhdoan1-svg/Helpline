const REGION_KEY = 'helpline-support-region';
const PEOPLE_KEY = 'helpline-emergency-contacts';

const DEFAULT_REGION = 'ca';

const regions = {
    ca: {
        emergency: '911',
        lines: [
            {
                name: '9-8-8: Suicide Crisis Helpline',
                for: "Anyone in Canada who is struggling, or worried about someone else.",
                hours: '24/7',
                note: "If 9-8-8 doesn't connect, call 1-833-456-4566. English and French.",
                contacts: [
                    { type: 'call', value: '9-8-8', dial: '988' },
                    { type: 'text', value: '9-8-8', dial: '988' }
                ]
            },
            {
                name: 'Kids Help Phone',
                for: 'Children, teens and young adults.',
                hours: '24/7',
                note: 'Free and confidential, in English and French.',
                contacts: [
                    { type: 'call', value: '1-800-668-6868', dial: '18006686868' },
                    { type: 'text', value: 'CONNECT to 686868', dial: '686868', body: 'CONNECT' }
                ]
            },
            {
                name: 'Hope for Wellness Helpline',
                for: 'Indigenous peoples across Canada.',
                hours: '24/7',
                note: 'Phone support is also available in Cree, Ojibway and Inuktitut on request.',
                contacts: [
                    { type: 'call', value: '1-855-242-3310', dial: '18552423310' },
                    { type: 'web', value: 'hopeforwellness.ca', url: 'https://www.hopeforwellness.ca' }
                ]
            }
        ]
    },

    us: {
        emergency: '911',
        lines: [
            {
                name: '988 Suicide & Crisis Lifeline',
                for: 'Anyone in emotional distress, or a mental health or substance use crisis.',
                hours: '24/7',
                note: 'Press 2 for Spanish when you call.',
                contacts: [
                    { type: 'call', value: '988', dial: '988' },
                    { type: 'text', value: '988', dial: '988' },
                    { type: 'web', value: '988lifeline.org', url: 'https://988lifeline.org' }
                ]
            },
            {
                name: 'Crisis Text Line',
                for: 'Anyone who would rather text than talk.',
                hours: '24/7',
                note: 'Free and confidential.',
                contacts: [
                    { type: 'text', value: 'HOME to 741741', dial: '741741', body: 'HOME' }
                ]
            },
            {
                name: 'Veterans Crisis Line',
                for: 'Veterans, service members and their families.',
                hours: '24/7',
                note: 'Free and confidential.',
                contacts: [
                    { type: 'call', value: '988, then press 1', dial: '988' },
                    { type: 'text', value: '838255', dial: '838255' }
                ]
            }
        ]
    },

    uk: {
        emergency: '999',
        lines: [
            {
                name: 'Samaritans',
                for: 'Anyone, about anything that is getting to you.',
                hours: '24/7',
                note: 'Free from any phone in the UK.',
                contacts: [
                    { type: 'call', value: '116 123', dial: '116123' }
                ]
            },
            {
                name: 'Shout',
                for: 'Anyone in the UK who would rather text.',
                hours: '24/7',
                note: "Free, and won't appear on your phone bill.",
                contacts: [
                    { type: 'text', value: 'SHOUT to 85258', dial: '85258', body: 'SHOUT' }
                ]
            },
            {
                name: 'NHS 111, mental health option',
                for: 'Urgent mental health help in England and Wales.',
                hours: '24/7',
                note: 'You will speak to a mental health professional.',
                contacts: [
                    { type: 'call', value: '111, then press 2', dial: '111' }
                ]
            }
        ]
    },

    au: {
        emergency: '000',
        lines: [
            {
                name: 'Lifeline',
                for: 'Anyone in Australia feeling overwhelmed or thinking about suicide.',
                hours: '24/7',
                note: 'Free by phone, text and online chat.',
                contacts: [
                    { type: 'call', value: '13 11 14', dial: '131114' },
                    { type: 'text', value: '0477 13 11 14', dial: '0477131114' },
                    { type: 'web', value: 'lifeline.org.au', url: 'https://www.lifeline.org.au/crisis-chat/' }
                ]
            },
            {
                name: 'Beyond Blue',
                for: 'Anxiety, depression, or going through a tough time.',
                hours: '24/7 by phone',
                note: 'Brief counselling with a trained mental health professional.',
                contacts: [
                    { type: 'call', value: '1300 22 4636', dial: '1300224636' }
                ]
            },
            {
                name: '13YARN',
                for: 'Aboriginal and Torres Strait Islander people.',
                hours: '24/7',
                note: 'A confidential yarn with an Aboriginal or Torres Strait Islander Crisis Supporter.',
                contacts: [
                    { type: 'call', value: '13 92 76', dial: '139276' }
                ]
            }
        ]
    },

    other: {
        emergency: null,
        lines: []
    }
};

const methodLabels = { call: 'Call', text: 'Text', web: 'Chat online' };
const methodIcons = { call: 'icon-phone', text: 'icon-message', web: 'icon-globe' };
const actionLabels = { call: 'Call', text: 'Text', web: 'Open' };

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
    }
}

function makeElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text) {
        element.textContent = text;
    }

    return element;
}

function makeIcon(name) {
    return makeElement('span', `icon ${name}`);
}

function contactHref(contact) {
    if (contact.type === 'call') {
        return `tel:${contact.dial}`;
    }

    if (contact.type === 'text') {
        return contact.body ? `sms:${contact.dial}?&body=${encodeURIComponent(contact.body)}` : `sms:${contact.dial}`;
    }

    return contact.url;
}

function makeCopyButton(textToCopy, label) {
    const button = makeElement('button', 'copy-btn');
    button.type = 'button';
    button.setAttribute('aria-label', `Copy ${label}`);
    button.append(makeIcon('icon-copy'));
    button.dataset.copy = textToCopy;
    return button;
}

async function copyText(button) {
    const original = button.innerHTML;

    try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = 'Copied';
    } catch (error) {
        button.textContent = "Couldn't copy";
    }

    button.classList.add('copied');

    setTimeout(() => {
        button.innerHTML = original;
        button.classList.remove('copied');
    }, 1600);
}

document.addEventListener('click', (event) => {
    const button = event.target.closest('.copy-btn');

    if (button) {
        copyText(button);
    }
});

const emergencyDesc = document.getElementById('emergencyDesc');
const emergencyActions = document.getElementById('emergencyActions');
const emergencyCall = document.getElementById('emergencyCall');
const emergencyNumber = document.getElementById('emergencyNumber');
const emergencyCopy = document.getElementById('emergencyCopy');
const linesGrid = document.getElementById('linesGrid');
const guideEmergency = document.querySelector('.guide-emergency');

function guessRegion() {
    const saved = readStorage(REGION_KEY, null);

    if (saved && regions[saved]) {
        return saved;
    }

    const languageRegions = { CA: 'ca', US: 'us', GB: 'uk', AU: 'au' };

    for (const language of navigator.languages || [navigator.language]) {
        const country = (language || '').split('-')[1];

        if (country && languageRegions[country.toUpperCase()]) {
            return languageRegions[country.toUpperCase()];
        }
    }

    return DEFAULT_REGION;
}

function renderEmergency(region) {
    const number = regions[region].emergency;

    if (number) {
        emergencyDesc.textContent = 'If you or someone else could get hurt, call emergency services now.';
        emergencyNumber.textContent = number;
        emergencyCall.href = `tel:${number}`;
        emergencyCopy.dataset.copy = number;
        emergencyCopy.setAttribute('aria-label', `Copy ${number}`);
        emergencyActions.hidden = false;
        guideEmergency.textContent = number;
    } else {
        emergencyDesc.textContent = 'If you or someone else could get hurt, call your local emergency number now.';
        emergencyActions.hidden = true;
        guideEmergency.textContent = 'your local emergency number';
    }
}

function buildLine(line) {
    const card = makeElement('article', 'card card-navy line-card');

    const head = makeElement('div', 'line-head');
    const name = makeElement('h3', 'line-name', line.name);
    const hours = makeElement('span', 'online-pill');
    hours.append(makeElement('span', 'status-dot'), document.createTextNode(line.hours));
    head.append(name, hours);

    const who = makeElement('p', 'line-for', line.for);
    const methods = makeElement('ul', 'line-methods');

    line.contacts.forEach((contact) => {
        const item = makeElement('li', `method method-${contact.type}`);

        const iconBox = makeElement('span', 'icon-box icon-box-sm');
        iconBox.append(makeIcon(methodIcons[contact.type]));

        const text = makeElement('span', 'method-info');
        text.append(
            makeElement('span', 'method-label', methodLabels[contact.type]),
            makeElement('span', 'method-value', contact.value)
        );

        const action = makeElement('a', 'method-action', actionLabels[contact.type]);
        action.href = contactHref(contact);
        action.setAttribute('aria-label', `${actionLabels[contact.type]} ${line.name}`);

        if (contact.type === 'web') {
            action.target = '_blank';
            action.rel = 'noopener';
        }

        item.append(iconBox, text, action);

        if (contact.type !== 'web') {
            item.append(makeCopyButton(contact.dial, contact.value));
        }
        methods.append(item);
    });

    card.append(head, who, methods);

    if (line.note) {
        card.append(makeElement('p', 'line-note', line.note));
    }

    return card;
}

function buildElsewhere() {
    const card = makeElement('article', 'card card-navy line-card line-card-wide');

    card.append(
        makeElement('h3', 'line-name', 'Find a helpline near you'),
        makeElement('p', 'line-for', 'Most countries have free, confidential crisis lines. The International Association for Suicide Prevention keeps a list of crisis centres and helpline directories around the world.')
    );

    const methods = makeElement('ul', 'line-methods');
    const item = makeElement('li', 'method method-web');
    const iconBox = makeElement('span', 'icon-box icon-box-sm');
    iconBox.append(makeIcon('icon-globe'));

    const text = makeElement('span', 'method-info');
    text.append(
        makeElement('span', 'method-label', 'Directory'),
        makeElement('span', 'method-value', 'iasp.info/crisis-centres')
    );

    const action = makeElement('a', 'method-action', 'Open');
    action.href = 'https://www.iasp.info/crisis-centres/';
    action.target = '_blank';
    action.rel = 'noopener';

    item.append(iconBox, text, action);
    methods.append(item);
    card.append(methods);

    return card;
}

function renderRegion(region) {
    renderEmergency(region);

    const cards = region === 'other'
        ? [buildElsewhere()]
        : regions[region].lines.map(buildLine);

    linesGrid.replaceChildren(...cards);
}

document.querySelectorAll('input[name="region"]').forEach((input) => {
    input.addEventListener('change', () => {
        writeStorage(REGION_KEY, input.value);
        renderRegion(input.value);
    });
});

const startRegion = guessRegion();
document.querySelector(`input[name="region"][value="${startRegion}"]`).checked = true;
renderRegion(startRegion);

const peopleForm = document.getElementById('peopleForm');
const peopleList = document.getElementById('peopleList');
const peopleEmpty = document.getElementById('peopleEmpty');
const phoneInput = peopleForm.querySelector('input[name="phone"]');

phoneInput.addEventListener('input', () => phoneInput.setCustomValidity(''));

let people = readStorage(PEOPLE_KEY, []);

function confirmClick(button, confirmLabel, action) {
    if (button.dataset.armed === 'true') {
        action();
        return;
    }

    const originalHTML = button.innerHTML;

    button.dataset.armed = 'true';
    button.classList.add('armed');
    button.textContent = confirmLabel;

    setTimeout(() => {
        if (button.isConnected) {
            button.dataset.armed = 'false';
            button.classList.remove('armed');
            button.innerHTML = originalHTML;
        }
    }, 3000);
}

function buildPerson(person) {
    const item = makeElement('li', 'person');

    const avatar = makeElement('span', 'person-avatar', person.name.trim().charAt(0).toUpperCase());
    avatar.setAttribute('aria-hidden', 'true');

    const info = makeElement('span', 'person-info');
    const meta = person.relation ? `${person.relation} · ${person.phone}` : person.phone;
    info.append(
        makeElement('span', 'person-name', person.name),
        makeElement('span', 'person-meta', meta)
    );

    const actions = makeElement('span', 'person-actions');

    const call = makeElement('a', 'method-action', 'Call');
    call.href = `tel:${person.phone.replace(/[^\d+]/g, '')}`;
    call.setAttribute('aria-label', `Call ${person.name}`);

    const remove = makeElement('button', 'remove-btn');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${person.name}`);
    remove.append(makeIcon('icon-trash'));

    remove.addEventListener('click', () => {
        confirmClick(remove, 'Remove?', () => {
            people = people.filter((saved) => saved.id !== person.id);
            writeStorage(PEOPLE_KEY, people);
            renderPeople();
        });
    });

    actions.append(call, makeCopyButton(person.phone, person.phone), remove);
    item.append(avatar, info, actions);

    return item;
}

function renderPeople() {
    peopleList.replaceChildren(...people.map(buildPerson));
    peopleEmpty.hidden = people.length > 0;
}

peopleForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(peopleForm);
    const name = formData.get('name').trim();

    if (!name) {
        peopleForm.querySelector('input[name="name"]').focus();
        return;
    }

    if (formData.get('phone').replace(/\D/g, '').length < 3) {
        phoneInput.setCustomValidity('Please enter a phone number.');
        phoneInput.reportValidity();
        return;
    }

    people.push({
        id: Date.now().toString(36),
        name: name,
        relation: formData.get('relation').trim(),
        phone: formData.get('phone').trim()
    });

    writeStorage(PEOPLE_KEY, people);
    peopleForm.reset();
    renderPeople();
    peopleForm.querySelector('input[name="name"]').focus();
});

renderPeople();
