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
│   ├── auth/                # Authentication module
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
