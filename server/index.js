import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { dbRun, dbAll, dbGet, initSchema } from './db.js';
import { sendBookingConfirmation } from './services/notification.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON parsing middlewares
app.use(cors());
app.use(express.json());

// Initialize SQLite database schema
initSchema()
  .then(() => console.log('SQLite Database schema verified and populated.'))
  .catch(err => console.error('Database schema initialization failed:', err));

// --- API ROUTES ---

// 0. Live CRM Admin Dashboard
// 0. Live CRM Admin Dashboard - Redirect to frontend SPA hash route
app.get('/admin', (req, res) => {
  res.redirect('/#admin');
});

// 0.1 API route for CRM JSON statistics
app.get('/api/admin/crm', async (req, res) => {
  try {
    const bookings = await dbAll('SELECT * FROM bookings ORDER BY bookingDate DESC');
    const users = await dbAll('SELECT * FROM users');
    const resorts = await dbAll('SELECT * FROM resorts');
    
    // Stats calculation
    const totalBookings = bookings.length;
    const activeBookings = bookings.filter(b => b.status === 'Confirmed').length;
    const totalRevenue = bookings.filter(b => b.status === 'Confirmed').reduce((sum, b) => sum + b.pricePaid, 0);
    const totalUsers = users.length;
    
    // Sort resorts by revenue
    const resortStats = resorts.map(resort => {
      const resBookings = bookings.filter(b => b.resortId === resort.id && b.status === 'Confirmed');
      const revenue = resBookings.reduce((sum, b) => sum + b.pricePaid, 0);
      const count = resBookings.length;
      return {
        id: resort.id,
        name: resort.name,
        location: resort.location,
        revenue,
        count
      };
    });

    res.json({
      totalUsers,
      activeBookings,
      totalRevenue,
      totalBookings,
      resortStats,
      bookings,
      users
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to retrieve CRM statistics.' });
  }
});

// 1. User Register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: 'All registration fields are required.' });
  }

  try {
    const existingUser = await dbGet('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }

    await dbRun('INSERT INTO users VALUES (?, ?, ?, ?)', [email.toLowerCase(), name, phone, password]);
    res.status(201).json({ name, email: email.toLowerCase(), phone });
  } catch (err) {
    res.status(500).json({ error: 'Database error occurred during registration.' });
  }
});

// 2. User Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ? AND password = ?', [email.toLowerCase(), password]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    res.json({ name: user.name, email: user.email, phone: user.phone });
  } catch (err) {
    res.status(500).json({ error: 'Database error occurred during login.' });
  }
});

// 3. Get All Resorts (hydrated with rooms and reviews)
app.get('/api/resorts', async (req, res) => {
  try {
    const resorts = await dbAll('SELECT * FROM resorts');
    const hydratedResorts = [];

    for (const resort of resorts) {
      const rooms = await dbAll('SELECT * FROM rooms WHERE resortId = ?', [resort.id]);
      const reviews = await dbAll('SELECT * FROM reviews WHERE resortId = ? ORDER BY date DESC', [resort.id]);
      
      hydratedResorts.push({
        ...resort,
        amenities: JSON.parse(resort.amenities || '[]'),
        rooms,
        reviews
      });
    }

    res.json(hydratedResorts);
  } catch (err) {
    console.error("Error in GET /api/resorts:", err);
    res.status(500).json({ error: 'Failed to fetch resorts database.', details: err.toString(), stack: err.stack });
  }
});

// 4. Submit Resort Review
app.post('/api/resorts/:id/reviews', async (req, res) => {
  const resortId = req.params.id;
  const { author, rating, title, text } = req.body;

  if (!author || !rating || !title || !text) {
    return res.status(400).json({ error: 'All review fields (author, rating, title, description) are required.' });
  }

  try {
    const reviewId = 'REV-' + Date.now();
    const reviewDate = new Date().toISOString().split('T')[0];

    // Insert new review
    await dbRun('INSERT INTO reviews VALUES (?, ?, ?, ?, ?, ?, ?)', [
      reviewId, resortId, author, rating, reviewDate, title, text
    ]);

    // Recalculate average rating
    const reviews = await dbAll('SELECT rating FROM reviews WHERE resortId = ?', [resortId]);
    const totalRating = reviews.reduce((acc, curr) => acc + curr.rating, 0);
    const newAverage = parseFloat((totalRating / reviews.length).toFixed(2));

    // Update resort's rating in DB
    await dbRun('UPDATE resorts SET rating = ? WHERE id = ?', [newAverage, resortId]);

    res.status(201).json({ success: true, newRating: newAverage });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save review in database.' });
  }
});

// 5. Get User Bookings
app.get('/api/bookings', async (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: 'User email query parameter is required.' });
  }

  try {
    const bookings = await dbAll('SELECT * FROM bookings WHERE userEmail = ? ORDER BY bookingDate DESC', [email.toLowerCase()]);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve bookings history.' });
  }
});

// 6. Create New Booking & Dispatch SMS/Email Confirmation
app.post('/api/bookings', async (req, res) => {
  const {
    userEmail,
    resortId,
    resortName,
    roomName,
    roomPrice,
    checkin,
    checkout,
    guests,
    pricePaid,
    requests,
    guestPhone,
    guestEmail,
    paymentMethod,
    transactionId,
    paymentStatus
  } = req.body;

  if (!userEmail || !resortId || !resortName || !roomName || !roomPrice || !checkin || !checkout || !guests || !pricePaid || !guestPhone || !guestEmail) {
    return res.status(400).json({ error: 'All reservation details must be supplied.' });
  }

  try {
    // Check room availability
    const room = await dbGet('SELECT * FROM rooms WHERE resortId = ? AND name = ?', [resortId, roomName]);
    if (!room || room.available <= 0) {
      return res.status(400).json({ error: 'Apologies, this suite category is currently fully booked.' });
    }

    // Decrement inventory stock
    await dbRun('UPDATE rooms SET available = available - 1 WHERE id = ?', [room.id]);

    // Create reservation ID
    const bookingId = 'NAAZ-' + Math.floor(100000 + Math.random() * 900000);
    const bookingDate = new Date().toISOString().split('T')[0];

    const newBooking = {
      id: bookingId,
      userEmail: userEmail.toLowerCase(),
      resortId,
      resortName,
      roomName,
      roomPrice,
      checkin,
      checkout,
      guests,
      pricePaid,
      requests: requests || '',
      status: 'Confirmed',
      bookingDate,
      paymentMethod: paymentMethod || 'Mock Payment',
      transactionId: transactionId || ('TXN-' + Math.floor(100000 + Math.random() * 900000)),
      paymentStatus: paymentStatus || 'Paid'
    };

    // Insert into DB
    await dbRun('INSERT INTO bookings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      bookingId,
      newBooking.userEmail,
      resortId,
      resortName,
      roomName,
      roomPrice,
      checkin,
      checkout,
      guests,
      pricePaid,
      newBooking.requests,
      newBooking.status,
      bookingDate,
      newBooking.paymentMethod,
      newBooking.transactionId,
      newBooking.paymentStatus
    ]);

    // Dispatch Notifications asynchronously (don't block the API response wait time)
    sendBookingConfirmation(newBooking, guestPhone, guestEmail)
      .then(status => {
        console.log(`[Notification Manager] Dispatch status for reservation ${bookingId}: SMS: ${status.smsStatus}, Email: ${status.emailStatus}`);
      })
      .catch(err => {
        console.error(`[Notification Manager] Error dispatching alerts:`, err);
      });

    res.status(201).json(newBooking);
  } catch (err) {
    console.error("Booking Error:", err);
    res.status(500).json({ error: 'Failed to create reservation in database.' });
  }
});

// 7. Cancel Booking
app.post('/api/bookings/:id/cancel', async (req, res) => {
  const bookingId = req.params.id;

  try {
    const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!booking) {
      return res.status(404).json({ error: 'Booking reservation not found.' });
    }

    if (booking.status !== 'Confirmed') {
      return res.status(400).json({ error: 'Reservation is not in a cancellable state.' });
    }

    // Update status to Cancelled and paymentStatus to Refunded
    await dbRun('UPDATE bookings SET status = ?, paymentStatus = ? WHERE id = ?', ['Cancelled', 'Refunded', bookingId]);

    // Restore room inventory stock
    await dbRun('UPDATE rooms SET available = available + 1 WHERE resortId = ? AND name = ?', [
      booking.resortId, booking.roomName
    ]);

    res.json({ success: true, status: 'Cancelled' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel reservation.' });
  }
});

// 8. Update Profile Details
app.put('/api/profile', async (req, res) => {
  const { email, name, phone, password } = req.body;

  if (!email || !name || !phone) {
    return res.status(400).json({ error: 'Name and phone details are required to update profiles.' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!user) {
      return res.status(404).json({ error: 'Guest profile not found.' });
    }

    if (password) {
      await dbRun('UPDATE users SET name = ?, phone = ?, password = ? WHERE email = ?', [
        name, phone, password, email.toLowerCase()
      ]);
    } else {
      await dbRun('UPDATE users SET name = ?, phone = ? WHERE email = ?', [
        name, phone, email.toLowerCase()
      ]);
    }

    res.json({ success: true, name, email: email.toLowerCase(), phone });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile in database.' });
  }
});

// 9. Concierge Chatbot Assistant Route
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Message content is required.' });
  }

  const q = message.toLowerCase();
  
  try {
    const resorts = await dbAll('SELECT * FROM resorts');
    const rooms = await dbAll('SELECT * FROM rooms');
    
    let reply = "";
    let actionPayload = null;

    // Check for auth / guidance request
    if (q.includes('register') || q.includes('sign up') || q.includes('membership') || q.includes('join') || q.includes('create account')) {
      reply = "Welcome to the Naaz Club! I can open the registration form for you to create an account and unlock exclusive guest dashboard features.";
      actionPayload = { action: "open_auth" };
    } else if (q.includes('login') || q.includes('sign in')) {
      reply = "I can open the Naaz Club login portal for you. Once signed in, you can manage active stays and view history.";
      actionPayload = { action: "open_auth" };
    } else if (q.includes('my bookings') || q.includes('dashboard') || q.includes('my reservation') || q.includes('history')) {
      reply = "Let me guide you to your Naaz Club dashboard, where you can view past and active reservations, cancel bookings, or update your profile details.";
      actionPayload = { action: "redirect", target: "#dashboard" };
    } else if (q.includes('how to book') || q.includes('how do i book') || q.includes('reserve room') || q.includes('check availability')) {
      reply = "To book a suite, you can use our availability search engine on the home page, or click 'View Details' on any resort card to select rooms directly. I've taken you to our search engine.";
      actionPayload = { action: "redirect", target: "#home" };
    }
    // Check for location match
    else if (q.includes('bali') || q.includes('ubud') || q.includes('cove') || q.includes('indonesia') || q.includes('nusa dua')) {
      const r = resorts.find(res => res.id === 'naaz-serenity');
      reply = `I highly recommend **${r.name}** in Bali. It features a private beach, Balinese luxury spa, and private pool villas nestled in tropical rice fields, starting at ₹${r.pricePerNight.toLocaleString('en-IN')}/night. Let me take you there.`;
      actionPayload = { action: "redirect", target: `#resorts/${r.id}` };
    } else if (q.includes('swiss') || q.includes('switzerland') || q.includes('zermatt') || q.includes('pines') || q.includes('chalet') || q.includes('ski') || q.includes('snow')) {
      const r = resorts.find(res => res.id === 'whispering-pines');
      reply = `You will love **${r.name}** in Zermatt, Switzerland. Located under the Matterhorn, it offers ski-in/ski-out access, outdoor heated thermal pools, and cozy fireplace suites, starting at ₹${r.pricePerNight.toLocaleString('en-IN')}/night. Redirecting you to details.`;
      actionPayload = { action: "redirect", target: `#resorts/${r.id}` };
    } else if (q.includes('greece') || q.includes('santorini') || q.includes('oia') || q.includes('caldera')) {
      const r = resorts.find(res => res.id === 'santorini-caldera');
      reply = `Our newest sanctuary, **${r.name}** in Oia, Santorini, offers breathtaking Cycladic cave suites, private volcanic cliff plunge pools, and world-class sunset views, starting at ₹${r.pricePerNight.toLocaleString('en-IN')}/night. Taking you to the details page.`;
      actionPayload = { action: "redirect", target: `#resorts/${r.id}` };
    } else if (q.includes('costa') || q.includes('rica') || q.includes('jungle') || q.includes('forest') || q.includes('rainforest') || q.includes('canopy')) {
      const r = resorts.find(res => res.id === 'emerald-forest');
      reply = `Immerse in nature at **${r.name}** in Costa Rica. It is a stunning eco-luxury resort built into the jungle canopy with waterfall pools, night jungle tours, and wellness decks, starting at ₹${r.pricePerNight.toLocaleString('en-IN')}/night. Let me show you the details.`;
      actionPayload = { action: "redirect", target: `#resorts/${r.id}` };
    } else if (q.includes('maldives') || q.includes('azure') || q.includes('lagoon') || q.includes('water villa')) {
      const r = resorts.find(res => res.id === 'maldives-azure');
      reply = `I highly recommend **${r.name}** in the Maldives. It features luxury glass-bottom overwater villas, private slides straight into the ocean, sandbank dinners, and underwater spas, starting at ₹${r.pricePerNight.toLocaleString('en-IN')}/night. Let me take you there.`;
      actionPayload = { action: "redirect", target: `#resorts/${r.id}` };
    } else if (q.includes('japan') || q.includes('kyoto') || q.includes('ryokan') || q.includes('bamboo') || q.includes('onsen') || q.includes('zen')) {
      const r = resorts.find(res => res.id === 'kyoto-bamboo');
      reply = `Experience Zen at **${r.name}** in Kyoto, Japan. It features traditional wood designs, private hot spring onsens, bamboo forest trails, and Kaiseki fine dining, starting at ₹${r.pricePerNight.toLocaleString('en-IN')}/night. Let me take you there.`;
      actionPayload = { action: "redirect", target: `#resorts/${r.id}` };
    }
    // Check for budget matches
    else if (q.includes('budget') || q.includes('under') || q.includes('cheap') || q.includes('price') || q.includes('affordable') || q.includes('cost') || q.includes('rate')) {
      const numMatch = q.match(/\d+[\d,.]*/);
      if (numMatch) {
        const parsedNum = parseInt(numMatch[0].replace(/,/g, ''));
        if (parsedNum >= 20000) {
          const matchingRooms = rooms.filter(rm => rm.price <= parsedNum);
          if (matchingRooms.length > 0) {
            reply = `Here are the suite options under **₹${parsedNum.toLocaleString('en-IN')}** per night:\n\n` +
              matchingRooms.map(rm => {
                const res = resorts.find(r => r.id === rm.resortId);
                return `- **${rm.name}** at *${res.name}* (₹${rm.price.toLocaleString('en-IN')}/night)`;
              }).join('\n') +
              `\n\nI will filter our sanctuaries page for you to show options within your budget!`;
            actionPayload = { action: "apply_filter", filters: { price: parsedNum, region: "all" } };
          } else {
            reply = `Our luxury suites start at ₹24,000 per night (at Emerald Forest Canopy). I couldn't find any rooms under ₹${parsedNum.toLocaleString('en-IN')}. Would you like to see our most affordable options?`;
            actionPayload = { action: "apply_filter", filters: { price: 30000, region: "all" } };
          }
        } else {
          reply = `Our entry-level luxury suite starts at ₹24,000 per night. I can show you our forest canopy treehouses starting at that rate.`;
          actionPayload = { action: "apply_filter", filters: { price: 30000, region: "all" } };
        }
      } else {
        // General budget request without specific number
        const cheapestRooms = [...rooms].sort((a, b) => a.price - b.price).slice(0, 3);
        reply = `Our most affordable luxury suites are:\n\n` +
          cheapestRooms.map(rm => {
            const res = resorts.find(r => r.id === rm.resortId);
            return `- **${rm.name}** at *${res.name}* (starting at ₹${rm.price.toLocaleString('en-IN')}/night)`;
          }).join('\n') +
          `\n\nI can take you to our sanctuaries tab to explore all pricing options.`;
        actionPayload = { action: "redirect", target: "#resorts" };
      }
    }
    // Check for specific amenities
    else if (q.includes('pool') || q.includes('beach') || q.includes('spa') || q.includes('yoga') || q.includes('butler') || q.includes('dining') || q.includes('waterfall') || q.includes('ski') || q.includes('wine')) {
      const keywords = ['pool', 'beach', 'spa', 'yoga', 'butler', 'dining', 'waterfall', 'ski', 'wine'];
      let matchedKeyword = keywords.find(keyword => q.includes(keyword));
      
      const matchedResorts = resorts.filter(res => {
        const amenitiesStr = res.amenities ? res.amenities.toLowerCase() : '';
        return amenitiesStr.includes(matchedKeyword);
      });

      if (matchedResorts.length > 0) {
        reply = `Our sanctuaries featuring **${matchedKeyword}** amenities include:\n\n` +
          matchedResorts.map(res => `- **${res.name}** in *${res.location}*`).join('\n') +
          `\n\nLet me take you to our sanctuaries filter page.`;
        actionPayload = { action: "redirect", target: "#resorts" };
      } else {
        reply = `Many of our properties offer personalized premium amenities like private heated pools, private beaches, and spa sessions. What region are you interested in visiting?`;
      }
    } else {
      reply = "Welcome to **Naaz Resort Bookings**! I am your personal concierge assistant.\n\nI am here to help you select a sanctuary or guide you around the site:\n- Ask me to suggest resorts (e.g., 'recommend a resort in Bali' or 'show me Swiss chalets').\n- Find suites within your budget (e.g., 'show rooms under 50000').\n- Find specific features (e.g., 'which resorts have a private beach?').\n- Ask for site guidance (e.g., 'how do I register?' or 'where are my bookings?').\n\nHow may I help you plan your absolute relaxation today?";
    }

    res.json({ reply, action: actionPayload });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Chat processing failed.' });
  }
});

// Serve static files from frontend client build folder
app.use(express.static(distPath));

// Fallback wildcard routing for client app
app.get(/^(?!\/api|\/admin).*$/, (req, res, next) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Start listening
app.listen(PORT, () => {
  console.log(`Backend Server running on http://localhost:${PORT}`);
});
