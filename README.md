
# **Onesource Backend**

A **scalable Node.js backend** designed for managing authentication, events, highlights, user opinions, and tracking.  
Follows a **modular architecture** for better maintainability and scalability.

---

## **📂 Project Structure**

```
src/
│
├── config/                  # Configuration files
│   ├── aws.js
│   └── mongo.js
│
├── core/                    # Core utilities and middlewares
│   ├── extensions/          # Global extensions
│   │   ├── global.js
│   │   └── softDelete.js
│   ├── middlewares/         # Middleware functions
│   │   └── auth.js
│   └── utils/               # Helper utilities
│       ├── datetime.js
│       ├── eventTime.js
│       ├── helper.js
│       ├── mergeWhere.js
│       ├── request.js
│       └── shared.js
│
├── database/                # Database layer
│   ├── prisma/              # Prisma client
│   │   └── client.js
│   └── models/
│       ├── relational/      # SQL-based models
│       │   ├── auth.model.js
│       │   ├── event.model.js
│       │   ├── highlights.models.js
│       │   └── user.js
│       └── mongodb/         # MongoDB schemas
│           ├── Tracking.js
│           ├── EventRegistrationPageTracking.js
│           ├── PreviewVideoTracking.js
│           ├── SymposiumTracking.js
│           ├── UserPromotionalPageActivity.js
│           ├── VideoTracking.js
│           ├── Visiters.js
│           └── WfhTracking.js
│
├── features/                # Modular business logic
│   ├── auth/
│   │   ├── auth.controller.js
│   │   ├── auth.service.js
│   │   ├── auth.router.js
│   │   └── auth.validation.js
│   ├── events/
│   │   ├── events.controller.js
│   │   ├── events.service.js
│   │   ├── events.router.js
│   │   └── events.validation.js
│   ├── highlights/
│   │   ├── highlights.controller.js
│   │   ├── highlights.service.js
│   │   ├── highlights.router.js
│   │   ├── highlights.validation.js
│   │   └── symposium/
│   │       ├── symposium.controller.js
│   │       ├── symposium.service.js
│   │       ├── symposium.router.js
│   │       └── symposium.validation.js
│   ├── opinions/
│   │   ├── expert/
│   │   │   ├── expert.controller.js
│   │   │   ├── expert.service.js
│   │   │   ├── expert.router.js
│   │   │   └── expert.validation.js
│   │   └── your/
│   │       ├── your.controller.js
│   │       ├── your.service.js
│   │       ├── your.router.js
│   │       └── your.validation.js
│   ├── rnd/
│   │   ├── rnd.controller.js
│   │   ├── rnd.service.js
│   │   ├── rnd.router.js
│   │   └── rnd.validation.js
│   └── tracking/
│       ├── tracking.controller.js
│       ├── tracking.service.js
│       ├── tracking.router.js
│       ├── tracking.validation.js
│       └── promotion/
│           ├── promotion.controller.js
│           ├── promotion.service.js
│           ├── promotion.router.js
│           └── promotion.validation.js
│
├── prototypes/              # Custom JavaScript prototypes
│   └── BigInt.js
│
└── routes/                  # Combines feature routes
    └── index.js
```

---

## **✅ Naming Conventions**
- **Controllers** → `feature.controller.js` → Handles HTTP requests.
- **Services** → `feature.service.js` → Business logic.
- **Routers** → `feature.router.js` → Defines API endpoints.
- **Validations** → `feature.validation.js` → Request validation schema.
- **Models** → Relational: `singular.model.js`, MongoDB: `PascalCase.js`.

---

## **🚀 Features**
✔ Authentication (JWT-based)  
✔ Event Management  
✔ Highlights & Symposiums  
✔ Expert & User Opinions  
✔ Tracking & Analytics (MongoDB)  
✔ Promotion Page Tracking  
✔ R&D Module  

---

## **🛠️ Tech Stack**
- **Node.js** + **Express.js**
- **Prisma ORM** (MySQL/PostgreSQL)
- **MongoDB** (Mongoose models)
- **AWS SDK** (for S3 uploads)
- **Nodemon** (for development)

---

## **📦 Installation**
```bash
# Clone the repo
git clone <repo-url>
cd OnesourceBackend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Update database credentials, AWS keys, etc.
```

---

## **▶️ Run the Project**
```bash
# Development
npm run dev

# Production
npm start
```

---

## **📡 API Setup**
Combine feature routes in `routes/index.js`:
```javascript
const express = require('express');
const router = express.Router();

const authRouter = require('../features/auth/auth.router');
const eventsRouter = require('../features/events/events.router');
const trackingRouter = require('../features/tracking/tracking.router');

router.use('/auth', authRouter);
router.use('/events', eventsRouter);
router.use('/tracking', trackingRouter);

module.exports = router;
```

---

## **📌 Best Practices**
- Use **Service Layer** for all business logic.
- Validate input using `validation.js` files.
- Keep **controllers thin** (only handle requests/responses).
- Avoid hardcoded strings; use constants/config.
- Use **async/await** and centralized error handling.

---

## **✅ Future Enhancements**
- Add **Swagger API Docs**
- Implement caching with **Redis**
- Add **CI/CD pipeline** for deployment

---
