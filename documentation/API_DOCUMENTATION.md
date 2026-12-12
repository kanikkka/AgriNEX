# AgriNEX REST API Documentation (`/api/v1`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service health & timestamp check |
| `POST` | `/api/v1/auth/register` | Public | Register Farmer / FPO / Transporter / Warehouse user |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user & issue HMAC-SHA256 JWT token |
| `GET` | `/api/v1/auth/me` | Bearer | Get authenticated user profile & active crops |
| `PUT` | `/api/v1/profile` | Bearer | Update location, language (`en`/`hi`/`pa`), theme (`light`/`dark`), low-bandwidth mode |
| `POST` | `/api/v1/profile/password` | Bearer | Change account password |
| `POST` | `/api/v1/profile/crops` | Bearer | Add crop & quintal quantity to user portfolio |
| `DELETE` | `/api/v1/profile/crops/{crop_id}` | Bearer | Remove crop from user portfolio |
| `GET` | `/api/v1/predictions` | Optional | Run 7–14 day LSTM + Attention price forecast (`crop`, `mandi_id`, `horizon_days`) |
| `GET` | `/api/v1/mandis` | Public | List Punjab APMC mandis & statutory fee norms |
| `GET` | `/api/v1/mandis/compare` | Public | Multi-mandi net-profit ranking after OSRM transport & APMC fees |
| `POST` | `/api/v1/transport/calculate` | Public | Calculate OSRM distance, diesel litres, labour/toll & net profit |
| `GET` | `/api/v1/transport/pools` | Public | List active shared tractor-trolley pools |
| `POST` | `/api/v1/transport/pools` | Bearer | Create a new shared tractor-trolley pool |
| `POST` | `/api/v1/transport/pools/{pool_id}/join` | Bearer | Reserve quintal capacity in an open transport pool |
| `POST` | `/api/v1/quality/assess` | Bearer | Upload grain image (`multipart/form-data`) + calibrated moisture reading for grading & dockage |
| `GET` | `/api/v1/quality/reports` | Bearer | Retrieve user's saved digital quality certificates |
| `GET` | `/api/v1/storage/facilities` | Public | Discover Punjab cold storages & warehouses with capacity/occupancy |
| `POST` | `/api/v1/storage/bookings` | Bearer | Submit a storage booking request |
| `GET` | `/api/v1/storage/bookings` | Bearer | List user's storage booking requests |
| `GET` | `/api/v1/external/intel` | Public | Weather, NASA FIRMS fire hotspots, Punjab diesel benchmark & MSP schedule |
| `GET` | `/api/v1/dashboard` | Bearer | Personalized farm-to-mandi dashboard summary |
| `GET` | `/api/v1/search` | Public | Global search across crops, mandis, storage facilities & modules |
| `GET` | `/api/v1/notifications` | Bearer | List user notifications |
| `POST` | `/api/v1/notifications/{id}/read` | Bearer | Mark notification as read |
| `POST` | `/api/v1/assistant/chat` | Optional | Multilingual (`en`/`hi`/`pa`) farmer advisory chatbot |
| `POST` | `/api/v1/webhooks/whatsapp` | Webhook | Twilio WhatsApp bot webhook |
| `POST` | `/api/v1/webhooks/ivr` | Webhook | TwiML DTMF voice IVR webhook |
