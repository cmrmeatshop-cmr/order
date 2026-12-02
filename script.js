// ⚠️ கீழே உள்ள இடத்தில் உங்கள் Web App URL-ஐ ("/exec" என்று முடியும் லிங்க்) பேஸ்ட் செய்யவும்
const API_URL = "https://script.google.com/macros/s/AKfycbwUY4gPzAh4ng1odcrW-ZG1YmGGQgjTN-zUYw_ZmghNB-PnRvBHXoxRkbp1rv1rzAz1/exec";
const MERCHANT_UPI_ID = "rashameerasha@okaxis";
const MERCHANT_NAME = "CMR Meat Shop";
// அடிப்படை கட் கைடு & ஆப்ஷன்கள் (விலை மற்றும் ஸ்டாக் Google Sheet-லிருந்து வரும்)
const itemConfigs = {
  biryani:  { unit: "kg", step: 0.25, guide: "நல்லி இல்லாத பெரிய துண்டுகள்" },
  chukka:   { unit: "kg", step: 0.25, guide: "சுக்கா & வறுவலுக்கான சின்ன துண்டுகள்" },
  boneless: { unit: "kg", step: 0.25, guide: "எலும்பு இல்லாத சுத்தமான கறி", options: ["Small Cut", "Medium Cut", "Big Cut"], defaultOption: "Medium Cut" },
  liver:    { unit: "kg", step: 0.25, guide: "ஃப்ரெஷ் ஈரல்", options: ["ஈரல் மிக்ஸிங்", "போன்லெஸ் ஈரல்"], defaultOption: "ஈரல் மிக்ஸிங்" },
  boti:     { unit: "kg", step: 0.5,  guide: "சுத்தம் செய்த போட்டி" },
  brain:    { unit: "pcs", step: 1,   guide: "ஃப்ரெஷ் மூளை (எண்ணிக்கையில்)" }
};

let liveMenu = [];

const menuListEl = document.getElementById("menuList");
const grandTotalEl = document.getElementById("grandTotal");
const custPhoneEl = document.getElementById("custPhone");
const phoneErrorEl = document.getElementById("phoneError");
const custNameEl = document.getElementById("custName");
const submitBtn = document.getElementById("submitBtn");
const orderForm = document.getElementById("orderForm");
const orderResultEl = document.getElementById("orderResult");

// 1. பேஜ் ஓபன் ஆகும்போது சேவ் ஆன பெயர்/நம்பர் & Google Sheet மெனு லோட் ஆகும்
window.addEventListener("DOMContentLoaded", () => {
  const savedPhone = localStorage.getItem("cmr_phone");
  const savedName = localStorage.getItem("cmr_name");
  if (savedPhone) custPhoneEl.value = savedPhone;
  if (savedName) custNameEl.value = savedName;
  loadMenuFromSheet();
});

// 2. Google Sheet-லிருந்து லைவ் விலை & ஸ்டாக் எடுக்கும்
async function loadMenuFromSheet() {
  menuListEl.innerHTML = `<p style="text-align:center; padding:15px; color:#666;">மெனு லோட் ஆகிறது...</p>`;
  try {
    const res = await fetch(API_URL);
    const data = await res.json();
    if (data.status === "success") {
      liveMenu = data.menu.filter(item => item.available); // YES உள்ளவை மட்டும் காட்டும்
      renderMenu();
    } else {
      menuListEl.innerHTML = `<p style="color:red;">மெனு லோட் ஆகவில்லை. மீண்டும் முயற்சிக்கவும்.</p>`;
    }
  } catch (err) {
    console.error(err);
    menuListEl.innerHTML = `<p style="color:red;">சர்வர் கனெக்ட் ஆகவில்லை. API_URL சரியா இருக்கான்னு பாருங்க.</p>`;
  }
}

// 3. மொபைல் நம்பர் செக் (10 இலக்கம்)
function validatePhone() {
  const phone = custPhoneEl.value.trim();
  const isValid = /^\d{10}$/.test(phone);
  if (phone.length === 0 || isValid) {
    phoneErrorEl.classList.add("hidden");
    custPhoneEl.classList.remove("input-error");
    return isValid;
  } else {
    phoneErrorEl.classList.remove("hidden");
    custPhoneEl.classList.add("input-error");
    return false;
  }
}
custPhoneEl.addEventListener("input", validatePhone);

// 4. மெனு டிஸ்ப்ளே
function renderMenu() {
  if (liveMenu.length === 0) {
    menuListEl.innerHTML = `<p style="text-align:center; color:#8b0000;">தற்போது ஸ்டாக் எதுவும் இல்லை.</p>`;
    return;
  }

  menuListEl.innerHTML = liveMenu.map(item => {
    const cfg = itemConfigs[item.id] || { unit: "kg", step: 0.25, guide: "" };
    const stockBadge = item.stockLimit !== null ? `<span style="color:#d32f2f; font-size:12px;"> (இருப்பு: ${item.stockLimit})</span>` : "";
    const maxAttr = item.stockLimit !== null ? `max="${item.stockLimit}"` : "";

    return `
      <div class="menu-item">
        <div class="item-header">
          <span class="item-name">${item.name}${stockBadge}</span>
          <span class="item-price">₹${item.price} / ${cfg.unit}</span>
        </div>
        <div class="item-guide">${cfg.guide}</div>
        <div class="item-controls">
          <input type="number" id="qty_${item.id}" min="0" ${maxAttr} step="${cfg.step}" placeholder="0 ${cfg.unit}" oninput="calculateTotal()" />
          ${cfg.options ? `
            <select id="opt_${item.id}">
              ${cfg.options.map(opt => `<option value="${opt}" ${opt === cfg.defaultOption ? "selected" : ""}>${opt}</option>`).join("")}
            </select>
          ` : ""}
        </div>
      </div>
    `;
  }).join("");
}

// 5. மொத்த தொகை கணக்கு
function calculateTotal() {
  let total = 0;
  liveMenu.forEach(item => {
    const inputEl = document.getElementById(`qty_${item.id}`);
    let qty = parseFloat(inputEl.value) || 0;
    if (item.stockLimit !== null && qty > item.stockLimit) {
      qty = item.stockLimit;
      inputEl.value = qty;
    }
    if (qty > 0) total += qty * item.price;
  });
  grandTotalEl.textContent = `₹${Math.round(total)}`;
}

// 6. ஆர்டரை Google Sheet-க்கு அனுப்புதல்
orderForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = custNameEl.value.trim();
  const phone = custPhoneEl.value.trim();
  const slot = document.getElementById("pickupSlot").value;

  if (!name) { alert("உங்கள் பெயரை உள்ளிடவும்!"); custNameEl.focus(); return; }
  if (!/^\d{10}$/.test(phone)) {
    phoneErrorEl.classList.remove("hidden");
    custPhoneEl.classList.add("input-error");
    custPhoneEl.focus();
    return;
  }
  if (!slot) { alert("பிக்கப் நேரத்தைத் தேர்ந்தெடுக்கவும்!"); return; }

  const selectedItems = [];
  const orderedQty = {};
  let total = 0;

  liveMenu.forEach(item => {
    const cfg = itemConfigs[item.id] || { unit: "kg" };
    const qty = parseFloat(document.getElementById(`qty_${item.id}`).value) || 0;
    if (qty > 0) {
      const opt = cfg.options ? ` (${document.getElementById(`opt_${item.id}`).value})` : "";
      const cost = Math.round(qty * item.price);
      total += cost;
      selectedItems.push(`${item.name}${opt}: ${qty} ${cfg.unit} = ₹${cost}`);
      orderedQty[item.id] = qty;
    }
  });

  if (selectedItems.length === 0) {
    alert("குறைந்தபட்சம் ஒரு கறி வகையையாவது தேர்ந்தெடுக்கவும்!");
    return;
  }

  localStorage.setItem("cmr_phone", phone);
  localStorage.setItem("cmr_name", name);

  const token = "CMR-" + Math.floor(1000 + Math.random() * 9000);
  const payload = {
    token,
    name,
    phone,
    slot,
    itemsText: selectedItems.join(" | "),
    total,
    orderedQty
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "ஆர்டர் பதிவாகிறது...";

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();

    if (result.status === "success") {
      const upiLink = `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${total}&cu=INR&tn=${encodeURIComponent("Order " + token)}`;

      orderResultEl.innerHTML = `
        <h3>✅ ஆர்டர் பதிவு செய்யப்பட்டது!</h3>
        <p><strong>டோக்கன் எண்:</strong> ${token}</p>
        <p><strong>பெயர்:</strong> ${name} (${phone})</p>
        <p><strong>பிக்கப் நேரம்:</strong> ${slot}</p>
        <hr style="margin: 8px 0;">
        <p>${selectedItems.join("<br>")}</p>
        <p style="margin-top: 8px; font-size: 18px;"><strong>மொத்த தொகை: ₹${total}</strong></p>
        
        <a href="${upiLink}" class="pay-btn">💳 ₹${total} செலுத்தவும் (GPay / UPI)</a>
        <p class="upi-note">பட்டனை கிளிக் செய்து பணம் செலுத்தவும். பணம் வந்ததும் ஆர்டர் கன்ஃபார்ம் ஆகும்.</p>
      `;
      orderResultEl.classList.remove("hidden");
      orderResultEl.scrollIntoView({ behavior: "smooth" });
      grandTotalEl.textContent = "₹0";
      loadMenuFromSheet(); // மூளை ஸ்டாக் குறைந்ததை உடனே அப்டேட் செய்யும்
    } else {
      alert("ஆர்டர் பதிவு செய்வதில் சிக்கல். மீண்டும் முயற்சிக்கவும்.");
    }
  } catch (err) {
    console.error(err);
    alert("நெட்வொர்க் சிக்கல்! ஆர்டர் சேவ் ஆகவில்லை.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "ஆர்டர் கன்ஃபார்ம் செய்";
  }
});