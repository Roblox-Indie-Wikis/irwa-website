function openEntityModal(element) {
    const entityData = element.getAttribute('data-entity');

    if (!entityData) {
        console.warn('[Entity Modal] No data-entity attribute found on element:', element);
        return;
    }

    let entity;
    try {
        entity = JSON.parse(entityData);
    } catch (error) {
        console.warn('[Entity Modal] Failed to parse entity data:', error, 'Element:', element, 'Data:', entityData);
        return;
    }

    const modal = document.getElementById('entityModal');
    if (!modal) return;

    const wasActive = modal.classList.contains('active');
    window.lastFocusedEntityButton = element;
    const modalContent = modal.querySelector('.modal-content');
    const name = document.getElementById('modalName');
    const desc = document.getElementById('modalDescription');
    const logo = document.getElementById('modalLogo');
    const joined = document.getElementById('modalJoined');
    const joinedItem = document.getElementById('modalJoinedItem');
    const team = document.getElementById('modalTeam');
    const teamItem = document.getElementById('modalTeamItem');
    const modalMeta = document.getElementById('modalMetaArea');
    const link = document.getElementById('modalSiteLink');
    const socials = document.getElementById('modalSocials');

    const baseUrl = document.documentElement.getAttribute('data-baseurl') || '/';
    const iconsBase = baseUrl.replace(/\/$/, '') + '/assets/svg/';

    name.textContent = entity.name || 'Unknown';
    desc.innerHTML = window.sanitizeHTML(entity.description || 'No description available.');

    const logoUrl = element.dataset.logo || '';
    logo.alt = `${entity.name || 'Entity'} logo`;
    logo.hidden = true;
    logo.onload = () => { logo.hidden = false; };

    if (logoUrl) {
        logo.src = logoUrl;
    } else {
        logo.removeAttribute('src');
    }

    const modalLeft = modal.querySelector('.modal-left');
    if (logoUrl) {
        const safeLogoUrl = logoUrl.replace(/["\\]/g, '\\$&');
        modalLeft.style.setProperty('--logo-url', `url("${safeLogoUrl}")`);
    } else {
        modalLeft.style.removeProperty('--logo-url');
    }

    const hasJoined = Boolean(entity.joined);
    const hasTeam = Boolean(entity.representative);

    if (hasJoined) {
        joinedItem.style.display = '';
        joined.textContent = entity.joined;
    } else {
        joinedItem.style.display = 'none';
        joined.textContent = 'N/A';
    }

    if (hasTeam) {
        teamItem.style.display = '';
        team.textContent = entity.representative;
    } else {
        teamItem.style.display = 'none';
        team.textContent = '';
    }

    if (hasJoined || hasTeam) {
        modalMeta.style.display = '';
        modal.querySelector('.modal-header-grid')?.classList.remove('no-meta');
    } else {
        modalMeta.style.display = 'none';
        modal.querySelector('.modal-header-grid')?.classList.add('no-meta');
    }

    const getSafeUrl = (value, { allowRelative = false } = {}) => {
        if (!value) return null;
        try {
           const url = new URL(value, window.location.origin);
            const allowedProtocols = new Set(['http:', 'https:']);
            if (!allowedProtocols.has(url.protocol)) return null;
            if (!allowRelative && url.origin === window.location.origin && !/^https?:/i.test(value)) {
                return null;
            }
            return url;
        } catch {
            return null;
        }
    };

    if (entity.link) {
        const url = getSafeUrl(entity.link, { allowRelative: true });
        if (url) {
            url.searchParams.set('utm_source', 'irwa-website');
            link.href = url.toString();
            link.hidden = false;
            link.style.display = 'inline-flex';
        } else {
            link.removeAttribute('href');
            link.hidden = true;
            link.style.display = 'none';
        }
    } else {
        link.removeAttribute('href');
        link.hidden = true;
        link.style.display = 'none';
    }

    socials.textContent = '';
    const addSocial = (href, type) => {
        const url = getSafeUrl(href);
        if (!url) return;
        const typeKey = type.toLowerCase();
        const socialLabels = {
            game: 'Roblox Game',
            discord: 'Discord Server',
            twitter: 'X / Twitter',
            kofi: 'Ko-fi',
            github: 'GitHub'
        };
        const label = socialLabels[typeKey] || type;
        const a = document.createElement('a');
        a.href = url.toString();
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', label);
        a.title = label;

        const img = document.createElement('img');
        const iconName = typeKey === 'game' ? 'roblox' : typeKey;
        img.src = `${iconsBase}${iconName}.svg`;
        img.alt = '';
        img.ariaHidden = 'true';
        img.className = 'social-icon';
        img.width = 24;
        img.height = 24;

        img.onerror = function () {
            const textFallback = document.createElement('span');
            textFallback.textContent = type;
            textFallback.className = 'social-text-fallback';
            this.replaceWith(textFallback);
        };

        a.appendChild(img);
        socials.appendChild(a);
    };

    addSocial(entity.game_link || '', 'Game');
    addSocial(entity.discord, 'Discord');
    addSocial(entity.twitter, 'Twitter');
    addSocial(entity.kofi, 'Kofi');
    addSocial(entity.github, 'GitHub');

    modal.classList.add('active');
    modalContent.focus();
    if (!wasActive) {
        document.addEventListener('keydown', trapEntityModalFocus);
    }
}

function closeEntityModal() {
    const modal = document.getElementById('entityModal');
    modal.classList.remove('active');

    let transitionFinished = false;
    const cleanup = () => {
        if (transitionFinished) return;
        transitionFinished = true;

        modal.removeEventListener('transitionend', cleanup);
        modal.removeEventListener('animationend', cleanup);

        if (modal.classList.contains('active')) return;

        document.removeEventListener('keydown', trapEntityModalFocus);
        if (window.lastFocusedEntityButton) window.lastFocusedEntityButton.focus();
    };

    modal.addEventListener('transitionend', cleanup);
    modal.addEventListener('animationend', cleanup);
    setTimeout(cleanup, 400);
}

function cycleEntityModal(direction) {
    const triggers = Array.from(document.querySelectorAll('.members-grid .member-box[data-entity]'));
    if (triggers.length < 2) return;

    const currentIndex = triggers.indexOf(window.lastFocusedEntityButton);
    const startingIndex = currentIndex === -1 ? 0 : currentIndex;
    const nextIndex = (startingIndex + direction + triggers.length) % triggers.length;

    openEntityModal(triggers[nextIndex]);
}

function trapEntityModalFocus(e) {
    const modal = document.getElementById('entityModal');
    if (!modal.classList.contains('active')) return;

    if (e.key === 'Escape') {
        e.preventDefault();
        closeEntityModal();
        return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        cycleEntityModal(e.key === 'ArrowRight' ? 1 : -1);
        return;
    }

    if (e.key === 'Tab') {
        const focusable = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
            if (document.activeElement === first) {
                last.focus();
                e.preventDefault();
            }
        } else {
            if (document.activeElement === last) {
                first.focus();
                e.preventDefault();
            }
        }
    }
}

window.openEntityModal = openEntityModal;
window.closeEntityModal = closeEntityModal;
window.cycleEntityModal = cycleEntityModal;
