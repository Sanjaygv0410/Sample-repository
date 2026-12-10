(() => {
  "use strict";

  const SAMPLE_LOCATION = {
    latitude: 28.6315,
    longitude: 77.2167,
    title: "Connaught Place",
    address: "New Delhi, India",
    source: "sample"
  };
  const CONTACTS_KEY = "guardian-x-demo-contacts";
  const CONTACTS_DEFAULT = [
    { id: "contact-1", name: "Aarav Verma", relationship: "Brother", phone: "+91 ••••• 1842", primary: true },
    { id: "contact-2", name: "Meera Kapoor", relationship: "Close friend", phone: "+91 ••••• 2086", primary: false },
    { id: "contact-3", name: "Rohan Mehta", relationship: "Roommate", phone: "+91 ••••• 7315", primary: false }
  ];
  const HELP_LISTINGS = [
    { id: "help-1", name: "City General Hospital", type: "hospital", detail: "Sample listing · address and distance not verified", icon: "✚" },
    { id: "help-2", name: "Central Community Police Desk", type: "police", detail: "Sample listing · address and distance not verified", icon: "✦" },
    { id: "help-3", name: "Neighbourhood Pharmacy", type: "pharmacy", detail: "Sample listing · address and distance not verified", icon: "＋" },
    { id: "help-4", name: "Regional Emergency Clinic", type: "emergency", detail: "Sample listing · address and distance not verified", icon: "!" }
  ];
  const views = [...document.querySelectorAll("[data-view]")];
  const pageLabels = { home: "Overview", sos: "SOS assistance", map: "Live location", assistant: "Safety assistant", contacts: "Trusted contacts", nearby: "Nearby help", profile: "Profile & settings", auth: "Sign in" };
  let contacts = loadContacts();
  let location = { ...SAMPLE_LOCATION };
  let countdownTimer = null;
  let toastTimer = null;
  let authMode = "login";

  function loadContacts() {
    try {
      const saved = localStorage.getItem(CONTACTS_KEY);
      if (saved === null) return CONTACTS_DEFAULT.map(contact => ({ ...contact }));
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.every(contact => contact && typeof contact.id === "string" && typeof contact.name === "string" && typeof contact.relationship === "string" && typeof contact.phone === "string" && typeof contact.primary === "boolean")) return parsed;
    } catch (error) {
      console.warn("Unable to load demo contacts from this browser.", error);
    }
    return CONTACTS_DEFAULT.map(contact => ({ ...contact }));
  }

  function saveContacts() {
    try {
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
    } catch (error) {
      console.error("Unable to save demo contacts.", error);
      showNotice("Could not save contacts", "Your browser could not save this change. Check browser storage permissions and try again.");
      return false;
    }
    return true;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase();
  }

  function renderMiniContacts(targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = contacts.length
      ? contacts.slice(0, 3).map(contact => `<div class="mini-contact"><span class="mini-contact-avatar">${escapeHtml(initials(contact.name))}</span><span><strong>${escapeHtml(contact.name)}</strong><small>${escapeHtml(contact.relationship)}</small></span>${contact.primary ? '<span class="mini-primary">PRIMARY</span>' : ""}</div>`).join("")
      : '<p class="empty-contacts">No trusted contacts added yet.</p>';
  }

  function renderContacts() {
    const grid = document.getElementById("contacts-grid");
    grid.innerHTML = contacts.length ? contacts.map(contact => `
      <article class="contact-card card">
        <div class="contact-card-head">
          <span class="contact-avatar">${escapeHtml(initials(contact.name))}</span>
          <span class="contact-name-block"><strong>${escapeHtml(contact.name)}</strong><small>${escapeHtml(contact.relationship)}</small>${contact.primary ? '<span class="contact-primary-tag">PRIMARY CONTACT</span>' : ""}</span>
          <button class="contact-card-menu" data-action="edit-contact" data-contact-id="${escapeHtml(contact.id)}" aria-label="Edit ${escapeHtml(contact.name)}">···</button>
        </div>
        <div class="contact-phone-row"><span class="contact-phone-icon">☎</span><span>${escapeHtml(contact.phone)}</span></div>
        <div class="contact-card-actions">
          <button class="secondary-button" data-action="call-contact" data-contact-id="${escapeHtml(contact.id)}">☎ &nbsp; Quick call</button>
          ${contact.primary ? '<button class="secondary-button" disabled>Primary</button>' : `<button class="secondary-button" data-action="set-primary" data-contact-id="${escapeHtml(contact.id)}">Set primary</button>`}
          <button class="secondary-button danger-text" data-action="remove-contact" data-contact-id="${escapeHtml(contact.id)}" aria-label="Remove ${escapeHtml(contact.name)}">Remove</button>
        </div>
      </article>`).join("") : '<div class="empty-contacts card"><h3>No trusted contacts yet</h3><p>Add someone you trust to complete your demo setup.</p></div>';
    renderMiniContacts("sos-contact-list");
    renderMiniContacts("map-contact-list");
    renderMiniContacts("profile-contact-list");
    document.getElementById("contact-count-home").textContent = String(contacts.length);
  }

  function renderNearby(filter = "all") {
    const listings = filter === "all" ? HELP_LISTINGS : HELP_LISTINGS.filter(item => item.type === filter);
    document.getElementById("nearby-list").innerHTML = listings.map(item => `
      <article class="help-card card">
        <div class="help-card-row"><span class="help-type-icon ${item.type}">${item.icon}</span><span><h3>${escapeHtml(item.name)}</h3><small class="help-type-label">${escapeHtml(item.type)}</small></span></div>
        <p>${escapeHtml(item.detail)}</p><span class="demo-listing-label">DEMO LISTING · NOT VERIFIED</span>
      </article>`).join("");
  }

  function navigate(viewName) {
    const target = views.find(view => view.dataset.view === viewName);
    if (!target) return;
    views.forEach(view => view.classList.toggle("active", view === target));
    document.querySelectorAll("[data-navigate]").forEach(button => {
      const active = button.dataset.navigate === viewName;
      button.classList.toggle("active", active && button.classList.contains("nav-link"));
      button.classList.toggle("active", active && button.classList.contains("bottom-nav-link"));
      if (button.classList.contains("nav-link") || button.classList.contains("bottom-nav-link")) button.setAttribute("aria-current", active ? "page" : "false");
    });
    document.getElementById("page-label").textContent = pageLabels[viewName] || "Overview";
    if (viewName === "contacts") renderContacts();
    if (viewName === "nearby") renderNearby();
    if (viewName === "sos") renderMiniContacts("sos-contact-list");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function showNotice(title, message, eyebrow = "GUARDIAN X") {
    document.getElementById("notice-title").textContent = title;
    document.getElementById("notice-message").textContent = message;
    document.getElementById("notice-eyebrow").textContent = eyebrow;
    document.getElementById("notice-dialog").showModal();
  }

  function renderLocation() {
    const isReal = location.source === "device";
    const lat = location.latitude;
    const lon = location.longitude;
    const latDirection = lat >= 0 ? "N" : "S";
    const lonDirection = lon >= 0 ? "E" : "W";
    const latText = `${Math.abs(lat).toFixed(4)}° ${latDirection}`;
    const lonText = `${Math.abs(lon).toFixed(4)}° ${lonDirection}`;
    document.getElementById("home-location-title").textContent = location.title;
    document.getElementById("home-location-address").textContent = location.address;
    document.getElementById("home-location-coords").textContent = `${isReal ? "Device location" : "Sample coordinates"} · ${latText}, ${lonText}`;
    document.getElementById("home-map-label").textContent = isReal ? "Device location" : "Sample location";
    document.getElementById("map-place-title").textContent = `${location.title}, ${location.address}`;
    document.getElementById("map-source-label").textContent = isReal ? "DEVICE LOCATION" : "SAMPLE LOCATION";
    document.getElementById("map-embed-note").textContent = `${isReal ? "Device location" : "Sample coordinates"} shown · Map provided by OpenStreetMap`;
    document.getElementById("sos-location-title").textContent = `${location.title}, ${location.address}`;
    document.getElementById("sos-location-coordinate").textContent = `${isReal ? "Device coordinates" : "Sample coordinates"} · ${latText}, ${lonText}`;
    document.getElementById("latitude-value").textContent = latText;
    document.getElementById("longitude-value").textContent = lonText;
    const delta = 0.01;
    const bbox = `${lon - delta}%2C${lat - delta}%2C${lon + delta}%2C${lat + delta}`;
    document.getElementById("osm-map").src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
  }

  function requestLocation() {
    const feedback = document.getElementById("location-feedback");
    if (!navigator.geolocation) {
      feedback.textContent = "This browser does not support device location. The sample location remains in use.";
      return;
    }
    feedback.textContent = "Requesting one-time location permission…";
    navigator.geolocation.getCurrentPosition(position => {
      location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        title: "Current device position",
        address: "Approximate location from this device",
        source: "device"
      };
      renderLocation();
      document.getElementById("permission-setting-status").textContent = "Granted · one-time location available";
      feedback.textContent = "Device location updated. No background tracking is active.";
    }, error => {
      let detail = "The sample location remains in use.";
      if (error.code === error.PERMISSION_DENIED) {
        detail = "Permission was denied. You can enable it in your browser settings; the sample location remains in use.";
        document.getElementById("permission-setting-status").textContent = "Denied · sample location in use";
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        detail = "Your device location is unavailable right now. The sample location remains in use.";
      } else if (error.code === error.TIMEOUT) {
        detail = "The location request timed out. The sample location remains in use.";
      }
      feedback.textContent = detail;
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }

  function shareLocation() {
    const description = location.source === "device" ? "Current device location" : "Guardian X demo location (sample)";
    const text = `${description}: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}. ${location.source === "sample" ? "Sample coordinates; not a live location." : "One-time location only; background tracking is off."}`;
    const url = `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=16/${location.latitude}/${location.longitude}`;
    const feedback = document.getElementById("location-feedback");
    if (navigator.share) {
      navigator.share({ title: "Guardian X location", text, url }).then(() => {
        feedback.textContent = "Share sheet opened. Your location is shared only if you choose a recipient and confirm.";
        document.getElementById("location-share-status").textContent = "Share sheet opened";
      }).catch(error => {
        if (error.name !== "AbortError") feedback.textContent = "The share sheet could not be opened. You can copy the coordinates instead.";
      });
      return;
    }
    const copyText = `${text} ${url}`;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(copyText).then(() => {
        feedback.textContent = "Location details copied. Nothing was sent.";
        document.getElementById("location-share-status").textContent = "Copied · not sent";
      }).catch(() => showNotice("Could not copy location", "Clipboard access was unavailable. Check your browser permissions and try again."));
    } else {
      showNotice("Sharing unavailable", "This browser does not support a secure share sheet or clipboard here. No location was sent.");
    }
  }

  function startSosCountdown() {
    clearInterval(countdownTimer);
    let remaining = 5;
    document.getElementById("sos-idle").querySelector("#sos-status-title").textContent = "SOS countdown";
    document.getElementById("sos-status-copy").textContent = "Demo only. No calls, messages, or dispatch will occur when the countdown ends.";
    document.getElementById("countdown-number").textContent = String(remaining);
    document.getElementById("countdown-wrap").hidden = false;
    document.getElementById("sos-start-button").hidden = true;
    document.getElementById("sos-cancel-button").hidden = false;
    countdownTimer = setInterval(() => {
      remaining -= 1;
      document.getElementById("countdown-number").textContent = String(remaining);
      if (remaining <= 0) {
        clearInterval(countdownTimer);
        document.getElementById("sos-idle").hidden = true;
        document.getElementById("sos-confirmed").hidden = false;
      }
    }, 1000);
  }

  function cancelSos() {
    clearInterval(countdownTimer);
    document.getElementById("sos-idle").querySelector("#sos-status-title").textContent = "Need help?";
    document.getElementById("sos-status-copy").textContent = "Start a simulated SOS to preview the emergency flow. Nothing is sent to contacts or emergency services.";
    document.getElementById("countdown-wrap").hidden = true;
    document.getElementById("sos-start-button").hidden = false;
    document.getElementById("sos-cancel-button").hidden = true;
    showToast("Demo countdown cancelled. Nothing was sent.");
  }

  function endSos() {
    document.getElementById("sos-confirmed").hidden = true;
    document.getElementById("sos-idle").hidden = false;
    clearInterval(countdownTimer);
    document.getElementById("sos-idle").querySelector("#sos-status-title").textContent = "Need help?";
    document.getElementById("sos-status-copy").textContent = "Start a simulated SOS to preview the emergency flow. Nothing is sent to contacts or emergency services.";
    document.getElementById("countdown-wrap").hidden = true;
    document.getElementById("sos-start-button").hidden = false;
    document.getElementById("sos-cancel-button").hidden = true;
    showToast("Demo SOS ended. Nothing was sent.");
  }

  function openContactDialog(contact = null) {
    const dialog = document.getElementById("contact-dialog");
    document.getElementById("contact-dialog-title").textContent = contact ? "Edit trusted contact" : "Add a trusted contact";
    document.getElementById("contact-dialog-eyebrow").textContent = contact ? "YOUR CIRCLE" : "ADD CONTACT";
    document.getElementById("contact-id").value = contact ? contact.id : "";
    document.getElementById("contact-name").value = contact ? contact.name : "";
    document.getElementById("contact-relationship").value = contact ? contact.relationship : "";
    document.getElementById("contact-phone").value = contact ? contact.phone : "";
    document.getElementById("contact-primary").checked = contact ? contact.primary : contacts.length === 0;
    document.getElementById("contact-feedback").textContent = "";
    dialog.showModal();
    document.getElementById("contact-name").focus();
  }

  function contactById(id) {
    return contacts.find(contact => contact.id === id);
  }

  function removeContact(id) {
    const contact = contactById(id);
    if (!contact) return;
    if (!window.confirm(`Remove ${contact.name} from your demo contacts?`)) return;
    const wasPrimary = contact.primary;
    contacts = contacts.filter(item => item.id !== id);
    if (wasPrimary && contacts.length) contacts[0].primary = true;
    if (saveContacts()) {
      renderContacts();
      showToast("Contact removed from this demo.");
    }
  }

  const responses = [
    {
      match: /unsafe|walking home|walk home|followed|being followed|stalk/i,
      reply: "Trust your instincts. If you can, head toward a busy, well-lit place that is open and staffed. Call someone you trust and stay on the line. Avoid going somewhere isolated or sharing more personal details. If you’re in immediate danger, contact local emergency services. This demo can’t contact anyone for you."
    },
    {
      match: /emergency|danger|help me|sos/i,
      reply: "If you’re in immediate danger, call your local emergency number now and tell them where you are. Move toward a public, staffed place if it’s safe to do so. Contact someone you trust. Guardian X’s SOS in this demo is simulated and does not alert responders or contacts."
    },
    {
      match: /hospital|pharmacy|police|nearby|near me/i,
      reply: "Nearby Help in this demo contains sample listings only; they are not live, verified, or distance-checked. Open Nearby Help to explore the examples, but verify any real-world address and availability before travelling. If this is urgent, contact local emergency services."
    },
    {
      match: /share|location|track/i,
      reply: "Open Live location and choose “Use my current location” to request a one-time browser location. You can then choose “Share location” to open your device’s share sheet. No background tracking is active, and nothing is sent until you confirm a recipient."
    },
    {
      match: /commute|travel|route|journey/i,
      reply: "Before you leave, check your route and transport options, keep your phone charged, and let someone you trust know your plan. Prefer well-lit, populated routes. Consider agreeing on a check-in time. If you feel unsafe, move to a staffed public place and contact someone you trust."
    },
    {
      match: /contact|friend|family|call/i,
      reply: "You can manage your trusted circle from Trusted Contacts. The contacts in this demo are sample entries, and the quick-call buttons do not place calls. For urgent help, use your device to contact someone directly."
    }
  ];

  function appendMessage(text, sender) {
    const container = document.getElementById("chat-messages");
    const row = document.createElement("div");
    row.className = `message-row ${sender === "user" ? "user-message" : "assistant-message"}`;
    const avatar = sender === "assistant" ? '<span class="assistant-avatar tiny">✳</span>' : "";
    const content = document.createElement("div");
    content.className = "message-content";
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = text;
    const stamp = document.createElement("small");
    stamp.textContent = sender === "assistant" ? "Guardian Guide · demo" : "You";
    content.append(bubble, stamp);
    row.innerHTML = avatar;
    row.append(content);
    container.append(row);
    container.scrollTop = container.scrollHeight;
  }

  function sendAssistantMessage(text) {
    const message = text.trim();
    if (!message) return;
    appendMessage(message, "user");
    document.getElementById("suggested-prompts").hidden = true;
    const container = document.getElementById("chat-messages");
    const typing = document.createElement("div");
    typing.className = "message-row assistant-message typing-row";
    typing.innerHTML = '<span class="assistant-avatar tiny">✳</span><div class="message-content"><div class="message-bubble typing-bubble" aria-label="Assistant is typing"><i></i><i></i><i></i></div></div>';
    container.append(typing);
    container.scrollTop = container.scrollHeight;
    const response = responses.find(item => item.match.test(message))?.reply
      || "I can offer general, practical safety suggestions. Consider moving to a public place and contacting someone you trust if something feels wrong. For immediate danger, contact local emergency services. I’m a scripted demo and can’t assess your situation or send help.";
    setTimeout(() => {
      typing.remove();
      appendMessage(response, "assistant");
    }, 800);
  }

  function setAuthMode(mode) {
    authMode = mode;
    const registering = mode === "register";
    document.querySelectorAll(".auth-tab").forEach(tab => {
      const active = tab.dataset.authMode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    document.getElementById("auth-name").hidden = !registering;
    document.getElementById("auth-name-label").hidden = !registering;
    document.getElementById("auth-name").required = registering;
    document.getElementById("auth-password").autocomplete = registering ? "new-password" : "current-password";
    document.getElementById("auth-heading").textContent = registering ? "Create your account" : "Sign in";
    document.querySelector(".auth-submit").textContent = registering ? "Create account" : "Sign in";
    document.querySelector(".auth-subtitle").textContent = registering ? "Set up your Guardian X account." : "Sign in to your Guardian X account.";
    document.querySelector(".password-label-row .text-action").hidden = registering;
    document.getElementById("auth-feedback").textContent = "";
  }

  document.addEventListener("click", event => {
    const navigation = event.target.closest("[data-navigate]");
    if (navigation) {
      event.preventDefault();
      navigate(navigation.dataset.navigate);
      return;
    }
    const prompt = event.target.closest("[data-prompt]");
    if (prompt) {
      sendAssistantMessage(prompt.dataset.prompt);
      return;
    }
    const authTab = event.target.closest("[data-auth-mode]");
    if (authTab) {
      setAuthMode(authTab.dataset.authMode);
      return;
    }
    const filter = event.target.closest("[data-filter]");
    if (filter) {
      document.querySelectorAll(".filter-chip").forEach(chip => chip.classList.toggle("selected", chip === filter));
      renderNearby(filter.dataset.filter);
      return;
    }
    const action = event.target.closest("[data-action]");
    if (!action) return;
    const contactId = action.dataset.contactId;
    switch (action.dataset.action) {
      case "open-sos": navigate("sos"); break;
      case "start-sos": startSosCountdown(); break;
      case "cancel-sos": cancelSos(); break;
      case "end-sos": endSos(); break;
      case "locate-me": requestLocation(); break;
      case "share-location": shareLocation(); break;
      case "copy-coordinates": {
        const text = `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)} (${location.source === "sample" ? "sample" : "device"})`;
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(() => showToast("Coordinates copied. Nothing was shared.")).catch(() => showNotice("Could not copy coordinates", "Clipboard access was unavailable. No location was shared."));
        } else {
          showNotice("Copy unavailable", "Clipboard access is not available in this browser context. Nothing was shared.");
        }
        break;
      }
      case "add-contact": openContactDialog(); break;
      case "edit-contact": openContactDialog(contactById(contactId)); break;
      case "set-primary": contacts = contacts.map(item => ({ ...item, primary: item.id === contactId })); if (saveContacts()) { renderContacts(); showToast("Primary contact updated."); } break;
      case "remove-contact": removeContact(contactId); break;
      case "call-contact": {
        const contact = contactById(contactId);
        if (contact) showNotice("Demo call only", `A call to ${contact.name} has not been placed. This demo cannot call contacts. Use your device’s phone app to contact someone directly.`, "TRUSTED CONTACTS");
        break;
      }
      case "close-contact-dialog": document.getElementById("contact-dialog").close(); break;
      case "close-notice": document.getElementById("notice-dialog").close(); break;
      case "notifications": showNotice("Notifications", "This demo does not receive or send safety notifications. You can explore the notification preference in Profile & settings.", "DEMO PREFERENCE"); break;
      case "privacy-info": showNotice("Privacy in this demo", "The sample location is not live. Device location is requested only when you choose to use it. This app does not track location in the background or send alerts.", "PRIVACY CONTROLS"); break;
      case "edit-profile": showNotice("Demo profile", "Profile editing is not connected to an account service. This sample profile is for exploration only.", "ACCOUNT SETTINGS"); break;
      case "forgot-password": showNotice("Password reset unavailable", "Password reset is not connected in this demo. No account or email will be changed.", "AUTHENTICATION DEMO"); break;
      case "google-signin": showNotice("Google sign-in unavailable", "Google sign-in is a visual demo only and is not connected to an identity provider.", "AUTHENTICATION DEMO"); break;
      case "continue-demo": navigate("home"); break;
      case "logout": navigate("auth"); setAuthMode("login"); break;
      case "toggle-password": {
        const input = document.getElementById("auth-password");
        input.type = input.type === "password" ? "text" : "password";
        action.setAttribute("aria-label", input.type === "password" ? "Show password" : "Hide password");
        break;
      }
      case "all-activity": showNotice("Demo activity", "All activity shown here is sample data for demonstration only. No real-world events have been recorded.", "YOUR TIMELINE"); break;
      case "reset-chat": {
        document.getElementById("chat-messages").innerHTML = '<div class="chat-day-divider"><span>TODAY</span></div><div class="message-row assistant-message"><span class="assistant-avatar tiny">✳</span><div class="message-content"><div class="message-bubble">Hi Sanjay — I can offer practical safety suggestions. What’s on your mind?</div><small>Guardian Guide · demo</small></div></div>';
        document.getElementById("suggested-prompts").hidden = false;
        break;
      }
    }
  });

  document.getElementById("contact-form").addEventListener("submit", event => {
    event.preventDefault();
    const id = document.getElementById("contact-id").value;
    const primary = document.getElementById("contact-primary").checked || contacts.length === 0;
    const updatedContact = {
      id: id || `contact-${Date.now()}`,
      name: document.getElementById("contact-name").value.trim(),
      relationship: document.getElementById("contact-relationship").value.trim(),
      phone: document.getElementById("contact-phone").value.trim(),
      primary
    };
    if (!updatedContact.name || !updatedContact.relationship || !updatedContact.phone) {
      document.getElementById("contact-feedback").textContent = "Please fill in all fields.";
      return;
    }
    if (primary) contacts = contacts.map(contact => ({ ...contact, primary: false }));
    if (id) contacts = contacts.map(contact => contact.id === id ? updatedContact : contact);
    else contacts.push(updatedContact);
    if (saveContacts()) {
      document.getElementById("contact-dialog").close();
      renderContacts();
      showToast(id ? "Contact updated in this demo." : "Contact added to this demo.");
    }
  });

  document.getElementById("chat-form").addEventListener("submit", event => {
    event.preventDefault();
    const input = document.getElementById("chat-input");
    sendAssistantMessage(input.value);
    input.value = "";
  });

  document.getElementById("auth-form").addEventListener("submit", event => {
    event.preventDefault();
    document.getElementById("auth-feedback").textContent = authMode === "register"
      ? "Registration is a demo only. No account was created. Choose “Explore demo” to continue."
      : "Sign-in is a demo only. No credentials were sent. Choose “Explore demo” to continue.";
  });

  document.querySelectorAll(".switch").forEach(toggle => toggle.addEventListener("click", () => {
    const isOn = toggle.getAttribute("aria-checked") === "true";
    toggle.setAttribute("aria-checked", String(!isOn));
    showToast(!isOn ? "Demo preference enabled." : "Demo preference disabled. No notifications are sent.");
  }));

  renderContacts();
  renderNearby();
  renderLocation();
  document.getElementById("current-date").textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long"
  }).toUpperCase();
})();
