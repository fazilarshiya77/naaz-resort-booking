import './style.css';

// --- LocalSession State Management (Browser-only) ---
const DB_KEYS = {
  CURRENT_USER: 'naaz_current_user'
};

function getCurrentUser() {
  return JSON.parse(localStorage.getItem(DB_KEYS.CURRENT_USER));
}

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(DB_KEYS.CURRENT_USER);
  }
  updateAuthHeader();
}

// --- Backend API Connectors ---
async function apiGetResorts() {
  try {
    const res = await fetch('/api/resorts');
    if (!res.ok) throw new Error('Failed to load resorts.');
    return await res.json();
  } catch (err) {
    console.error('API Error (apiGetResorts):', err);
    alert('Error connecting to the database server. Please ensure the backend is running.');
    return [];
  }
}

async function apiGetBookings(email) {
  try {
    const res = await fetch(`/api/bookings?email=${encodeURIComponent(email)}`);
    if (!res.ok) throw new Error('Failed to load bookings.');
    return await res.json();
  } catch (err) {
    console.error('API Error (apiGetBookings):', err);
    return [];
  }
}

async function apiCreateBooking(bookingData) {
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create booking.');
    return data;
  } catch (err) {
    alert(err.message);
    throw err;
  }
}

async function apiCancelBooking(bookingId) {
  try {
    const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to cancel booking.');
    return data;
  } catch (err) {
    alert(err.message);
    throw err;
  }
}

async function apiGetCRMStats() {
  try {
    const res = await fetch('/api/admin/crm');
    if (!res.ok) throw new Error('Failed to load CRM data.');
    return await res.json();
  } catch (err) {
    console.error('API Error (apiGetCRMStats):', err);
    throw err;
  }
}

async function apiPostReview(resortId, reviewData) {
  try {
    const res = await fetch(`/api/resorts/${resortId}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to post review.');
    return data;
  } catch (err) {
    alert(err.message);
    throw err;
  }
}

async function apiUpdateProfile(profileData) {
  try {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profileData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update profile.');
    return data;
  } catch (err) {
    alert(err.message);
    throw err;
  }
}

// --- Auth Modal & Header Controller ---
const authModal = document.getElementById('auth-modal');
const loginForm = document.getElementById('form-login');
const registerForm = document.getElementById('form-register');
const authStateLogin = document.getElementById('auth-state-login');
const authStateRegister = document.getElementById('auth-state-register');
const btnLoginTrigger = document.getElementById('btn-login-trigger');
const btnAuthClose = document.getElementById('btn-auth-close');
const btnSwitchToRegister = document.getElementById('btn-switch-to-register');
const btnSwitchToLogin = document.getElementById('btn-switch-to-login');
const authHeaderContainer = document.getElementById('auth-header-container');

let authRedirectHash = ''; // Keep track of where to redirect after login

function openAuthModal(redirectHash = '') {
  authRedirectHash = redirectHash;
  authModal.classList.add('active');
  showLoginState();
}

function closeAuthModal() {
  authModal.classList.remove('active');
  authRedirectHash = '';
}

function showLoginState() {
  authStateLogin.style.display = 'block';
  authStateRegister.style.display = 'none';
}

function showRegisterState() {
  authStateLogin.style.display = 'none';
  authStateRegister.style.display = 'block';
}

function updateAuthHeader() {
  const user = getCurrentUser();
  if (user) {
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    authHeaderContainer.innerHTML = `
      <div class="user-badge" id="btn-user-menu">
        <div class="user-avatar">${initials}</div>
        <span class="user-name">${user.name.split(' ')[0]}</span>
      </div>
    `;
    document.getElementById('btn-user-menu').addEventListener('click', () => {
      window.location.hash = '#dashboard';
    });
  } else {
    authHeaderContainer.innerHTML = `
      <button id="btn-login-trigger" class="btn-primary">Sign In</button>
    `;
    document.getElementById('btn-login-trigger').addEventListener('click', () => openAuthModal());
  }
}

// Auth Event Listeners
btnLoginTrigger?.addEventListener('click', () => openAuthModal());
btnAuthClose?.addEventListener('click', closeAuthModal);
btnSwitchToRegister?.addEventListener('click', showRegisterState);
btnSwitchToLogin?.addEventListener('click', showLoginState);

authModal?.addEventListener('click', (e) => {
  if (e.target === authModal) closeAuthModal();
});

// Login Form Submit
loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    
    if (!res.ok) {
      alert(data.error || 'Login failed.');
      return;
    }
    
    setCurrentUser(data);
    closeAuthModal();
    if (authRedirectHash) {
      window.location.hash = authRedirectHash;
    } else {
      router();
    }
  } catch (err) {
    alert('Unable to login. Backend server may be offline.');
  }
});

// Register Form Submit
registerForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('register-name').value;
  const email = document.getElementById('register-email').value;
  const phone = document.getElementById('register-phone').value;
  const password = document.getElementById('register-password').value;
  
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    const data = await res.json();
    
    if (!res.ok) {
      alert(data.error || 'Registration failed.');
      return;
    }
    
    setCurrentUser(data);
    closeAuthModal();
    if (authRedirectHash) {
      window.location.hash = authRedirectHash;
    } else {
      router();
    }
  } catch (err) {
    alert('Unable to register. Backend server may be offline.');
  }
});

// Theme Toggle System
const themeToggle = document.getElementById('theme-toggle');
function initTheme() {
  const savedTheme = localStorage.getItem('naaz_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
}

function updateThemeIcon(theme) {
  if (theme === 'dark') {
    themeToggle.innerHTML = `
      <svg class="moon-icon" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
    `;
  } else {
    themeToggle.innerHTML = `
      <svg class="sun-icon" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
    `;
  }
}

themeToggle?.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('naaz_theme', newTheme);
  updateThemeIcon(newTheme);
});

initTheme();
updateAuthHeader();

// --- Routing System ---
const app = document.getElementById('app');

function router() {
  const hash = window.location.hash || '#home';
  
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });
  
  if (hash === '#home' || hash === '') {
    document.getElementById('link-home')?.classList.add('active');
    renderHome();
  } else if (hash === '#resorts') {
    document.getElementById('link-resorts')?.classList.add('active');
    renderResortsList();
  } else if (hash.startsWith('#resorts/')) {
    const resortId = hash.split('/')[1];
    renderResortDetails(resortId);
  } else if (hash.startsWith('#booking')) {
    renderBookingPage(hash);
  } else if (hash === '#dashboard') {
    document.getElementById('link-dashboard')?.classList.add('active');
    renderDashboard();
  } else if (hash === '#admin') {
    document.getElementById('link-admin')?.classList.add('active');
    renderAdminCRM();
  } else {
    app.innerHTML = `<div class="container section"><h2>404 - View Not Found</h2><p>The sanctuary you are seeking does not exist.</p><a href="#home" class="btn-primary" style="margin-top:20px;">Return Home</a></div>`;
  }
  
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', router);
window.addEventListener('load', router);

// --- Card Render Helpers ---
function getResortCardHTML(resort) {
  const detailImage = resort.image.replace('.png', '_detail.png');
  return `
    <div class="resort-card">
      <div class="resort-img-wrapper" data-resort-id="${resort.id}">
        <div class="resort-slider-track">
          <img src="${resort.image}" alt="${resort.name} - Exterior View" class="resort-card-img" />
          <img src="${resort.roomImage}" alt="${resort.name} - Suite View" class="resort-card-img" />
          <img src="${detailImage}" alt="${resort.name} - Amenity View" class="resort-card-img" />
        </div>
        <button class="slider-btn prev-btn" aria-label="Previous image">
          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <button class="slider-btn next-btn" aria-label="Next image">
          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
        <div class="slider-dots">
          <span class="slider-dot active" data-index="0"></span>
          <span class="slider-dot" data-index="1"></span>
          <span class="slider-dot" data-index="2"></span>
        </div>
        <div class="resort-rating-badge">
          <span>★</span> ${resort.rating.toFixed(1)}
        </div>
      </div>
      <div class="resort-info">
        <span class="resort-loc">${resort.location}</span>
        <h3 class="resort-name">${resort.name}</h3>
        <p class="resort-desc">${resort.description}</p>
        <div class="resort-footer">
          <div class="resort-price">
            From <span class="resort-price-amount">₹${resort.pricePerNight.toLocaleString('en-IN')} <span style="font-size:12px; font-weight:normal; color:var(--text-muted);">/ night</span></span>
          </div>
          <a href="#resorts/${resort.id}" class="btn-secondary">View Details</a>
        </div>
      </div>
    </div>
  `;
}

function initResortSliders() {
  document.querySelectorAll('.resort-img-wrapper').forEach(wrapper => {
    if (wrapper.dataset.sliderInitialized) return;
    wrapper.dataset.sliderInitialized = 'true';

    const track = wrapper.querySelector('.resort-slider-track');
    const dots = wrapper.querySelectorAll('.slider-dot');
    const prevBtn = wrapper.querySelector('.prev-btn');
    const nextBtn = wrapper.querySelector('.next-btn');
    let currentIndex = 0;
    const totalSlides = 3;

    function updateSlider() {
      track.style.transform = `translateX(-${(currentIndex * 100) / totalSlides}%)`;
      dots.forEach((dot, idx) => {
        if (idx === currentIndex) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });
    }

    prevBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      currentIndex = (currentIndex - 1 + totalSlides) % totalSlides;
      updateSlider();
    });

    nextBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      currentIndex = (currentIndex + 1) % totalSlides;
      updateSlider();
    });

    dots.forEach((dot, idx) => {
      dot.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        currentIndex = idx;
        updateSlider();
      });
    });
  });
}

// --- VIEW RENDERING FUNCTIONS ---

// 1. Render Home Landing Page
async function renderHome() {
  app.innerHTML = `<div class="container section" style="text-align:center;"><h3>Loading Sanctuaries...</h3></div>`;
  
  const resorts = await apiGetResorts();
  if (resorts.length === 0) return;

  app.innerHTML = `
    <!-- Immersive Hero -->
    <section class="hero">
      <div class="hero-bg"></div>
      <div class="hero-content">
        <h1 class="hero-title">Your Sanctuary Awaits</h1>
        <p class="hero-subtitle">Immersive luxury eco-resorts tailored for absolute rejuvenation.</p>
        <a href="#resorts" class="btn-accent">Explore Sanctuaries</a>
      </div>
    </section>

    <!-- Quick Checker Search Container -->
    <div class="container search-container">
      <form class="search-card" id="home-search-form">
        <div class="search-field">
          <label for="search-resort">Destination</label>
          <select id="search-resort" required>
            <option value="" disabled selected>Select Resort...</option>
            ${resorts.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
          </select>
        </div>
        <div class="search-field">
          <label for="search-checkin">Check-in</label>
          <input type="date" id="search-checkin" required min="${new Date().toISOString().split('T')[0]}" />
        </div>
        <div class="search-field">
          <label for="search-checkout">Check-out</label>
          <input type="date" id="search-checkout" required />
        </div>
        <div class="search-field">
          <label for="search-guests">Guests</label>
          <select id="search-guests">
            <option value="1">1 Guest</option>
            <option value="2" selected>2 Guests</option>
            <option value="3">3 Guests</option>
            <option value="4">4 Guests</option>
            <option value="5">5+ Guests</option>
          </select>
        </div>
        <div class="search-btn">
          <button type="submit" class="btn-primary" style="width:100%;">Check Availability</button>
        </div>
      </form>
    </div>

    <!-- Featured Resorts Grid -->
    <section class="container section">
      <div class="section-header">
        <h2 class="section-title">Our Featured Sanctuaries</h2>
        <p class="section-subtitle">Exquisite locations engineered to blend pristine nature with unparalleled modern luxuries.</p>
      </div>
      <div class="resorts-grid">
        ${resorts.map(resort => getResortCardHTML(resort)).join('')}
      </div>
    </section>

    <!-- Amenities Highlight -->
    <section style="background-color: var(--bg-secondary); padding: 80px 0; transition: background-color var(--transition-normal);">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">The Naaz Guest Privilege</h2>
          <p class="section-subtitle">We craft experiences that go far beyond standard resort services.</p>
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px;" class="dashboard-stats">
          <div class="stat-card" style="flex-direction: column; text-align: center; padding: 40px; align-items: center;">
            <div class="stat-icon" style="width: 64px; height: 64px; border-radius: var(--radius-full); font-size: 24px; margin-bottom: 16px;">🛎️</div>
            <h3 style="margin-bottom: 12px;">Butler & Concierge</h3>
            <p style="font-size: 14px;">Dedicated 24/7 personalized butler service catering to your absolute convenience and custom requests.</p>
          </div>
          <div class="stat-card" style="flex-direction: column; text-align: center; padding: 40px; align-items: center;">
            <div class="stat-icon" style="width: 64px; height: 64px; border-radius: var(--radius-full); font-size: 24px; margin-bottom: 16px;">🌊</div>
            <h3 style="margin-bottom: 12px;">Pristine Waterfronts</h3>
            <p style="font-size: 14px;">Direct private beach access, custom-heated infinity thermal pools, and custom aquatic sport guides.</p>
          </div>
          <div class="stat-card" style="flex-direction: column; text-align: center; padding: 40px; align-items: center;">
            <div class="stat-icon" style="width: 64px; height: 64px; border-radius: var(--radius-full); font-size: 24px; margin-bottom: 16px;">🧘</div>
            <h3 style="margin-bottom: 12px;">Wellness & Spa</h3>
            <p style="font-size: 14px;">World-renowned therapists offering cultural treatments, sound baths, yoga, and organic diet options.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Testimonials Slider / Reviews Section -->
    <section class="container section">
      <div class="section-header">
        <h2 class="section-title">What Our Guests Say</h2>
        <p class="section-subtitle">Verified feedback from visitors who experienced our luxury sanctuaries.</p>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px;" class="overview-grid">
        <div class="review-item-card">
          <div class="review-item-header">
            <div class="rev-author-meta">
              <h4>Sophia Chen</h4>
              <span class="rev-date">Verified Naaz Club Member</span>
            </div>
            <div style="color: var(--accent-secondary); font-size: 16px;">★★★★★</div>
          </div>
          <p class="rev-title">"Heaven on Earth!"</p>
          <p>"The floating breakfast and the spa treatment in Bali were otherworldly. The staff knew my name from day one. Truly an incredible luxury experience!"</p>
        </div>
        <div class="review-item-card">
          <div class="review-item-header">
            <div class="rev-author-meta">
              <h4>Liam Henderson</h4>
              <span class="rev-date">Verified Naaz Club Member</span>
            </div>
            <div style="color: var(--accent-secondary); font-size: 16px;">★★★★★</div>
          </div>
          <p class="rev-title">"Unmatched Luxury in the Snow"</p>
          <p>"Soaking in the steaming outdoor thermal pool in Zermatt while snow fell around us was magical. The Matterhorn views from the bedroom are etched in my mind forever."</p>
        </div>
      </div>
    </section>
  `;

  const checkinInput = document.getElementById('search-checkin');
  const checkoutInput = document.getElementById('search-checkout');
  
  checkinInput.addEventListener('change', () => {
    checkoutInput.min = checkinInput.value;
  });

  document.getElementById('home-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const resortId = document.getElementById('search-resort').value;
    const checkin = checkinInput.value;
    const checkout = checkoutInput.value;
    const guests = document.getElementById('search-guests').value;
    
    window.location.hash = `#booking?resort=${resortId}&in=${checkin}&out=${checkout}&guests=${guests}`;
  });

  initResortSliders();
}

// 2. Render Resorts Listing Page with Filters
async function renderResortsList() {
  app.innerHTML = `<div class="container section" style="text-align:center;"><h3>Loading Sanctuaries...</h3></div>`;
  
  const resorts = await apiGetResorts();
  if (resorts.length === 0) return;

  app.innerHTML = `
    <section class="container section" style="padding-top: 40px;">
      <div class="section-header" style="margin-bottom: 40px;">
        <h2 class="section-title">Our Sanctuaries</h2>
        <p class="section-subtitle">Filter and discover the perfect retreat for your next adventure.</p>
      </div>

      <!-- Filters Panel -->
      <div class="search-card" style="grid-template-columns: repeat(3, 1fr) auto; margin-bottom: 48px; border-radius: var(--radius-md);">
        <div class="search-field">
          <label for="filter-location">Location Region</label>
          <select id="filter-location">
            <option value="all">All Regions</option>
            <option value="bali">Bali, Indonesia</option>
            <option value="switzerland">Zermatt, Switzerland</option>
            <option value="santorini">Santorini, Greece</option>
            <option value="costa-rica">Costa Rica</option>
            <option value="maldives">Maldives</option>
            <option value="japan">Japan</option>
          </select>
        </div>
        <div class="search-field">
          <label for="filter-rating">Minimum Rating</label>
          <select id="filter-rating">
            <option value="0">All Ratings</option>
            <option value="4.8">4.8+ Stars</option>
            <option value="4.9">4.9+ Stars</option>
          </select>
        </div>
        <div class="search-field">
          <label for="filter-price">Max Price (₹ / night)</label>
          <input type="range" id="filter-price" min="20000" max="150000" step="5000" value="150000" />
          <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: var(--text-secondary); margin-top: 2px;">
            <span>₹20,000</span>
            <span id="price-slider-val">₹1,50,000 Max</span>
            <span>₹1,50,000</span>
          </div>
        </div>
        <div class="search-btn">
          <button id="btn-apply-filters" class="btn-primary" style="width: 100%;">Apply Filters</button>
        </div>
      </div>

      <div class="resorts-grid" id="resorts-list-container">
        <!-- Rendered Resort Cards will populate here -->
      </div>
    </section>
  `;

  const priceSlider = document.getElementById('filter-price');
  const priceSliderVal = document.getElementById('price-slider-val');
  priceSlider.addEventListener('input', () => {
    priceSliderVal.textContent = `₹${parseInt(priceSlider.value).toLocaleString('en-IN')} Max`;
  });

  const applyFilters = () => {
    const loc = document.getElementById('filter-location').value;
    const rating = parseFloat(document.getElementById('filter-rating').value);
    const maxPrice = parseInt(priceSlider.value);
    
    const container = document.getElementById('resorts-list-container');
    
    const filtered = resorts.filter(resort => {
      if (loc !== 'all') {
        const query = loc === 'costa-rica' ? 'costa rica' : loc;
        if (!resort.location.toLowerCase().includes(query)) return false;
      }
      if (resort.rating < rating) return false;
      if (resort.pricePerNight > maxPrice) return false;
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: span 3; width:100%;">
          <div class="empty-icon">🏖️</div>
          <h4>No Sanctuaries Found</h4>
          <p>Adjust your filter criteria to discover our other resorts.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(resort => getResortCardHTML(resort)).join('');
    initResortSliders();
  };

  applyFilters();
  document.getElementById('btn-apply-filters').addEventListener('click', applyFilters);
}

// 3. Render Resort Details Page with Tabs (Overview, Rooms, Amenities, Reviews)
async function renderResortDetails(resortId) {
  app.innerHTML = `<div class="container section" style="text-align:center;"><h3>Loading Sanctuary Details...</h3></div>`;
  
  const resorts = await apiGetResorts();
  const resort = resorts.find(r => r.id === resortId);
  
  if (!resort) {
    app.innerHTML = `<div class="container section"><h2>Sanctuary Not Found</h2><p>The resort details could not be loaded.</p><a href="#resorts" class="btn-primary" style="margin-top:20px;">Back to Resorts</a></div>`;
    return;
  }

  app.innerHTML = `
    <!-- Detail Hero Section -->
    <section class="detail-hero">
      <div class="detail-hero-bg" style="background-image: url('${resort.image}');"></div>
      <div class="container detail-hero-content">
        <div class="detail-header-flex">
          <div>
            <h1 class="detail-title">${resort.name}</h1>
            <div class="detail-meta">
              <div class="detail-meta-item">📍 ${resort.location}</div>
              <div class="detail-meta-item"><span>★</span> ${resort.rating.toFixed(1)} (${resort.reviews.length} Reviews)</div>
            </div>
          </div>
          <div class="detail-price-box">
            <span class="detail-price-label">Room rates starting from</span>
            <div class="detail-price-val">₹${resort.pricePerNight.toLocaleString('en-IN')} <span style="font-size:14px; font-weight:normal; color:#e0e0e0;">/ night</span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Page Content & Tabs System -->
    <div class="container section" style="padding-top: 40px;">
      <div class="tabs-nav">
        <button class="tab-btn active" data-tab="tab-overview">Overview</button>
        <button class="tab-btn" data-tab="tab-rooms">Accommodations</button>
        <button class="tab-btn" data-tab="tab-amenities">Amenities Provided</button>
        <button class="tab-btn" data-tab="tab-reviews">Customer Reviews (${resort.reviews.length})</button>
      </div>

      <!-- Tab Overview -->
      <div id="tab-overview" class="tab-pane active">
        <div class="overview-grid">
          <div class="overview-text">
            <h3>About the Sanctuary</h3>
            <p>${resort.description}</p>
            
            <h3 style="margin-top: 32px;">Featured Amenities</h3>
            <div class="amenities-list">
              ${resort.amenities.slice(0, 4).map(amenity => `
                <div class="amenity-item">
                  <span class="amenity-bullet">✦</span>
                  <span>${amenity}</span>
                </div>
              `).join('')}
            </div>
          </div>
          
          <!-- Local Availability Checker Card -->
          <div class="checker-card">
            <h3>Check Availability</h3>
            <form class="checker-form" id="resort-detail-checker">
              <div class="form-field">
                <label for="check-in-date">Check-in Date</label>
                <input type="date" id="check-in-date" required min="${new Date().toISOString().split('T')[0]}" />
              </div>
              <div class="form-field">
                <label for="check-out-date">Check-out Date</label>
                <input type="date" id="check-out-date" required />
              </div>
              <div class="form-field">
                <label for="room-selection">Room Tier</label>
                <select id="room-selection" required>
                  ${resort.rooms.map(room => `<option value="${room.id}">${room.name} (₹${room.price.toLocaleString('en-IN')}/nt)</option>`).join('')}
                </select>
              </div>
              <button type="submit" class="btn-primary" style="justify-content: center;">Check Availability</button>
              <div id="check-status-message" style="margin-top: 10px; font-size:14px; font-weight:600; text-align:center;"></div>
            </form>
          </div>
        </div>
      </div>

      <!-- Tab Rooms -->
      <div id="tab-rooms" class="tab-pane">
        <div class="rooms-grid">
          ${resort.rooms.map(room => {
            const lowAvail = room.available <= 3;
            const badgeClass = lowAvail ? 'low' : 'high';
            const badgeText = lowAvail ? `Only ${room.available} suites left!` : `${room.available} suites available`;
            
            return `
              <div class="room-card-horizontal">
                <div class="room-card-img-wrap">
                  <img src="${resort.roomImage}" alt="${room.name}" class="room-card-img" />
                </div>
                <div class="room-card-content">
                  <div>
                    <div class="room-card-header">
                      <h3 class="room-title">${room.name}</h3>
                      <div class="room-guest-capacity">👥 Max Guests: ${room.maxGuests}</div>
                    </div>
                    <p class="room-desc">${room.description}</p>
                  </div>
                  <div class="room-card-footer">
                    <div>
                      <span class="room-avail-badge ${badgeClass}">${badgeText}</span>
                      <div style="font-size:24px; font-weight:700; color:var(--text-primary); margin-top:8px;">₹${room.price.toLocaleString('en-IN')} <span style="font-weight:normal; font-size:12px; color:var(--text-muted);">/ night</span></div>
                    </div>
                    <button class="btn-primary btn-book-room" data-room-id="${room.id}">Book Suite</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Tab Amenities -->
      <div id="tab-amenities" class="tab-pane">
        <div class="section-header" style="margin-bottom: 40px; text-align:left; max-width:100%;">
          <h3>Exclusive Signature Amenities</h3>
          <p>We supply a rich suite of customizable activities and premium services in addition to standard room requirements.</p>
        </div>
        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 24px;" class="dashboard-stats">
          ${resort.amenities.map(amenity => `
            <div class="stat-card" style="padding: 24px; align-items: center; gap: 16px;">
              <div class="stat-icon" style="flex-shrink:0;">✨</div>
              <div>
                <h4 style="font-size: 15px; color: var(--text-primary); margin:0;">${amenity}</h4>
                <p style="font-size: 12px; margin-top: 4px;">Fully inclusive in luxury reservation</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Tab Reviews -->
      <div id="tab-reviews" class="tab-pane">
        <!-- Reviews Summary Row -->
        <div class="reviews-summary">
          <div class="rev-score-box">
            <div class="rev-average">${resort.rating.toFixed(1)}</div>
            <div class="rev-star-row">
              ${Array.from({length: 5}, (_, i) => {
                const filled = i < Math.floor(resort.rating);
                return filled ? '★' : '☆';
              }).join('')}
            </div>
            <span class="rev-count">Based on ${resort.reviews.length} experiences</span>
          </div>
          
          <div class="rev-bars">
            ${[5, 4, 3, 2, 1].map(stars => {
              const matches = resort.reviews.filter(r => Math.round(r.rating) === stars).length;
              const pct = resort.reviews.length > 0 ? (matches / resort.reviews.length) * 100 : 0;
              return `
                <div class="rev-bar-row">
                  <span class="rev-bar-label">${stars} Star</span>
                  <div class="rev-bar-track">
                    <div class="rev-bar-fill" style="width: ${pct}%"></div>
                  </div>
                  <span style="width: 25px; text-align: right;">${matches}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Reviews List -->
        <div class="reviews-grid">
          ${resort.reviews.map(review => `
            <div class="review-item-card">
              <div class="review-item-header">
                <div class="rev-author-meta">
                  <h4>${review.author}</h4>
                  <span class="rev-date">Posted on ${review.date}</span>
                </div>
                <div style="color: var(--accent-secondary); font-size: 14px;">
                  ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                </div>
              </div>
              <p class="rev-title">${review.title}</p>
              <p>${review.text}</p>
            </div>
          `).join('')}
        </div>

        <!-- Add Review Form -->
        <div class="review-add-form-wrap">
          <h3>Write a Guest Review</h3>
          <form class="review-add-form" id="form-add-review">
            <div class="form-field">
              <label>Rating</label>
              <div class="star-rating-select" id="star-rating-selector">
                <span data-star="1">★</span>
                <span data-star="2">★</span>
                <span data-star="3">★</span>
                <span data-star="4">★</span>
                <span data-star="5">★</span>
              </div>
              <input type="hidden" id="review-rating-val" required value="" />
            </div>
            <div class="form-field">
              <label for="review-author">Your Name</label>
              <input type="text" id="review-author" required placeholder="Alexander Mercer" />
            </div>
            <div class="form-field field-full">
              <label for="review-title">Review Title</label>
              <input type="text" id="review-title" required placeholder="Exceptional retreat..." />
            </div>
            <div class="form-field field-full">
              <label for="review-text">Detailed Experience</label>
              <textarea id="review-text" rows="5" required placeholder="Describe your stay, the food, services, and rooms..."></textarea>
            </div>
            <button type="submit" class="btn-primary" style="align-self: start; justify-content: center;">Submit Review</button>
          </form>
        </div>
      </div>
    </div>
  `;

  // Attach tabs controller
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
    });
  });

  // Handle local Availability Checker inside Overview Tab
  const detailCheckin = document.getElementById('check-in-date');
  const detailCheckout = document.getElementById('check-out-date');
  
  detailCheckin.addEventListener('change', () => {
    detailCheckout.min = detailCheckin.value;
  });

  document.getElementById('resort-detail-checker').addEventListener('submit', (e) => {
    e.preventDefault();
    const checkin = detailCheckin.value;
    const checkout = detailCheckout.value;
    const roomId = document.getElementById('room-selection').value;
    
    const room = resort.rooms.find(r => r.id === roomId);
    const msgBox = document.getElementById('check-status-message');
    
    if (room && room.available > 0) {
      msgBox.style.color = 'var(--success-color)';
      msgBox.innerHTML = `✓ ${room.name} is available! <a href="#booking?resort=${resort.id}&room=${roomId}&in=${checkin}&out=${checkout}" style="color:var(--accent-primary); font-weight:700; margin-left:10px;">Book Now</a>`;
    } else {
      msgBox.style.color = 'var(--danger-color)';
      msgBox.innerHTML = `✗ Apologies, that room tier is fully booked for the chosen configuration.`;
    }
  });

  // Handle Book room buttons inside Accommodations Tab
  document.querySelectorAll('.btn-book-room').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const roomId = e.target.dataset.roomId;
      window.location.hash = `#booking?resort=${resort.id}&room=${roomId}`;
    });
  });

  // Pre-fill reviewer name if logged in
  const currentUser = getCurrentUser();
  const authorInput = document.getElementById('review-author');
  if (currentUser && authorInput) {
    authorInput.value = currentUser.name;
    authorInput.readOnly = true;
  }

  // Review Star Selector logic
  const starSpans = document.querySelectorAll('#star-rating-selector span');
  const ratingInput = document.getElementById('review-rating-val');
  
  starSpans.forEach(star => {
    star.addEventListener('click', (e) => {
      const selectedVal = parseInt(e.target.dataset.star);
      ratingInput.value = selectedVal;
      
      starSpans.forEach(s => {
        const val = parseInt(s.dataset.star);
        if (val <= selectedVal) {
          s.classList.add('selected');
        } else {
          s.classList.remove('selected');
        }
      });
    });
  });

  // Submit Review Form logic
  document.getElementById('form-add-review').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rating = parseInt(ratingInput.value);
    const author = authorInput.value;
    const title = document.getElementById('review-title').value;
    const text = document.getElementById('review-text').value;
    
    if (!rating) {
      alert('Please select a star rating.');
      return;
    }

    const reviewData = { author, rating, title, text };
    const successData = await apiPostReview(resort.id, reviewData);
    
    if (successData.success) {
      alert('Thank you for sharing your experience! Your review has been published.');
      renderResortDetails(resortId);
      setTimeout(() => {
        const reviewTabBtn = document.querySelector('.tab-btn[data-tab="tab-reviews"]');
        if (reviewTabBtn) reviewTabBtn.click();
      }, 100);
    }
  });
}

// 4. Render Booking Checkout Page
async function renderBookingPage(hash) {
  const user = getCurrentUser();
  if (!user) {
    alert('Please sign in or create an account to process room reservations.');
    openAuthModal(hash);
    window.location.hash = '#home';
    return;
  }

  app.innerHTML = `<div class="container section" style="text-align:center;"><h3>Preparing Secure Checkout...</h3></div>`;

  const params = {};
  const queryPart = hash.includes('?') ? hash.split('?')[1] : '';
  if (queryPart) {
    queryPart.split('&').forEach(param => {
      const [key, val] = param.split('=');
      params[key] = decodeURIComponent(val);
    });
  }

  const resorts = await apiGetResorts();
  if (resorts.length === 0) return;
  
  let selectedResortId = params.resort || resorts[0].id;
  let selectedResort = resorts.find(r => r.id === selectedResortId) || resorts[0];
  let selectedRoomId = params.room || selectedResort.rooms[0].id;
  let selectedRoom = selectedResort.rooms.find(r => r.id === selectedRoomId) || selectedResort.rooms[0];
  let checkin = params.in || new Date().toISOString().split('T')[0];
  
  let defaultCheckoutDate = new Date();
  defaultCheckoutDate.setDate(defaultCheckoutDate.getDate() + 1);
  let checkout = params.out || defaultCheckoutDate.toISOString().split('T')[0];
  
  let guests = parseInt(params.guests) || 2;

  app.innerHTML = `
    <section class="container section" style="padding-top: 40px;">
      <div id="booking-checkout-container" class="booking-page-grid">
        <!-- Booking details form -->
        <div class="booking-form-card">
          <h2>Secure Reservation</h2>
          <p>Please review details and complete guest registration below.</p>
          
          <form class="modal-form" id="checkout-form">
            <div class="form-grid-2">
              <div class="form-field">
                <label for="b-name">Primary Guest Name</label>
                <input type="text" id="b-name" value="${user.name}" required />
              </div>
              <div class="form-field">
                <label for="b-email">Email Address</label>
                <input type="email" id="b-email" value="${user.email}" required />
              </div>
            </div>
            
            <div class="form-grid-2">
              <div class="form-field">
                <label for="b-phone">Phone Number</label>
                <input type="tel" id="b-phone" value="${user.phone}" required />
              </div>
              <div class="form-field">
                <label for="b-guests">Number of Guests</label>
                <select id="b-guests" required></select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label for="b-resort">Resort Choice</label>
                <select id="b-resort" required>
                  ${resorts.map(r => `<option value="${r.id}" ${r.id === selectedResortId ? 'selected' : ''}>${r.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label for="b-room">Room Suite Tier</label>
                <select id="b-room" required></select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label for="b-checkin">Check-in Date</label>
                <input type="date" id="b-checkin" value="${checkin}" min="${new Date().toISOString().split('T')[0]}" required />
              </div>
              <div class="form-field">
                <label for="b-checkout">Check-out Date</label>
                <input type="date" id="b-checkout" value="${checkout}" min="${checkin}" required />
              </div>
            </div>

            <div class="form-field">
              <label for="b-requests">Special Concierge Requests (Optional)</label>
              <textarea id="b-requests" rows="3" placeholder="e.g. Airport pickup, floating breakfast, extra pillows, vegan diet..."></textarea>
            </div>

            <button type="submit" class="btn-accent" style="margin-top: 10px; justify-content: center; width: 100%;">Confirm & Book Reservation</button>
          </form>
        </div>

        <!-- Booking Summary Card -->
        <div class="booking-summary-card" id="checkout-summary-container">
          <!-- Summary Details gets injected here dynamically -->
        </div>
      </div>
    </section>
  `;

  const inputResort = document.getElementById('b-resort');
  const inputRoom = document.getElementById('b-room');
  const inputGuests = document.getElementById('b-guests');
  const inputCheckin = document.getElementById('b-checkin');
  const inputCheckout = document.getElementById('b-checkout');
  const summaryContainer = document.getElementById('checkout-summary-container');

  const handleResortChange = () => {
    selectedResortId = inputResort.value;
    selectedResort = resorts.find(r => r.id === selectedResortId);
    
    inputRoom.innerHTML = selectedResort.rooms.map(room => `
      <option value="${room.id}" ${room.id === selectedRoomId ? 'selected' : ''}>${room.name} (₹${room.price.toLocaleString('en-IN')}/night)</option>
    `).join('');
    
    handleRoomChange();
  };

  const handleRoomChange = () => {
    selectedRoomId = inputRoom.value;
    selectedRoom = selectedResort.rooms.find(r => r.id === selectedRoomId) || selectedResort.rooms[0];
    
    const maxCapacity = selectedRoom.maxGuests;
    let guestOptions = '';
    for (let i = 1; i <= maxCapacity; i++) {
      guestOptions += `<option value="${i}" ${i === guests ? 'selected' : ''}>${i} Guest${i > 1 ? 's' : ''}</option>`;
    }
    inputGuests.innerHTML = guestOptions;
    
    calculatePricing();
  };

  const calculatePricing = () => {
    const d1 = new Date(inputCheckin.value);
    const d2 = new Date(inputCheckout.value);
    
    let nights = Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
    if (nights <= 0 || isNaN(nights)) nights = 1;
    
    const baseRate = selectedRoom.price;
    const roomCost = baseRate * nights;
    const taxes = Math.round(roomCost * 0.10); // 10% VAT
    const serviceFee = Math.round(roomCost * 0.15); // 15% Concierge Service fee
    const grandTotal = roomCost + taxes + serviceFee;

    summaryContainer.innerHTML = `
      <div class="summary-img-wrap">
        <img src="${selectedResort.image}" alt="${selectedResort.name}" class="summary-img" />
      </div>
      <div class="summary-content">
        <h3 class="summary-resort-name">${selectedResort.name}</h3>
        <span class="summary-resort-loc">📍 ${selectedResort.location}</span>
        
        <div class="summary-details">
          <div class="summary-detail-row">
            <span>Accommodation:</span>
            <span>${selectedRoom.name}</span>
          </div>
          <div class="summary-detail-row">
            <span>Nights:</span>
            <span>${nights} Night${nights > 1 ? 's' : ''}</span>
          </div>
          <div class="summary-detail-row">
            <span>Guests Registered:</span>
            <span>${inputGuests.value || guests} Guest${(inputGuests.value || guests) > 1 ? 's' : ''}</span>
          </div>
        </div>

        <div class="summary-pricing">
          <div class="summary-price-row">
            <span>₹${baseRate.toLocaleString('en-IN')} x ${nights} Nights</span>
            <span>₹${roomCost.toLocaleString('en-IN')}</span>
          </div>
          <div class="summary-price-row">
            <span>10% Luxury Occupancy Tax</span>
            <span>₹${taxes.toLocaleString('en-IN')}</span>
          </div>
          <div class="summary-price-row">
            <span>15% Signature Service Fee</span>
            <span>₹${serviceFee.toLocaleString('en-IN')}</span>
          </div>
          <div class="summary-price-row total">
            <span>Grand Total</span>
            <span>₹${grandTotal.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    `;
  };

  inputCheckin.addEventListener('change', () => {
    inputCheckout.min = inputCheckin.value;
    calculatePricing();
  });
  inputCheckout.addEventListener('change', calculatePricing);
  inputGuests.addEventListener('change', () => {
    guests = parseInt(inputGuests.value);
  });

  inputResort.addEventListener('change', handleResortChange);
  inputRoom.addEventListener('change', handleRoomChange);

  handleResortChange();

  document.getElementById('checkout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const guestName = document.getElementById('b-name').value;
    const guestEmail = document.getElementById('b-email').value;
    const guestPhone = document.getElementById('b-phone').value;
    const numGuests = parseInt(inputGuests.value);
    const dateIn = inputCheckin.value;
    const dateOut = inputCheckout.value;
    const specRequests = document.getElementById('b-requests').value;

    const d1 = new Date(dateIn);
    const d2 = new Date(dateOut);
    let nights = Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
    if (nights <= 0) nights = 1;
    
    const cost = selectedRoom.price * nights;
    const total = cost + Math.round(cost * 0.10) + Math.round(cost * 0.15);

    const bookingPayload = {
      userEmail: user.email,
      resortId: selectedResortId,
      resortName: selectedResort.name,
      roomName: selectedRoom.name,
      roomPrice: selectedRoom.price,
      checkin: dateIn,
      checkout: dateOut,
      guests: numGuests,
      pricePaid: total,
      requests: specRequests,
      guestPhone: guestPhone,
      guestEmail: guestEmail
    };

    openPaymentModal(bookingPayload, async (completedPayload) => {
      try {
        const confirmedBooking = await apiCreateBooking(completedPayload);
        renderBookingSuccess(confirmedBooking);
      } catch (err) {
        console.error(err);
        alert(err.message || 'Failed to complete booking. Please try again.');
      }
    });
  });
}

// Booking Success Page Builder
function renderBookingSuccess(booking) {
  app.innerHTML = `
    <div class="container section">
      <div class="booking-success-wrap">
        <div class="success-check-icon">✓</div>
        <h2 class="success-title">Booking Confirmed</h2>
        <p class="success-desc">Thank you for reserving your stay. A confirmation email and itinerary have been forwarded to your registered address.</p>
        
        <!-- Receipt -->
        <div class="receipt-card">
          <div class="receipt-header">
            <h3 class="receipt-brand">NAAZ LUXURY RESORTS</h3>
            <div class="receipt-num">Receipt ID: ${booking.id} | Booked: ${booking.bookingDate}</div>
          </div>
          
          <div class="receipt-grid">
            <div class="receipt-item">
              <label>Resort Destination</label>
              <span>${booking.resortName}</span>
            </div>
            <div class="receipt-item">
              <label>Suite Reserved</label>
              <span>${booking.roomName}</span>
            </div>
            <div class="receipt-item">
              <label>Check-in</label>
              <span>${booking.checkin}</span>
            </div>
            <div class="receipt-item">
              <label>Check-out</label>
              <span>${booking.checkout}</span>
            </div>
            <div class="receipt-item">
              <label>Guests Registered</label>
              <span>${booking.guests} Guest${booking.guests > 1 ? 's' : ''}</span>
            </div>
            <div class="receipt-item">
              <label>Room Rate</label>
              <span>₹${booking.roomPrice.toLocaleString('en-IN')} / night</span>
            </div>
            <div class="receipt-item">
              <label>Payment Method</label>
              <span>${booking.paymentMethod || 'Mock Payment'}</span>
            </div>
            <div class="receipt-item">
              <label>Transaction ID</label>
              <span style="font-family: monospace; font-size: 13px;">${booking.transactionId || 'N/A'}</span>
            </div>
            <div class="receipt-item">
              <label>Payment Status</label>
              <span style="color: var(--accent-primary); font-weight: 700;">${booking.paymentStatus || 'Paid'}</span>
            </div>
          </div>

          ${booking.requests ? `
            <div class="receipt-item" style="margin-bottom: 24px;">
              <label>Concierge Special Instructions</label>
              <span style="font-style: italic; font-weight: normal;">"${booking.requests}"</span>
            </div>
          ` : ''}
          
          <div class="receipt-total">
            <span>Total Paid</span>
            <span>₹${booking.pricePaid.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div class="receipt-actions">
          <button class="btn-primary" onclick="window.print()">Print Receipt</button>
          <a href="#dashboard" class="btn-secondary">Go to Dashboard</a>
        </div>
      </div>
    </div>
  `;
}

// 5. Render User Dashboard (Bookings, Profile, Stats)
async function renderDashboard() {
  const user = getCurrentUser();
  if (!user) {
    alert('Please sign in to access your Naaz Club dashboard.');
    openAuthModal('#dashboard');
    window.location.hash = '#home';
    return;
  }

  app.innerHTML = `<div class="container section" style="text-align:center;"><h3>Loading Dashboard...</h3></div>`;

  const userBookings = await apiGetBookings(user.email);
  
  const activeBookings = userBookings.filter(b => b.status === 'Confirmed').length;
  const totalSpent = userBookings
    .filter(b => b.status === 'Confirmed')
    .reduce((sum, b) => sum + b.pricePaid, 0);

  app.innerHTML = `
    <section class="container section" style="padding-top: 40px;">
      <div class="dashboard-grid">
        <!-- Sidebar Navigation -->
        <aside class="dashboard-sidebar">
          <div class="sidebar-profile">
            <div class="sidebar-avatar">
              ${user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)}
            </div>
            <h3 class="sidebar-name">${user.name}</h3>
            <span class="sidebar-email">${user.email}</span>
          </div>
          
          <div class="sidebar-menu">
            <button class="sidebar-menu-btn active" data-pane="pane-bookings">🛄 My Bookings</button>
            <button class="sidebar-menu-btn" data-pane="pane-profile">👤 Profile details</button>
            <button class="sidebar-menu-btn" id="btn-logout" style="color:var(--danger-color); margin-top:20px;">🚪 Sign Out</button>
          </div>
        </aside>

        <!-- Dynamic Dashboard Content Pane -->
        <div class="dashboard-content">
          
          <!-- PANE: BOOKINGS -->
          <div id="pane-bookings" class="dashboard-pane active">
            <!-- Stats -->
            <div class="dashboard-stats">
              <div class="stat-card">
                <div class="stat-icon">🛄</div>
                <div class="stat-info">
                  <h4>Active Stays</h4>
                  <div class="stat-val">${activeBookings}</div>
                </div>
              </div>
              <div class="stat-card">
                <div class="stat-icon">💵</div>
                <div class="stat-info">
                  <h4>Total Invested</h4>
                  <div class="stat-val">₹${totalSpent.toLocaleString('en-IN')}</div>
                </div>
              </div>
              <div class="stat-card">
                <div class="stat-icon">⭐</div>
                <div class="stat-info">
                  <h4>Club Tier</h4>
                  <div class="stat-val" style="color:var(--accent-secondary)">Gold Member</div>
                </div>
              </div>
            </div>

            <!-- Bookings List -->
            <div class="bookings-section">
              <h3>Reservation History</h3>
              <div class="bookings-list">
                ${userBookings.length === 0 ? `
                  <div class="empty-state">
                    <div class="empty-icon">🧳</div>
                    <h4>No Reservations Yet</h4>
                    <p>When you book a sanctuary, it will appear here in your dashboard details.</p>
                    <a href="#resorts" class="btn-primary" style="margin-top:20px;">Find a Resort</a>
                  </div>
                ` : userBookings.map(b => {
                  const statusClass = b.status.toLowerCase();
                  const isConfirmed = b.status === 'Confirmed';
                  
                  return `
                    <div class="booking-item-card" style="${!isConfirmed ? 'opacity: 0.75;' : ''}">
                      <img src="/images/resort_${b.resortId.split('-')[0]}.png" alt="${b.resortName}" class="booking-item-img" />
                      <div class="booking-item-info">
                        <div class="b-resort-name">${b.resortName}</div>
                        <div class="b-room-name">${b.roomName} (${b.guests} guest${b.guests > 1 ? 's' : ''})</div>
                        <div class="b-dates">📅 Check-in: <strong>${b.checkin}</strong> &nbsp;|&nbsp; Check-out: <strong>${b.checkout}</strong></div>
                        <div class="b-payment" style="font-size: 12px; margin-top: 6px; color: var(--text-muted); display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                          <span>💳 <strong>${b.paymentMethod || 'Mock Payment'}</strong></span>
                          <span>&bull;</span>
                          <span>Txn: <code style="font-family: monospace; font-size: 11px; background: var(--bg-secondary); padding: 2px 4px; border-radius: 4px;">${b.transactionId || 'N/A'}</code></span>
                          <span>&bull;</span>
                          <span style="color: ${b.paymentStatus === 'Refunded' ? 'var(--danger-color)' : 'var(--accent-primary)'}; font-weight: 600;">${b.paymentStatus || 'Paid'}</span>
                        </div>
                      </div>
                      <div class="booking-item-actions">
                        <div class="b-price">₹${b.pricePaid.toLocaleString('en-IN')}</div>
                        <span class="booking-status-badge ${statusClass}">${b.status}</span>
                        ${isConfirmed ? `<button class="btn-secondary btn-cancel-booking" data-booking-id="${b.id}" style="padding:6px 14px; font-size:12px; color:var(--danger-color); border-color:var(--danger-color); height:32px;">Cancel Stay</button>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- PANE: EDIT PROFILE -->
          <div id="pane-profile" class="dashboard-pane">
            <div class="profile-card">
              <h3>Profile Information</h3>
              <form class="modal-form" id="form-update-profile">
                <div class="form-field">
                  <label for="u-name">Full Name</label>
                  <input type="text" id="u-name" value="${user.name}" required />
                </div>
                <div class="form-field">
                  <label for="u-email">Email Address</label>
                  <input type="email" id="u-email" value="${user.email}" required readonly style="background-color: var(--border-subtle); color: var(--text-muted); cursor: not-allowed;" />
                </div>
                <div class="form-field">
                  <label for="u-phone">Phone Number</label>
                  <input type="tel" id="u-phone" value="${user.phone}" required />
                </div>
                <div class="form-field">
                  <label for="u-pass">Update Password (Optional)</label>
                  <input type="password" id="u-pass" placeholder="Leave blank to retain current password" />
                </div>
                <button type="submit" class="btn-primary" style="justify-content: center; align-self: start;">Save Profile Changes</button>
              </form>
            </div>
          </div>

        </div>
      </div>
    </section>
  `;

  const menuButtons = document.querySelectorAll('.sidebar-menu-btn');
  menuButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.id === 'btn-logout') return;
      menuButtons.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.dashboard-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.pane).classList.add('active');
    });
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    if (confirm('Are you sure you want to sign out from Naaz Club?')) {
      setCurrentUser(null);
      window.location.hash = '#home';
    }
  });

  document.querySelectorAll('.btn-cancel-booking').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const bId = e.target.dataset.bookingId;
      if (confirm(`Are you sure you want to cancel booking ${bId}? This action will issue a full refund.`)) {
        try {
          await apiCancelBooking(bId);
          alert(`Booking ${bId} successfully cancelled.`);
          renderDashboard();
        } catch (err) {
          console.error(err);
        }
      }
    });
  });

  document.getElementById('form-update-profile').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updatedName = document.getElementById('u-name').value;
    const updatedPhone = document.getElementById('u-phone').value;
    const updatedPass = document.getElementById('u-pass').value;

    const payload = {
      email: user.email,
      name: updatedName,
      phone: updatedPhone,
      password: updatedPass || undefined
    };

    try {
      const updatedUser = await apiUpdateProfile(payload);
      setCurrentUser(updatedUser);
      alert('Naaz Club profile details successfully updated.');
      renderDashboard();
    } catch (err) {
      console.error(err);
    }
  });
}

// 5.1 Render Integrated CRM Admin Dashboard
async function renderAdminCRM() {
  const user = getCurrentUser();
  if (!user) {
    alert('Please sign in to access the Admin CRM Desk.');
    openAuthModal('#admin');
    window.location.hash = '#home';
    return;
  }

  app.innerHTML = `<div class="container section" style="text-align:center;"><h3>Loading CRM Admin Portal...</h3></div>`;

  try {
    const data = await apiGetCRMStats();
    const { totalUsers, activeBookings, totalRevenue, totalBookings, resortStats, bookings, users } = data;

    // Generate recent guest activity rows (top 5)
    const recentBookings = bookings.slice(0, 5);
    const recentBookingRows = recentBookings.map(b => {
      const statusClass = b.status.toLowerCase();
      return `
        <tr style="border-bottom: 1px solid var(--border-subtle);">
          <td style="padding: 12px 16px;"><strong>${b.id}</strong></td>
          <td style="padding: 12px 16px;"><span style="font-size: 13px;">${b.userEmail}</span></td>
          <td style="padding: 12px 16px;">
            <div style="font-weight: 600; color: var(--accent-primary);">${b.resortName}</div>
            <div style="font-size: 12px; color: var(--text-muted);">${b.roomName}</div>
          </td>
          <td style="padding: 12px 16px; font-size: 13px;">${b.checkin} to ${b.checkout}</td>
          <td style="padding: 12px 16px;"><strong>₹${b.pricePaid.toLocaleString('en-IN')}</strong></td>
          <td style="padding: 12px 16px;"><span class="booking-status-badge ${statusClass}">${b.status}</span></td>
        </tr>
      `;
    }).join('');

    // Generate all bookings rows
    const allBookingRows = bookings.map(b => {
      const statusClass = b.status.toLowerCase();
      const isConfirmed = b.status === 'Confirmed';
      return `
        <tr style="border-bottom: 1px solid var(--border-subtle);">
          <td style="padding: 12px 16px;"><strong>${b.id}</strong></td>
          <td style="padding: 12px 16px;"><span style="font-size: 13px;">${b.userEmail}</span></td>
          <td style="padding: 12px 16px;">
            <div style="font-weight: 600; color: var(--accent-primary);">${b.resortName}</div>
            <div style="font-size: 12px; color: var(--text-muted);">${b.roomName}</div>
          </td>
          <td style="padding: 12px 16px; font-size: 13px;">${b.checkin} to ${b.checkout}</td>
          <td style="padding: 12px 16px;"><strong>₹${b.pricePaid.toLocaleString('en-IN')}</strong></td>
          <td style="padding: 12px 16px;"><span class="pay-method">${b.paymentMethod || 'Mock Payment'}</span></td>
          <td style="padding: 12px 16px;"><code style="font-family: monospace; font-size: 11px;">${b.transactionId || 'N/A'}</code></td>
          <td style="padding: 12px 16px;"><span class="booking-status-badge ${statusClass}">${b.status}</span></td>
          <td style="padding: 12px 16px;">
            ${isConfirmed ? `<button class="btn-secondary btn-cancel-booking" data-booking-id="${b.id}" style="padding:4px 8px; font-size:11px; color:var(--danger-color); border-color:var(--danger-color); height:26px; line-height: 1;">Cancel</button>` : ''}
          </td>
        </tr>
      `;
    }).join('');

    // Generate guest directory rows
    const userRows = users.map(u => {
      return `
        <tr style="border-bottom: 1px solid var(--border-subtle);">
          <td style="padding: 12px 16px;"><strong>${u.name}</strong></td>
          <td style="padding: 12px 16px;"><span style="font-size: 13px;">${u.email}</span></td>
          <td style="padding: 12px 16px;"><span style="font-size: 13px;">${u.phone}</span></td>
        </tr>
      `;
    }).join('');

    // Generate resort rows with progress charts
    const resortRows = resortStats.map(r => {
      const revenuePercentage = totalRevenue > 0 ? Math.round((r.revenue / totalRevenue) * 100) : 0;
      return `
        <tr style="border-bottom: 1px solid var(--border-subtle);">
          <td style="padding: 12px 16px;"><strong>${r.name}</strong></td>
          <td style="padding: 12px 16px;">${r.location}</td>
          <td style="padding: 12px 16px;"><span class="occupancy-pill" style="background: rgba(45, 90, 68, 0.1); color: var(--accent-primary); padding: 4px 10px; border-radius: 30px; font-size: 12px; font-weight: 700;">${r.count} Bookings</span></td>
          <td style="padding: 12px 16px;">
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <strong>₹${r.revenue.toLocaleString('en-IN')}</strong>
              <div style="display: flex; align-items: center; gap: 8px;">
                <div style="background: rgba(0, 0, 0, 0.05); width: 100px; height: 6px; border-radius: 3px; overflow: hidden; position: relative;">
                  <div style="background: var(--accent-secondary); width: ${revenuePercentage}%; height: 100%;"></div>
                </div>
                <span style="font-size: 11px; color: var(--text-muted); font-weight: 600;">${revenuePercentage}% share</span>
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    app.innerHTML = `
      <section class="container section" style="padding-top: 40px;">
        <div class="dashboard-grid">
          <!-- Sidebar Navigation -->
          <aside class="dashboard-sidebar">
            <div class="sidebar-profile">
              <div class="sidebar-avatar" style="background: var(--accent-secondary); color: #ffffff;">AD</div>
              <h3 class="sidebar-name">Naaz Admin CRM</h3>
              <span class="sidebar-email">System Relations</span>
            </div>
            
            <div class="sidebar-menu">
              <button class="sidebar-menu-btn active" data-pane="crm-overview">📊 Overview</button>
              <button class="sidebar-menu-btn" data-pane="crm-bookings">🛎️ Guest Bookings</button>
              <button class="sidebar-menu-btn" data-pane="crm-customers">👥 Guest Directory</button>
              <button class="sidebar-menu-btn" data-pane="crm-resorts">🏨 Resort Performance</button>
            </div>
          </aside>

          <!-- Dynamic Dashboard Content Pane -->
          <div class="dashboard-content">
            <!-- PANE 1: Overview -->
            <div id="crm-overview" class="dashboard-pane active">
              <div class="dashboard-stats" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
                <div class="stat-card">
                  <div class="stat-icon">👥</div>
                  <div class="stat-info">
                    <h4>Total Registered</h4>
                    <div class="stat-val">${totalUsers}</div>
                  </div>
                </div>
                <div class="stat-card">
                  <div class="stat-icon">🛎️</div>
                  <div class="stat-info">
                    <h4>Active Stays</h4>
                    <div class="stat-val">${activeBookings}</div>
                  </div>
                </div>
                <div class="stat-card">
                  <div class="stat-icon">💵</div>
                  <div class="stat-info">
                    <h4>Gross Sales</h4>
                    <div class="stat-val">₹${totalRevenue.toLocaleString('en-IN')}</div>
                  </div>
                </div>
                <div class="stat-card">
                  <div class="stat-icon">💼</div>
                  <div class="stat-info">
                    <h4>Total Stays</h4>
                    <div class="stat-val">${totalBookings}</div>
                  </div>
                </div>
              </div>

              <div class="bookings-section" style="margin-top: 40px;">
                <h3>Recent Guest Activity</h3>
                <div style="overflow-x: auto; margin-top: 15px; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-card);">
                  <table style="width: 100%; border-collapse: collapse; text-align: left;">
                    <thead>
                      <tr style="border-bottom: 2px solid var(--border-subtle); background: var(--bg-secondary);">
                        <th style="padding: 12px 16px;">Booking ID</th>
                        <th style="padding: 12px 16px;">Guest Email</th>
                        <th style="padding: 12px 16px;">Resort Destination</th>
                        <th style="padding: 12px 16px;">Dates Range</th>
                        <th style="padding: 12px 16px;">Total Paid</th>
                        <th style="padding: 12px 16px;">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${recentBookingRows || '<tr><td colspan="6" style="padding:16px; text-align:center; color:var(--text-muted);">No activity recorded.</td></tr>'}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- PANE 2: Bookings -->
            <div id="crm-bookings" class="dashboard-pane">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px; margin-bottom: 20px;">
                <h3>Reservations Database</h3>
                <div style="position: relative; max-width: 300px; width: 100%;">
                  <input type="text" id="crm-bookings-search" placeholder="🔍 Search reservations ledger..." style="width: 100%; padding: 8px 12px 8px 32px; border-radius: 8px; border: 1px solid var(--border-subtle); font-size: 13px; outline: none; background: var(--bg-card); color: var(--text-primary); box-sizing: border-box;" />
                </div>
              </div>

              <div style="overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-card);">
                <table style="width: 100%; border-collapse: collapse; text-align: left;" id="crm-bookings-table">
                  <thead>
                    <tr style="border-bottom: 2px solid var(--border-subtle); background: var(--bg-secondary);">
                      <th style="padding: 12px 16px;">ID</th>
                      <th style="padding: 12px 16px;">Guest</th>
                      <th style="padding: 12px 16px;">Resort</th>
                      <th style="padding: 12px 16px;">Dates</th>
                      <th style="padding: 12px 16px;">Total</th>
                      <th style="padding: 12px 16px;">Method</th>
                      <th style="padding: 12px 16px;">Txn ID</th>
                      <th style="padding: 12px 16px;">Status</th>
                      <th style="padding: 12px 16px;">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${allBookingRows || '<tr><td colspan="9" style="padding:16px; text-align:center; color:var(--text-muted);">No bookings recorded.</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>

            <!-- PANE 3: Guest Directory -->
            <div id="crm-customers" class="dashboard-pane">
              <div style="margin-bottom: 20px;">
                <h3>Registered Guest Directory</h3>
              </div>

              <div style="overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-card);">
                <table style="width: 100%; border-collapse: collapse; text-align: left;">
                  <thead>
                    <tr style="border-bottom: 2px solid var(--border-subtle); background: var(--bg-secondary);">
                      <th style="padding: 12px 16px;">Name</th>
                      <th style="padding: 12px 16px;">Email</th>
                      <th style="padding: 12px 16px;">Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${userRows || '<tr><td colspan="3" style="padding:16px; text-align:center; color:var(--text-muted);">No users profiles.</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>

            <!-- PANE 4: Resort Performance -->
            <div id="crm-resorts" class="dashboard-pane">
              <div style="margin-bottom: 20px;">
                <h3>Resort Performance & Revenue Share</h3>
              </div>

              <div style="overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-card);">
                <table style="width: 100%; border-collapse: collapse; text-align: left;">
                  <thead>
                    <tr style="border-bottom: 2px solid var(--border-subtle); background: var(--bg-secondary);">
                      <th style="padding: 12px 16px;">Resort Sanctuary</th>
                      <th style="padding: 12px 16px;">Location</th>
                      <th style="padding: 12px 16px;">Bookings</th>
                      <th style="padding: 12px 16px;">Revenue share</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${resortRows || '<tr><td colspan="4" style="padding:16px; text-align:center; color:var(--text-muted);">No performance logs.</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    // Pane switching
    const menuButtons = document.querySelectorAll('.sidebar-menu-btn');
    menuButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        menuButtons.forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.dashboard-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.pane).classList.add('active');
      });
    });

    // Real-time search inside crm bookings table
    const searchInput = document.getElementById('crm-bookings-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase();
        const rows = document.querySelectorAll('#crm-bookings-table tbody tr');
        rows.forEach(row => {
          if (row.cells.length === 1) return; // Skip empty state
          const text = row.textContent.toLowerCase();
          row.style.display = text.includes(query) ? '' : 'none';
        });
      });
    }

    // Cancel stay button click handler
    document.querySelectorAll('.btn-cancel-booking').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const bId = e.target.dataset.bookingId;
        if (confirm(`Are you sure you want to cancel booking ${bId}? This action will issue a full refund.`)) {
          try {
            await apiCancelBooking(bId);
            alert(`Booking ${bId} successfully cancelled.`);
            renderAdminCRM(); // Reload integrated view
          } catch (err) {
            console.error(err);
          }
        }
      });
    });

  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="container section"><h2>Error Loading CRM Portal</h2><p>${err.message}</p></div>`;
  }
}

// --- CONCIERGE CHATBOT WIDGET ---

async function apiSendChatMessage(message) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  });
  if (!response.ok) throw new Error('Chat dispatch failed.');
  return await response.json();
}

async function handleChatAction(payload) {
  if (!payload) return;
  const { action, target, filters } = payload;
  
  if (action === 'redirect' && target) {
    window.location.hash = target;
  } 
  else if (action === 'open_auth') {
    openAuthModal('#dashboard');
  } 
  else if (action === 'apply_filter' && filters) {
    window.location.hash = '#resorts';
    
    // Give it a brief moment to render and mount, then set filter controls and fire change
    setTimeout(() => {
      const priceSlider = document.getElementById('filter-price');
      const locationSelect = document.getElementById('filter-location');
      const applyFiltersBtn = document.getElementById('btn-apply-filters');

      if (priceSlider && filters.price) {
        priceSlider.value = filters.price;
        priceSlider.dispatchEvent(new Event('input'));
      }
      if (locationSelect && filters.region) {
        locationSelect.value = filters.region;
      }
      if (applyFiltersBtn) {
        applyFiltersBtn.click();
      }
    }, 150);
  }
}

function initConciergeChat() {
  if (document.getElementById('naaz-chat-launcher')) return;

  const chatContainer = document.createElement('div');
  chatContainer.innerHTML = `
    <div id="naaz-chat-launcher" class="naaz-chat-launcher" aria-label="Open Naaz Concierge Chatbot">
      <span class="launcher-sparkle">✦</span>
      <span class="launcher-letter">N</span>
    </div>
    <div id="naaz-chat-window" class="naaz-chat-window">
      <div class="chat-header">
        <div class="chat-header-info">
          <span class="chat-badge-icon">✦</span>
          <div>
            <h4>Naaz Concierge</h4>
            <span class="chat-status"><span class="status-dot"></span> Online Assistant</span>
          </div>
        </div>
        <button id="close-chat-btn" class="close-chat-btn" aria-label="Close Chat">&times;</button>
      </div>
      <div class="chat-messages" id="chat-messages-container">
        <div class="chat-bubble bot-message">
          Welcome to <strong>Naaz Resort Bookings</strong>! I am your personal concierge assistant.<br><br>
          I can suggest resorts according to your requirements and budget, and guide you around our site.<br><br>
          How may I assist you today?
        </div>
      </div>
      <div class="chat-quick-actions">
        <button class="quick-chip-btn" data-query="Recommend a resort in Bali">🌴 Bali Sanctuary</button>
        <button class="quick-chip-btn" data-query="Recommend a resort in Santorini Greece">🇬🇷 Santorini Cliffs</button>
        <button class="quick-chip-btn" data-query="Show suites under 50000 per night">💰 Under ₹50,000</button>
        <button class="quick-chip-btn" data-query="How do I register for Naaz Club?">🔑 Sign Up</button>
      </div>
      <form id="naaz-chat-form" class="chat-input-area">
        <input type="text" id="naaz-chat-input" placeholder="Type your inquiry here..." required autocomplete="off" />
        <button type="submit" class="chat-send-btn" aria-label="Send message">
          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        </button>
      </form>
    </div>
  `;
  document.body.appendChild(chatContainer);

  const launcher = document.getElementById('naaz-chat-launcher');
  const chatWindow = document.getElementById('naaz-chat-window');
  const closeBtn = document.getElementById('close-chat-btn');
  const chatForm = document.getElementById('naaz-chat-form');
  const chatInput = document.getElementById('naaz-chat-input');
  const msgsContainer = document.getElementById('chat-messages-container');

  launcher.addEventListener('click', () => {
    chatWindow.classList.toggle('active');
    if (chatWindow.classList.contains('active')) {
      chatInput.focus();
    }
  });

  closeBtn.addEventListener('click', () => {
    chatWindow.classList.remove('active');
  });

  const appendMessage = (text, sender) => {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${sender}-message`;
    bubble.innerHTML = text.replace(/\n/g, '<br>');
    msgsContainer.appendChild(bubble);
    msgsContainer.scrollTop = msgsContainer.scrollHeight;
  };

  const handleMessageSend = async (query) => {
    if (!query.trim()) return;
    appendMessage(query, 'user');
    chatInput.value = '';

    // Show dynamic typing indicator
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'chat-bubble bot-message typing-indicator';
    typingIndicator.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
    msgsContainer.appendChild(typingIndicator);
    msgsContainer.scrollTop = msgsContainer.scrollHeight;

    try {
      const data = await apiSendChatMessage(query);
      typingIndicator.remove();
      appendMessage(data.reply, 'bot');
      if (data.action) {
        handleChatAction(data.action);
      }
    } catch (err) {
      typingIndicator.remove();
      appendMessage("Apologies, I am experiencing temporary connection problems. Please try again shortly.", 'bot');
    }
  };

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleMessageSend(chatInput.value);
  });

  // Wire up quick chips
  document.querySelectorAll('.quick-chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      handleMessageSend(btn.dataset.query);
    });
  });
}

// Call chatbot initializer
initConciergeChat();

// --- Secure Payment Modal Controller ---
const paymentModal = document.getElementById('payment-modal');
const btnPaymentClose = document.getElementById('btn-payment-close');
const payResortName = document.getElementById('pay-resort-name');
const payTotalAmount = document.getElementById('pay-total-amount');
const payTabBtns = document.querySelectorAll('.pay-tab-btn');
const payPanels = document.querySelectorAll('.pay-panel');
const formPayCard = document.getElementById('form-pay-card');
const formPayUpi = document.getElementById('form-pay-upi');
const btnConfirmQrPay = document.getElementById('btn-confirm-qr-pay');
const formPayNetbanking = document.getElementById('form-pay-netbanking');
const paymentProcessingScreen = document.getElementById('payment-processing-screen');
const paymentTabContents = document.querySelector('.payment-tab-contents');
const processingStatusTitle = document.getElementById('processing-status-title');
const upiCountdown = document.getElementById('upi-countdown');

const cardHolderInput = document.getElementById('card-holder');
const cardNumberInput = document.getElementById('card-number');
const cardExpiryInput = document.getElementById('card-expiry');
const cardCvvInput = document.getElementById('card-cvv');
const cardTypeLogo = document.getElementById('card-type-logo');

const btnUpiQr = document.getElementById('btn-upi-qr');
const btnUpiId = document.getElementById('btn-upi-id');
const upiQrWrapper = document.getElementById('upi-qr-wrapper');
const upiIdWrapper = document.getElementById('upi-id-wrapper');
const upiAddressInput = document.getElementById('upi-address');
const netbankingBankSelect = document.getElementById('netbanking-bank');

let upiTimerInterval = null;
let currentPaymentPayload = null;
let onPaymentSuccessCallback = null;
let onPaymentCancelCallback = null;

function openPaymentModal(bookingPayload, onSuccess, onCancel) {
  currentPaymentPayload = bookingPayload;
  onPaymentSuccessCallback = onSuccess;
  onPaymentCancelCallback = onCancel;

  if (payResortName) payResortName.textContent = bookingPayload.resortName;
  if (payTotalAmount) payTotalAmount.textContent = `₹${bookingPayload.pricePaid.toLocaleString('en-IN')}`;

  // Reset Modal state
  if (paymentProcessingScreen) paymentProcessingScreen.style.display = 'none';
  if (paymentTabContents) paymentTabContents.style.display = 'block';
  if (processingStatusTitle) processingStatusTitle.textContent = 'Securing Connection...';
  
  // Reset steps
  document.querySelectorAll('.processing-steps-list .step-item').forEach((step, idx) => {
    if (idx === 0) {
      step.className = 'step-item active';
      step.textContent = '✓ Initializing secure connection...';
    } else {
      step.className = 'step-item';
      if (idx === 1) step.textContent = '○ Encrypting transaction details...';
      if (idx === 2) step.textContent = '○ Verifying credentials with bank...';
      if (idx === 3) step.textContent = '○ Authorizing funds transfer...';
    }
  });

  // Activate default tab (Card)
  activatePaymentTab('card');

  // Reset inputs
  if (cardHolderInput) cardHolderInput.value = '';
  if (cardNumberInput) cardNumberInput.value = '';
  if (cardExpiryInput) cardExpiryInput.value = '';
  if (cardCvvInput) cardCvvInput.value = '';
  if (cardTypeLogo) {
    cardTypeLogo.className = 'card-logo';
    cardTypeLogo.textContent = '';
  }
  
  if (upiAddressInput) upiAddressInput.value = '';
  if (netbankingBankSelect) netbankingBankSelect.value = '';

  // Show UPI QR mode by default
  activateUpiMode('qr');

  // Show modal
  if (paymentModal) paymentModal.classList.add('active');

  // Start QR Countdown timer
  startQrCountdown();
}

function closePaymentModal() {
  if (paymentModal) paymentModal.classList.remove('active');
  stopQrCountdown();
  if (onPaymentCancelCallback) {
    onPaymentCancelCallback();
  }
}

function activatePaymentTab(tabName) {
  payTabBtns.forEach(btn => {
    if (btn.dataset.tab === tabName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  payPanels.forEach(panel => {
    if (panel.id === `pay-panel-${tabName}`) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });
}

function activateUpiMode(mode) {
  if (mode === 'qr') {
    if (btnUpiQr) btnUpiQr.classList.add('active');
    if (btnUpiId) btnUpiId.classList.remove('active');
    if (upiQrWrapper) upiQrWrapper.classList.add('active');
    if (upiIdWrapper) upiIdWrapper.classList.remove('active');
  } else {
    if (btnUpiQr) btnUpiQr.classList.remove('active');
    if (btnUpiId) btnUpiId.classList.add('active');
    if (upiQrWrapper) upiQrWrapper.classList.remove('active');
    if (upiIdWrapper) upiIdWrapper.classList.add('active');
  }
}

function startQrCountdown() {
  stopQrCountdown();
  let timeRemaining = 5 * 60; // 5 minutes in seconds
  
  if (upiCountdown) {
    upiCountdown.textContent = 'QR active for 05:00';
    upiCountdown.style.color = '';
  }

  upiTimerInterval = setInterval(() => {
    timeRemaining--;
    if (timeRemaining <= 0) {
      clearInterval(upiTimerInterval);
      if (upiCountdown) {
        upiCountdown.textContent = 'QR Code Expired. Please close and re-submit booking.';
        upiCountdown.style.color = 'var(--danger-color)';
      }
    } else {
      const minutes = Math.floor(timeRemaining / 60);
      const seconds = timeRemaining % 60;
      if (upiCountdown) {
        upiCountdown.textContent = `QR active for ${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }
    }
  }, 1000);
}

function stopQrCountdown() {
  if (upiTimerInterval) {
    clearInterval(upiTimerInterval);
    upiTimerInterval = null;
  }
}

function validateCardExpiry(expiryVal) {
  const parts = expiryVal.split('/');
  if (parts.length !== 2) return false;
  const month = parseInt(parts[0], 10);
  const year = parseInt('20' + parts[1], 10);
  if (isNaN(month) || isNaN(year)) return false;
  if (month < 1 || month > 12) return false;
  
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  
  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  
  return true;
}

function playSuccessChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Note 1 (E5)
    let osc1 = ctx.createOscillator();
    let gain1 = ctx.createGain();
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    gain1.gain.setValueAtTime(0.08, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.8);
    
    // Note 2 (G#5)
    let osc2 = ctx.createOscillator();
    let gain2 = ctx.createGain();
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.frequency.setValueAtTime(830.61, ctx.currentTime + 0.15);
    gain2.gain.setValueAtTime(0.08, ctx.currentTime + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.95);
    osc2.start(ctx.currentTime + 0.15);
    osc2.stop(ctx.currentTime + 0.95);

    // Note 3 (B5)
    let osc3 = ctx.createOscillator();
    let gain3 = ctx.createGain();
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.frequency.setValueAtTime(987.77, ctx.currentTime + 0.3);
    gain3.gain.setValueAtTime(0.12, ctx.currentTime + 0.3);
    gain3.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
    osc3.start(ctx.currentTime + 0.3);
    osc3.stop(ctx.currentTime + 1.2);
  } catch (e) {
    console.warn("Chime generation failed:", e);
  }
}

// CVV visibility toggle
const btnToggleCvv = document.getElementById('btn-toggle-cvv');
if (btnToggleCvv && cardCvvInput) {
  btnToggleCvv.addEventListener('click', () => {
    if (cardCvvInput.type === 'password') {
      cardCvvInput.type = 'text';
      btnToggleCvv.textContent = 'Hide';
    } else {
      cardCvvInput.type = 'password';
      btnToggleCvv.textContent = 'Show';
    }
  });
}

async function simulatePaymentProcessing(paymentMethodName) {
  if (paymentTabContents) paymentTabContents.style.display = 'none';
  if (paymentProcessingScreen) paymentProcessingScreen.style.display = 'block';

  const step1 = document.getElementById('step-1');
  const step2 = document.getElementById('step-2');
  const step3 = document.getElementById('step-3');
  const step4 = document.getElementById('step-4');

  await new Promise(r => setTimeout(r, 700));
  if (step1 && step2) {
    step1.className = 'step-item completed';
    step2.className = 'step-item active';
    step2.textContent = '✓ Encrypting transaction details...';
    if (processingStatusTitle) processingStatusTitle.textContent = 'Encrypting Details...';
  }

  await new Promise(r => setTimeout(r, 700));
  if (step2 && step3) {
    step2.className = 'step-item completed';
    step3.className = 'step-item active';
    step3.textContent = '✓ Verifying credentials with bank...';
    if (processingStatusTitle) processingStatusTitle.textContent = 'Verifying Authentication...';
  }

  await new Promise(r => setTimeout(r, 700));
  if (step3 && step4) {
    step3.className = 'step-item completed';
    step4.className = 'step-item active';
    step4.textContent = '✓ Authorizing funds transfer...';
    if (processingStatusTitle) processingStatusTitle.textContent = 'Completing Payment...';
  }

  await new Promise(r => setTimeout(r, 700));
  if (step4) {
    step4.className = 'step-item completed';
    if (processingStatusTitle) processingStatusTitle.textContent = 'Payment Successful!';
    playSuccessChime();
  }

  await new Promise(r => setTimeout(r, 500));

  const randomTxnId = 'TXN-' + Math.floor(10000000 + Math.random() * 90000000);
  
  if (paymentModal) paymentModal.classList.remove('active');
  stopQrCountdown();

  if (onPaymentSuccessCallback) {
    currentPaymentPayload.paymentMethod = paymentMethodName;
    currentPaymentPayload.transactionId = randomTxnId;
    currentPaymentPayload.paymentStatus = 'Paid';
    onPaymentSuccessCallback(currentPaymentPayload);
  }
}

// Global Event Listeners for Payment Modal
if (payTabBtns) {
  payTabBtns.forEach(btn => {
    btn.addEventListener('click', () => activatePaymentTab(btn.dataset.tab));
  });
}

if (btnUpiQr) btnUpiQr.addEventListener('click', () => activateUpiMode('qr'));
if (btnUpiId) btnUpiId.addEventListener('click', () => activateUpiMode('id'));

if (btnPaymentClose) btnPaymentClose.addEventListener('click', () => closePaymentModal());

if (paymentModal) {
  paymentModal.addEventListener('click', (e) => {
    if (e.target === paymentModal) {
      if (paymentProcessingScreen && paymentProcessingScreen.style.display !== 'block') {
        closePaymentModal();
      }
    }
  });
}

if (cardNumberInput) {
  cardNumberInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    let formatted = '';
    for (let i = 0; i < value.length; i++) {
      if (i > 0 && i % 4 === 0) formatted += ' ';
      formatted += value[i];
    }
    e.target.value = formatted;

    if (cardTypeLogo) {
      if (value.startsWith('4')) {
        cardTypeLogo.className = 'card-logo visa';
        cardTypeLogo.textContent = 'Visa';
      } else if (value.startsWith('5')) {
        cardTypeLogo.className = 'card-logo mastercard';
        cardTypeLogo.textContent = 'Mastercard';
      } else if (value.startsWith('6')) {
        cardTypeLogo.className = 'card-logo rupay';
        cardTypeLogo.textContent = 'RuPay';
      } else {
        cardTypeLogo.className = 'card-logo';
        cardTypeLogo.textContent = '';
      }
    }
  });
}

if (cardExpiryInput) {
  cardExpiryInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (value.length > 2) {
      e.target.value = value.substring(0, 2) + '/' + value.substring(2, 4);
    } else {
      e.target.value = value;
    }
  });
}

if (cardCvvInput) {
  cardCvvInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/gi, '');
  });
}

if (formPayCard) {
  formPayCard.addEventListener('submit', (e) => {
    e.preventDefault();
    if (cardExpiryInput) {
      const expiryVal = cardExpiryInput.value;
      if (!validateCardExpiry(expiryVal)) {
        alert('Please enter a valid future expiry date (MM/YY).');
        return;
      }
    }
    let cardBrandName = 'Credit Card';
    if (cardTypeLogo) {
      if (cardTypeLogo.classList.contains('visa')) cardBrandName = 'Visa Card';
      else if (cardTypeLogo.classList.contains('mastercard')) cardBrandName = 'Mastercard';
      else if (cardTypeLogo.classList.contains('rupay')) cardBrandName = 'RuPay Card';
    }
    simulatePaymentProcessing(cardBrandName);
  });
}

if (formPayUpi) {
  formPayUpi.addEventListener('submit', async (e) => {
    e.preventDefault();
    const upiId = upiAddressInput ? upiAddressInput.value : '';
    
    // Simulate luxury verification loader
    const submitBtn = formPayUpi.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '🔄 Verifying UPI ID...';
    
    await new Promise(r => setTimeout(r, 1000));
    submitBtn.style.backgroundColor = 'var(--success-color)';
    submitBtn.style.color = '#ffffff';
    submitBtn.textContent = '✓ Verified: ' + (getCurrentUser()?.name || 'Sophia Chen');
    
    await new Promise(r => setTimeout(r, 700));
    // Reset button
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
    submitBtn.style.backgroundColor = '';
    submitBtn.style.color = '';
    
    simulatePaymentProcessing(`UPI ID (${upiId})`);
  });
}

if (btnConfirmQrPay) {
  btnConfirmQrPay.addEventListener('click', () => {
    simulatePaymentProcessing('UPI (QR Code)');
  });
}

if (formPayNetbanking) {
  formPayNetbanking.addEventListener('submit', (e) => {
    e.preventDefault();
    const bank = netbankingBankSelect ? netbankingBankSelect.value : 'Bank';
    simulatePaymentProcessing(`Net Banking (${bank})`);
  });
}
