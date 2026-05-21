// ==========================================
// TELEGRAM BOT SOZLAMALARI (Ixtiyoriy)
// ==========================================
const TG_BOT_TOKEN = "BOT_TOKENINI_SHUYERGA_YOZING"; 
const TG_CHAT_ID = "CHAT_ID_RAQAMINI_SHUYERGA_YOZING";     

// Global O'zgaruvchilar
let cart = [];
let favorites = [];
let currentCategory = 'all';
let selectedOrderType = 'delivery'; // delivery, pickup, table
let countdownInterval = null;

// ==========================================
// 1. DYNAMIC QUANTITY PANEL INTERACTION ([-] 1 [+])
// ==========================================
function handleAddToCart(event, id, name, price, image) {
    const btnWrapper = event.target.closest('.add-btn-wrapper');
    if (btnWrapper) {
        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.classList.add('particle');
            const angle = (i / 8) * Math.PI * 2;
            const distance = 30 + Math.random() * 25; 
            const x = Math.cos(angle) * distance + 'px';
            const y = Math.sin(angle) * distance + 'px';
            particle.style.setProperty('--x', x);
            particle.style.setProperty('--y', y);
            btnWrapper.appendChild(particle);
            setTimeout(() => particle.remove(), 450);
        }
    }
    addToCart(id, name, price, image);
}

function addToCart(id, name, price, image) {
    const existingItem = cart.find(item => item.id === id);
    if (existingItem) { 
        existingItem.quantity += 1; 
    } else { 
        cart.push({ id, name, price, image, quantity: 1 }); 
    }
    updateUIForProduct(id);
    updateBadges();
}

function changeQuantityFromMenu(id, change) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    item.quantity += change;
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== id);
    }
    updateUIForProduct(id);
    updateBadges();
    if(document.getElementById('cart-screen').classList.contains('active')) renderCart();
}

function updateUIForProduct(id) {
    const item = cart.find(i => i.id === id);
    const addBtn = document.getElementById(`btn-add-${id}`);
    const ctrlPanel = document.getElementById(`ctrl-${id}`);
    const qtyText = document.getElementById(`qty-text-${id}`);

    if (item && item.quantity > 0) {
        if (addBtn) addBtn.style.opacity = '0';
        if (ctrlPanel) ctrlPanel.classList.add('active');
        if (qtyText) qtyText.innerText = item.quantity;
    } else {
        if (addBtn) addBtn.style.opacity = '1';
        if (ctrlPanel) ctrlPanel.classList.remove('active');
    }
}

// ==========================================
// 2. LIVE SEARCH (JONLI QIDIRUV)
// ==========================================
function handleLiveSearch() {
    const query = document.getElementById('menu-search-input').value.toLowerCase().trim();
    const cards = document.querySelectorAll('.app-card');

    cards.forEach(card => {
        const title = card.querySelector('h3').innerText.toLowerCase();
        const description = card.querySelector('p').innerText.toLowerCase();
        const matchesSearch = title.includes(query) || description.includes(query);
        
        const cardCat = card.getAttribute('data-cat');
        const isFav = favorites.includes(card.id.replace('card-', ''));
        
        let matchesCategory = true;
        if (currentCategory === 'fav') matchesCategory = isFav;
        else if (currentCategory !== 'all') matchesCategory = (cardCat === currentCategory);

        if (matchesSearch && matchesCategory) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// ==========================================
// 3. SEVIMLILAR TIZIMI
// ==========================================
function toggleFavorite(id) {
    const card = document.getElementById(`card-${id}`);
    const favBtn = card.querySelector('.fav-btn');
    
    if (favorites.includes(id)) {
        favorites = favorites.filter(favId => favId !== id);
        favBtn.classList.remove('active');
    } else {
        favorites.push(id);
        favBtn.classList.add('active');
    }

    if (currentCategory === 'fav') {
        filterCategory('fav', document.querySelector('.chip[onclick*="fav"]'));
    }
}

function filterCategory(category, chipElement) {
    currentCategory = category;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chipElement.classList.add('active');
    handleLiveSearch();
}

// ==========================================
// 4. THEME TOGGLE
// ==========================================
function toggleTheme() {
    const body = document.body;
    const icon = document.getElementById('theme-toggle-icon');
    body.classList.toggle('light-theme');
    if (body.classList.contains('light-theme')) {
        icon.className = 'fa-solid fa-sun';
    } else {
        icon.className = 'fa-solid fa-moon';
    }
}

// ==========================================
// 5. KARTA FORMATLASH VA TURINI ANIQLASH (UZCARD / HUMO)
// ==========================================
function formatCardNumber(input) {
    let value = input.value.replace(/\D/g, ''); 
    let formatted = '';
    for (let i = 0; i < value.length; i++) {
        if (i > 0 && i % 4 === 0) formatted += ' ';
        formatted += value[i];
    }
    input.value = formatted;

    // 🛠️ SMART BRAND DETECTION
    const badge = document.getElementById('card-brand-label');
    if (value.startsWith('8600')) {
        badge.innerText = "UzCard";
        badge.className = "card-brand-badge brand-uzcard";
    } else if (value.startsWith('9860') || value.startsWith('5614')) {
        badge.innerText = "Humo";
        badge.className = "card-brand-badge brand-humo";
    } else if (value.length > 0) {
        badge.innerText = "Karta";
        badge.className = "card-brand-badge brand-uzcard";
        badge.style.background = "#555";
    } else {
        badge.style.display = 'none';
    }
}

function formatCardDate(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length > 2) {
        input.value = value.substring(0, 2) + '/' + value.substring(2, 4);
    } else {
        input.value = value;
    }
}

// ==========================================
// 6. BUYURTMA TURI ALMASHINUVI
// ==========================================
function changeOrderType(type) {
    selectedOrderType = type;
    document.querySelectorAll('.type-card').forEach(c => c.classList.remove('active'));
    document.getElementById('input-delivery-box').classList.remove('visible');
    document.getElementById('input-table-box').classList.remove('visible');

    if (type === 'delivery') {
        document.getElementById('type-delivery').classList.add('active');
        document.getElementById('input-delivery-box').classList.add('visible');
    } else if (type === 'pickup') {
        document.getElementById('type-pickup').classList.add('active');
    } else if (type === 'table') {
        document.getElementById('type-table').classList.add('active');
        document.getElementById('input-table-box').classList.add('visible');
    }
}

// ==========================================
// 7. JONLI LIVE TAYMER (COUNTDOWN) TIZIMI
// ==========================================
function startLiveTimer(durationMinutes) {
    clearInterval(countdownInterval);
    let time = durationMinutes * 60;
    const display = document.getElementById('live-countdown');
    const statusText = document.getElementById('timer-status-text');

    countdownInterval = setInterval(() => {
        let minutes = Math.floor(time / 60);
        let seconds = time % 60;

        minutes = minutes < 10 ? '0' + minutes : minutes;
        seconds = seconds < 10 ? '0' + seconds : seconds;

        display.innerText = `${minutes}:${seconds}`;

        if (time === 1200) statusText.innerText = "Taom olov ustida shirin pishmoqda! 🔥";
        if (time === 600) statusText.innerText = "Buyurtma bezatish stoliga o'tkazildi! 🍽️";
        if (time === 180) statusText.innerText = "Kuryer yoki ofitsiantga topshirilmoqda! 🚀";

        if (--time < 0) {
            clearInterval(countdownInterval);
            display.innerText = "00:00";
            statusText.innerText = "Yoqimli ishtaha! Buyurtmangiz tayyor! 🎉";
        }
    }, 1000);
}

function stopTimerAndGoHome() {
    clearInterval(countdownInterval);
    switchScreen('main-menu-screen');
}

// ==========================================
// 8. TO'LOV VA INTEGRATSIYALASHGAN TG BOT
// ==========================================
async function executePayment() {
    if (cart.length === 0) { alert("Savatchangiz bo'sh!"); return; }
    
    // Karta tekshiruvi
    const cardNum = document.getElementById('card-num').value;
    const cardDate = document.getElementById('card-date').value;
    if (cardNum.length < 19 || cardDate.length < 5) {
        alert("⚠️ Iltimos, plastik karta ma'lumotlarini to'liq kiriting!");
        return;
    }

    // Shartli inputlar tekshiruvi
    let orderTypeDetails = "";
    if (selectedOrderType === 'delivery') {
        const addr = document.getElementById('address-input').value.trim();
        if (!addr) { alert("⚠️ Yetkazib berish manzilini kiriting!"); return; }
        orderTypeDetails = `📍 Manzil: ${addr}`;
    } else if (selectedOrderType === 'pickup') {
        orderTypeDetails = `🧺 Mijoz o'zi olib ketadi (Samovivoz)`;
    } else if (selectedOrderType === 'table') {
        const tbl = document.getElementById('table-number-input').value.trim();
        if (!tbl) { alert("⚠️ Stol raqamini kiriting!"); return; }
        orderTypeDetails = `🪑 Kafeda - Stol raqami: ${tbl}`;
    }

    // Izoh (Kommentariy) kiritilganini olish
    const comment = document.getElementById('order-comment').value.trim();
    let commentStr = comment ? `💬 Izoh: ${comment}` : `💬 Izoh: Yo'q`;

    let totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // TELEGRAM BOT MATNI
    let message = `🔔 <b>YANGI ULTIMATE BUYURTMA!</b>\n\n`;
    cart.forEach((item, index) => {
        message += `${index + 1}. <b>${item.name}</b>\n    ${item.quantity} x ${item.price.toLocaleString()} UZS\n`;
    });
    message += `\n💵 <b>Jami:</b> ${totalPrice.toLocaleString()} UZS`;
    message += `\n📦 <b>Xizmat:</b> ${selectedOrderType.toUpperCase()}\n${orderTypeDetails}`;
    message += `\n${commentStr}`;
    message += `\n💳 <b>Karta:</b> ${cardNum}`;

    if (TG_BOT_TOKEN !== "BOT_TOKENINI_SHUYERGA_YOZING" && TG_CHAT_ID !== "CHAT_ID_RAQAMINI_SHUYERGA_YOZING") {
        try {
            const url = `https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`;
            await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: TG_CHAT_ID, text: message, parse_mode: 'HTML' })
            });
        } catch (e) { console.error(e); }
    }

    // Tozalash va Taymer oynasini ochish
    const savedCart = [...cart];
    cart = [];
    savedCart.forEach(item => updateUIForProduct(item.id));
    updateBadges();
    
    document.getElementById('card-num').value = "";
    document.getElementById('card-date').value = "";
    document.getElementById('order-comment').value = "";
    document.getElementById('address-input').value = "";
    document.getElementById('table-number-input').value = "";

    // 25 daqiqalik taymerni boshlash va oynaga o'tish
    switchScreen('timer-screen');
    startLiveTimer(25);
}

// ==========================================
// STANDART NAVIGATSIYA VA SAVATCHA MATNTIQLARI
// ==========================================
function switchScreen(screenId) {
    document.querySelectorAll('.app-screen').forEach(scr => scr.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    
    document.querySelectorAll('.bottom-nav').forEach(nav => {
        nav.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    });

    if (screenId === 'main-menu-screen') document.getElementById('nav-menyu')?.classList.add('active');
    if (screenId === 'cart-screen') { renderCart(); document.getElementById('nav-cart')?.classList.add('active'); }
    if (screenId === 'checkout-screen') calculateCheckoutPrice();
    if (screenId === 'contact-screen') document.getElementById('nav-contact')?.classList.add('active');
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    updateUIForProduct(id);
    updateBadges();
    renderCart();
}

function updateBadges() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    ['cart-badge-count', 'cart-badge-count-2', 'cart-badge-count-3'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.innerText = totalItems;
    });
}

function renderCart() {
    const wrapper = document.getElementById('cart-items-wrapper');
    const totalDisplay = document.getElementById('cart-total-price');
    const payBtn = document.getElementById('pay-btn-trigger');
    const commentBox = document.getElementById('comment-section-wrapper');
    
    if (!wrapper) return;
    if (cart.length === 0) {
        wrapper.innerHTML = '<p class="empty-cart-message">Savatchangiz hozircha bo\'sh</p>';
        if (totalDisplay) totalDisplay.innerText = '0 UZS';
        if (payBtn) payBtn.style.display = 'none';
        if (commentBox) commentBox.style.display = 'none';
        return;
    }

    wrapper.innerHTML = '';
    let totalPrice = 0;
    if (payBtn) payBtn.style.display = 'block';
    if (commentBox) commentBox.style.display = 'block';

    cart.forEach(item => {
        totalPrice += (item.price * item.quantity);
        wrapper.innerHTML += `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p>${item.price.toLocaleString()} UZS x ${item.quantity}</p>
                </div>
                <div style="display:flex; align-items:center; gap:5px; margin-right:10px;">
                     <button class="qty-ctrl-btn" style="background:#e5e7eb; border-radius:5px; width:22px; height:22px;" onclick="changeQuantityFromMenu('${item.id}', -1)">-</button>
                     <button class="qty-ctrl-btn" style="background:#e5e7eb; border-radius:5px; width:22px; height:22px;" onclick="changeQuantityFromMenu('${item.id}', 1)">+</button>
                </div>
                <button class="remove-item-btn" onclick="removeFromCart('${item.id}')"><i class="fa-solid fa-trash-can"></i></button>
            </div>`;
    });
    if (totalDisplay) totalDisplay.innerText = totalPrice.toLocaleString() + ' UZS';
}

function calculateCheckoutPrice() {
    let totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const fPrice = document.getElementById('checkout-final-price');
    if (fPrice) fPrice.innerText = totalPrice.toLocaleString() + ' UZS';
}

function openContact(type) {
    if (type === 'phone') window.location.href = 'tel:+998950437771';
    else if (type === 'telegram') window.open('https://t.me/aslbek2oo', '_blank');
    else if (type === 'instagram') window.open('https://instagram.com/aslbek.2oo', '_blank');
    else if (type === 'gmail') window.location.href = 'mailto:aslbek.luxe@gmail.com';
}