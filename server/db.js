import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'naaz_database.sqlite');

// Verbose mode for better debugging
const sqlite3Verbose = sqlite3.verbose();
const db = new sqlite3Verbose.Database(dbPath);

// Helper wrapper functions using Promises
export const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err) {
      if (err) {
        console.error("SQL Run Error:", err, "Query:", query);
        reject(err);
      } else {
        resolve(this);
      }
    });
  });
};

export const dbAll = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error("SQL All Error:", err, "Query:", query);
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

export const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) {
        console.error("SQL Get Error:", err, "Query:", query);
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Database Schema Initialization
export async function initSchema() {
  // 1. Users Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      password TEXT NOT NULL
    )
  `);

  // 2. Resorts Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS resorts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      roomImage TEXT NOT NULL,
      pricePerNight INTEGER NOT NULL,
      rating REAL NOT NULL,
      amenities TEXT
    )
  `);

  // 3. Rooms Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      resortId TEXT NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      maxGuests INTEGER NOT NULL,
      available INTEGER NOT NULL,
      description TEXT NOT NULL,
      FOREIGN KEY (resortId) REFERENCES resorts (id)
    )
  `);

  // 4. Bookings Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      userEmail TEXT NOT NULL,
      resortId TEXT NOT NULL,
      resortName TEXT NOT NULL,
      roomName TEXT NOT NULL,
      roomPrice INTEGER NOT NULL,
      checkin TEXT NOT NULL,
      checkout TEXT NOT NULL,
      guests INTEGER NOT NULL,
      pricePaid INTEGER NOT NULL,
      requests TEXT,
      status TEXT NOT NULL,
      bookingDate TEXT NOT NULL,
      paymentMethod TEXT,
      transactionId TEXT,
      paymentStatus TEXT,
      FOREIGN KEY (userEmail) REFERENCES users (email)
    )
  `);

  // 5. Reviews Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      resortId TEXT NOT NULL,
      author TEXT NOT NULL,
      rating INTEGER NOT NULL,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      text TEXT NOT NULL,
      FOREIGN KEY (resortId) REFERENCES resorts (id)
    )
  `);

  // Seed default data if Resorts table is empty
  const resortsCount = await dbGet("SELECT COUNT(*) as count FROM resorts");
  if (resortsCount.count === 0) {
    console.log("Seeding SQLite database with initial resort details...");
    
    // Seed Users
    await dbRun("INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)", [
      "sophia@example.com",
      "Sophia Chen",
      "+91 98765 43210",
      "password123"
    ]);

    // Seed Resorts
    const seedResorts = [
      {
        id: "naaz-serenity",
        name: "Naaz Serenity Cove",
        tagline: "Tropical Coastal Sanctuary",
        location: "Ubud & Nusa Dua, Bali",
        description: "Nestled between lush terraced rice fields and the pristine white sands of Nusa Dua, Naaz Serenity Cove offers a breathtaking sanctuary. Enjoy floating breakfasts in your private infinity pool, authentic Balinese spa therapies, and organic farm-to-table dining overlooking the Indian Ocean. A perfect blend of cultural heritage and absolute modern luxury.",
        image: "/images/resort_tropical.png",
        roomImage: "/images/room_tropical.png",
        pricePerNight: 28000,
        rating: 4.9,
        amenities: [
          "Private Beach Access",
          "Infinity Pool",
          "Balinese Luxury Spa",
          "24/7 Butler Service",
          "Organic Fine Dining",
          "Sunset Yoga Pavilions",
          "Water Sports Center"
        ]
      },
      {
        id: "whispering-pines",
        name: "Whispering Pines Chalet",
        tagline: "Alpine Heights & Warm Hearth",
        location: "Zermatt, Switzerland",
        description: "Perched high in the Swiss Alps with majestic views of the Matterhorn, Whispering Pines Chalet is the pinnacle of alpine indulgence. Ski-in, ski-out access, a heated outdoor thermal pool that steams under the snow, and crackling fireplaces in every room. Cozy up with luxury wool textiles, alpine fondue nights, and world-class wine cellars.",
        image: "/images/resort_mountain.png",
        roomImage: "/images/room_mountain.png",
        pricePerNight: 35000,
        rating: 4.8,
        amenities: [
          "Ski-in / Ski-out Access",
          "Heated Thermal Pool",
          "Stone Fireplace Lounge",
          "Michelin-Starred Restaurant",
          "Sauna & Steam Room",
          "Wine Cellar Tastings",
          "Helicopter Ski Tours"
        ]
      },
      {
        id: "santorini-caldera",
        name: "Santorini Cliffside Caldera",
        tagline: "Cycladic Elegance & Endless Blue",
        location: "Oia, Santorini, Greece",
        description: "Perched dramatically on the volcanic cliffs of Oia, Santorini Cliffside Caldera offers uninterrupted views of the azure Aegean Sea. Enjoy private heated plunge pools carved directly into the caldera rock, Mediterranean fine dining, and catch the world's most famous sunsets from your private terrace. A pristine sanctuary of white-washed luxury and absolute peace.",
        image: "/images/resort_cliffside.png",
        roomImage: "/images/room_cliffside.png",
        pricePerNight: 48000,
        rating: 4.9,
        amenities: [
          "Infinity Caldera Pool",
          "Cliffside Sunset Dinners",
          "Cycladic Cave Spa",
          "Private Yacht Charters",
          "Wine & Olive Tastings",
          "Helicopter Caldera Tours",
          "Mediterranean Fine Dining"
        ]
      },
      {
        id: "emerald-forest",
        name: "Emerald Forest Canopy",
        tagline: "Eco-Luxury Rainforest Haven",
        location: "Manuel Antonio, Costa Rica",
        description: "Immerse yourself in the vibrant heart of the Costa Rican jungle. Emerald Forest Canopy is an eco-conscious masterpiece built harmoniously into the ancient rainforest canopy. Wake to the calls of toucans and howler monkeys, relax in treehouse villas with private jacuzzis, and hike through private cloud forests to hidden waterfalls.",
        image: "/images/resort_forest.png",
        roomImage: "/images/room_forest.png",
        pricePerNight: 24000,
        rating: 4.7,
        amenities: [
          "Rainforest Tree Canopy Walks",
          "Private Waterfall Pools",
          "Eco-Wellness Spa",
          "Organic Chocolate Workshops",
          "Guided Night Jungle Safaris",
          "Zip-lining Tours",
          "Yoga & Meditation Deck"
        ]
      },
      {
        id: "maldives-azure",
        name: "Maldives Azure Overwater Retreat",
        tagline: "Turquoise Waters & Private Lagoons",
        location: "Male Atoll, Maldives",
        description: "Experience the ultimate in tropical luxury. Maldives Azure Overwater Retreat features iconic glass-bottom villas suspended over a crystal-clear lagoon. Enjoy direct marine-life viewing from your bedroom, private waterslide decks, private dining on sandbanks, and underwater spa treatments. A paradise engineered for absolute romance and serenity.",
        image: "/images/resort_maldives.png",
        roomImage: "/images/room_maldives.png",
        pricePerNight: 55000,
        rating: 4.9,
        amenities: [
          "Glass-Bottom Lagoon Villas",
          "Private Waterslides",
          "Underwater Luxury Spa",
          "Sandbank Private Dinners",
          "Manta Ray Snorkeling",
          "24/7 Island Host",
          "Maldivian Fine Dining"
        ]
      },
      {
        id: "kyoto-bamboo",
        name: "Kyoto Bamboo Forest Ryokan",
        tagline: "Zen Serenity & Ancient Traditions",
        location: "Arashiyama, Kyoto, Japan",
        description: "Step back in time to a sanctuary of absolute mindfulness and peace. Kyoto Bamboo Forest Ryokan blends traditional Japanese design with ultra-modern luxury. Soak in private outdoor hot spring onsens, stroll through Zen rock gardens, and experience a multi-course Kaiseki dinner prepared by a master chef. A meditative retreat surrounded by whispering bamboo.",
        image: "/images/resort_kyoto.png",
        roomImage: "/images/room_kyoto.png",
        pricePerNight: 38000,
        rating: 4.8,
        amenities: [
          "Private Hot Spring Onsens",
          "Kaiseki Fine Dining",
          "Zen Rock Gardens",
          "Tea Ceremony Pavilions",
          "Arashiyama Bamboo Hikes",
          "Mindfulness Meditation",
          "Traditional Kimono Hosts"
        ]
      }
    ];

    for (const r of seedResorts) {
      await dbRun("INSERT INTO resorts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
        r.id, r.name, r.tagline, r.location, r.description, r.image, r.roomImage, r.pricePerNight, r.rating, JSON.stringify(r.amenities)
      ]);
    }

    // Seed Rooms
    const seedRooms = [
      // Serenity
      { id: "tropical-deluxe", resortId: "naaz-serenity", name: "Deluxe Oceanfront Suite", price: 28000, maxGuests: 2, available: 6, description: "Elegant suites featuring local teak wood, outdoor rain shower, and a private terrace with direct beach access." },
      { id: "tropical-villa", resortId: "naaz-serenity", name: "Naaz Sanctuary Pool Villa", price: 45000, maxGuests: 3, available: 4, description: "Ultra-private villa featuring a private 10-meter infinity pool, open-air living pavilion, and round-the-clock butler service." },
      { id: "tropical-presidential", resortId: "naaz-serenity", name: "Presidential Water Estate", price: 85000, maxGuests: 6, available: 2, description: "Suspended over the azure waters with three master bedrooms, glass-bottom floors, private chef, and yacht docking." },
      // Zermatt
      { id: "alpine-cozy", resortId: "whispering-pines", name: "Matterhorn View Chalet Room", price: 35000, maxGuests: 2, available: 5, description: "Rustic elegance featuring exposed beams, a local stone fireplace, and floor-to-ceiling Matterhorn vistas." },
      { id: "alpine-suite", resortId: "whispering-pines", name: "Luxe Alpine Fireside Suite", price: 58000, maxGuests: 4, available: 3, description: "Spacious master bedroom, secondary loft bedroom, private balcony hot tub, and complimentary evening champagne." },
      { id: "alpine-penthouse", resortId: "whispering-pines", name: "Summit Peak Grand Chalet", price: 105000, maxGuests: 8, available: 1, description: "A standalone double-story chalet with 4 en-suite bedrooms, private sauna, game room, and dedicated ski guide." },
      // Santorini
      { id: "caldera-cave", resortId: "santorini-caldera", name: "Traditional Caldera Cave Suite", price: 48000, maxGuests: 2, available: 5, description: "Beautifully restored cave suite featuring whitewashed stone walls, a heated indoor-outdoor plunge pool, and a private terrace overlooking the Aegean Sea." },
      { id: "caldera-grand", resortId: "santorini-caldera", name: "Grand Sunset Caldera Suite", price: 78000, maxGuests: 4, available: 3, description: "Spacious suite with high arched ceilings, outdoor jacuzzi, panoramic sunset deck, private dining area, and dedicated guest host." },
      { id: "caldera-imperial", resortId: "santorini-caldera", name: "Imperial Yachting Villa", price: 135000, maxGuests: 6, available: 1, description: "The pinnacle of Aegean luxury. A multi-level villa with private infinity pool, direct cliffside path access, butler service, private chef, and daily luxury yacht excursions." },
      // Rainforest
      { id: "forest-canopy", resortId: "emerald-forest", name: "Jungle Canopy Treehouse", price: 24000, maxGuests: 2, available: 7, description: "Elevated bamboo and teak cabin with a private balcony jacuzzi, hammock, and spectacular jungle canopy views." },
      { id: "forest-villa", resortId: "emerald-forest", name: "Emerald Eco-Villa Suite", price: 38000, maxGuests: 4, available: 4, description: "Spacious glass-walled villa featuring natural rock bathrooms, a fully open living room, and a private plunge pool." },
      { id: "forest-sanctuary", resortId: "emerald-forest", name: "Monarch Treehouse Estate", price: 68000, maxGuests: 6, available: 2, description: "A three-level luxury treehouse estate suspended 40 feet in the air with panoramic views of the ocean and rainforest." },
      // Maldives
      { id: "maldives-villa", resortId: "maldives-azure", name: "Sunset Lagoon Overwater Villa", price: 55000, maxGuests: 2, available: 4, description: "Suspended over turquoise waters with a private deck, slide straight into the ocean, glass floor panel, and outdoor hammock." },
      { id: "maldives-ocean-suite", resortId: "maldives-azure", name: "Ocean Horizon Infinity Suite", price: 85000, maxGuests: 4, available: 2, description: "Spacious overwater suite with a private 8-meter infinity pool, outdoor living pavilion, and direct ocean ladder." },
      { id: "maldives-presidential", resortId: "maldives-azure", name: "Azure Palace Water Mansion", price: 160000, maxGuests: 6, available: 1, description: "The pinnacle of luxury mansion with 3 en-suite bedrooms, private gym, infinity pool, waterslides, private boat dock, and personal butler." },
      // Kyoto
      { id: "kyoto-tatami", resortId: "kyoto-bamboo", name: "Traditional Tatami Garden Room", price: 38000, maxGuests: 2, available: 5, description: "Elegant room featuring premium straw tatami mats, custom futon bedding, private outdoor wooden hot spring bath, and Zen garden views." },
      { id: "kyoto-bamboo-suite", resortId: "kyoto-bamboo", name: "Arashiyama Bamboo Forest Suite", price: 62000, maxGuests: 4, available: 3, description: "Spacious suite with sliding washi paper screens, large stone hot spring onsen, private tea room, and sweeping views of Arashiyama bamboo forest." },
      { id: "kyoto-imperial", resortId: "kyoto-bamboo", name: "Emperor Zen Sanctuary", price: 110000, maxGuests: 6, available: 1, description: "Standalone double-level ryokan estate with private open-air onsens, private tea ceremony host, dedicated Kaiseki chef, and authentic Japanese calligraphy library." }
    ];

    for (const rm of seedRooms) {
      await dbRun("INSERT INTO rooms VALUES (?, ?, ?, ?, ?, ?, ?)", [
        rm.id, rm.resortId, rm.name, rm.price, rm.maxGuests, rm.available, rm.description
      ]);
    }

    // Seed Reviews
    const seedReviews = [
      { id: "rev-1", resortId: "naaz-serenity", author: "Sophia Chen", rating: 5, date: "2026-05-12", title: "Heaven on Earth!", text: "The floating breakfast and the spa treatment were otherworldly. The staff knew my name from day one. Truly an incredible luxury experience!" },
      { id: "rev-2", resortId: "naaz-serenity", author: "Marcus Vance", rating: 5, date: "2026-05-28", title: "Perfect Honeymoon", text: "We booked the Pool Villa. Waking up to the ocean breeze and diving straight into our private pool was spectacular. Will definitely return." },
      { id: "rev-3", resortId: "naaz-serenity", author: "Elena Rostova", rating: 4, date: "2026-06-02", title: "Stunning Views and Service", text: "Outstanding service. The food was delicious. Minor delay at check-in but they compensated with complimentary spa vouchers. Highly recommended." },
      { id: "rev-4", resortId: "whispering-pines", author: "Liam Henderson", rating: 5, date: "2026-04-18", title: "Unmatched Luxury in the Snow", text: "Soaking in the steaming outdoor thermal pool while snow fell around us was magical. The Matterhorn views from the bedroom are etched in my mind forever." },
      { id: "rev-5", resortId: "whispering-pines", author: "Chloe Dubois", rating: 5, date: "2026-05-01", title: "World Class Dining and Skiing", text: "The Michelin restaurant at the chalet is worth a visit on its own. Skiing directly up to the lodge doors at the end of the day is incredibly convenient." },
      { id: "rev-6", resortId: "santorini-caldera", author: "Yanis Pappas", rating: 5, date: "2026-04-12", title: "Pure Magic!", text: "Watching the sunset from our private plunge pool was an experience we will cherish forever. The Cycladic hospitality was warm and flawless." },
      { id: "rev-7", resortId: "santorini-caldera", author: "Sarah Jenkins", rating: 5, date: "2026-05-18", title: "Stunning Views", text: "The breakfast delivered to our cave terrace each morning was incredible. Impeccable service, beautiful design, and absolute privacy." },
      { id: "rev-8", resortId: "emerald-forest", author: "Nils Sjöberg", rating: 5, date: "2026-05-20", title: "Pure Life (Pura Vida)!", text: "An unforgettable experience. The treehouses are beautifully designed. The outdoor shower is a dream, and we saw monkeys right outside our window!" },
      { id: "rev-9", resortId: "emerald-forest", author: "Emma Watson", rating: 4, date: "2026-06-01", title: "Stunning Nature & Great Vibe", text: "The night safari was incredible. The resort does a great job blending luxury with sustainability. The climb to the treehouses is steep, but the view is worth it." },
      // Maldives
      { id: "rev-10", resortId: "maldives-azure", author: "Elena Rostova", rating: 5, date: "2026-05-10", title: "Absolute Heaven!", text: "Sliding straight into the lagoon from our bedroom deck was incredible. The underwater spa was mesmerizing. Worth every single rupee!" },
      { id: "rev-11", resortId: "maldives-azure", author: "Aleksei Voronov", rating: 5, date: "2026-06-03", title: "Exceptional Romance", text: "Unparalleled privacy. The sandbank dinner under the stars was the highlight of our honeymoon. The staff was incredibly thoughtful." },
      // Kyoto
      { id: "rev-12", resortId: "kyoto-bamboo", author: "Takashi Sato", rating: 5, date: "2026-04-20", title: "Flawless Zen Retreat", text: "The private onsen was incredibly relaxing, and the Kaiseki dinner was a work of art. A profound sense of peace." },
      { id: "rev-13", resortId: "kyoto-bamboo", author: "Charlotte Moreau", rating: 5, date: "2026-05-25", title: "A Cultural Dream", text: "The tea ceremony in the morning was beautiful. Service is unmatched—they anticipate your every need before you even speak. Exceptional." }
    ];

    for (const rv of seedReviews) {
      await dbRun("INSERT INTO reviews VALUES (?, ?, ?, ?, ?, ?, ?)", [
        rv.id, rv.resortId, rv.author, rv.rating, rv.date, rv.title, rv.text
      ]);
    }
    console.log("SQLite Seeding Completed!");
  }
}
