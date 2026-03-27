# 🌿 SmartWaste — Smart Waste Collection & E-Waste Disposal Platform

A full-stack web application for intelligent waste collection management in urban areas like Mumbai and Pune.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js + Express |
| **Database** | MongoDB (Mongoose ODM) |
| **Auth** | JWT (JSON Web Tokens) + bcryptjs |
| **File Upload** | Multer (local disk storage) |
| **Maps** | Leaflet.js + OpenStreetMap (free, no API key needed) |
| **Clustering** | Custom Haversine + Nearest Neighbor TSP algorithm |
| **Frontend** | Vanilla HTML/CSS/JS (no framework needed) |

---

## 📁 Project Structure

```
smartwaste/
├── backend/
│   ├── models/
│   │   ├── User.js           # User & Admin accounts
│   │   ├── WasteRequest.js   # Pickup requests with geolocation
│   │   ├── Cluster.js        # Grouped request clusters with routes
│   │   └── EWasteCenter.js   # Verified e-waste recycling centers
│   ├── routes/
│   │   ├── auth.js           # Register, login, profile
│   │   ├── requests.js       # Create/view/cancel pickup requests
│   │   ├── admin.js          # Admin dashboard, clustering, management
│   │   └── ewaste.js         # Find nearby e-waste centers
│   ├── middleware/
│   │   ├── auth.js           # JWT protect + adminOnly guards
│   │   └── upload.js         # Multer image upload config
│   ├── utils/
│   │   └── clustering.js     # Spatial clustering algorithm
│   ├── uploads/              # Uploaded photos (auto-created)
│   ├── server.js             # Main Express server
│   ├── .env                  # Environment variables
│   └── package.json
└── frontend/
    └── public/
        ├── index.html        # User-facing app (SPA)
        └── admin.html        # Admin dashboard (at /admin)
```

---

## 🚀 Setup & Installation

### Prerequisites
- **Node.js** v16+ 
- **MongoDB** (local or MongoDB Atlas)

### Step 1 — Install Dependencies
```bash
cd smartwaste/backend
npm install
```

### Step 2 — Configure Environment
Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/smartwaste
JWT_SECRET=your_super_secret_key_here_make_it_long
JWT_EXPIRE=7d
NODE_ENV=development
```

For MongoDB Atlas, replace MONGO_URI with your Atlas connection string.

### Step 3 — Start MongoDB
```bash
# Local MongoDB
mongod

# OR use MongoDB Atlas (cloud) - just set MONGO_URI in .env
```

### Step 4 — Start the Server
```bash
cd smartwaste/backend
npm start           # production
npm run dev         # development with auto-restart (requires nodemon)
```

Server starts at: **http://localhost:5000**

### Step 5 — Create Admin Account
```bash
curl -X POST http://localhost:5000/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@smartwaste.in","password":"admin123"}'
```
> This only works once. Subsequent calls are blocked.

### Step 6 — Seed E-Waste Centers (Optional Demo Data)
After logging in as admin, click **"Seed Demo Centers"** button in the Admin → E-Waste Centers panel.

---

## 🌐 Access URLs

| URL | Description |
|---|---|
| `http://localhost:5000/` | User-facing app |
| `http://localhost:5000/admin` | Admin login & dashboard |
| `http://localhost:5000/api/...` | REST API endpoints |

---

## 🔑 API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | Public | Create user account |
| POST | `/login` | Public | Login & get JWT |
| GET | `/me` | User | Get current user |
| PUT | `/profile` | User | Update profile |

### User Requests (`/api/requests`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | User | Submit pickup request (with photos) |
| GET | `/my` | User | Get own requests |
| GET | `/:id` | User | Get request details |
| DELETE | `/:id` | User | Cancel pending request |

### E-Waste Centers (`/api/ewaste`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/nearby?lat=&lng=&radius=` | User | Find nearby centers |
| GET | `/all` | Public | Get all centers |

### Admin (`/api/admin`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/setup` | Public (once) | Create first admin |
| POST | `/login` | Public | Admin login |
| GET | `/dashboard` | Admin | Stats & overview |
| GET | `/requests` | Admin | All requests (filterable) |
| PUT | `/requests/:id` | Admin | Update request status |
| POST | `/cluster` | Admin | Auto-cluster pending requests |
| GET | `/clusters` | Admin | Get all clusters |
| PUT | `/clusters/:id` | Admin | Update cluster (assign truck, dispatch) |
| POST | `/ewaste` | Admin | Add e-waste center |
| POST | `/seed-ewaste` | Admin | Seed demo centers |
| GET | `/users` | Admin | All registered users |

---

## 🧠 Clustering Algorithm

The system uses a custom spatial clustering algorithm in `backend/utils/clustering.js`:

1. **Haversine Distance** — Calculates real-world distance between GPS coordinates
2. **Radius Clustering** — Groups requests within 1km of each other (configurable via `CLUSTER_RADIUS_METERS`)
3. **Nearest Neighbor TSP** — Orders stops in each cluster for minimum travel distance
4. **Route Metrics** — Calculates total distance (km), estimated time (min), and cost (₹)

When admin clicks "Auto-Cluster":
- All `pending` requests are fetched
- Grouped into clusters by proximity  
- Each cluster gets an optimized waypoint order
- Requests are updated to `assigned` status
- Cluster records are saved with route data

---

## 🎯 Features

### User Features
- ✅ Register / Login with JWT auth
- ✅ Submit pickup requests with location (GPS detect or map click)
- ✅ Upload up to 5 photos of waste
- ✅ View request status with visual progress tracker
- ✅ Cancel pending requests
- ✅ Find nearest e-waste centers with distance & routing
- ✅ Route visualization on interactive map
- ✅ Estimated travel time & cost to e-waste center

### Admin Features
- ✅ Secure admin-only login at `/admin`
- ✅ Dashboard with live stats
- ✅ View all requests with filters (status, type)
- ✅ Update request status, priority, assign drivers
- ✅ **Auto-cluster** pending requests by area
- ✅ View optimized collection routes per cluster
- ✅ Assign trucks & drivers to clusters
- ✅ Mark clusters as dispatched → completed
- ✅ Live map showing all requests with status colors + cluster routes
- ✅ Manage e-waste centers (add, seed demo data)
- ✅ View registered users

---

## 🗺️ Maps

The app uses **Leaflet.js + OpenStreetMap** — completely free, no API key required.

For **turn-by-turn routing**, you can integrate:
- **OSRM** (free, open-source): `http://router.project-osrm.org/`
- **OpenRouteService** (free tier): Get API key at openrouteservice.org
- **Google Maps Directions API** (paid): Replace the route display logic in frontend

---

## 📱 Deployment

### Deploy to Railway / Render / DigitalOcean

1. Set environment variables in your hosting platform
2. Use MongoDB Atlas for database (free tier available)
3. The server serves frontend static files automatically

### Docker (Optional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./backend/
RUN cd backend && npm install --production
COPY . .
EXPOSE 5000
CMD ["node", "backend/server.js"]
```

---

## ⚙️ Customization

- **Cluster radius**: Change `CLUSTER_RADIUS_METERS` in `utils/clustering.js`
- **Max file size**: Change in `middleware/upload.js`  
- **City default**: Change map default coordinates in `index.html` and `admin.html`
- **E-waste center locations**: Edit the seed data in `routes/admin.js`
