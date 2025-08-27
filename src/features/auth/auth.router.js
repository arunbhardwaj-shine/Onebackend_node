// src/features/auth/auth.router.js
import { Router } from "express";
import * as AuthController from "./auth.controller.js";

const router = Router();

// Authentication routes
router.post("/login", AuthController.login);
router.post("/register", AuthController.register);
router.post("/logout", AuthController.logout);
router.post("/logout-from-live", AuthController.logoutFromLive);

// Password and login management
router.post("/one-click-login", AuthController.oneClickLogin);
router.post("/check-password-link", AuthController.checkPasswordLink);
router.post("/set-password", AuthController.changePassword);

// Utility routes
router.get("/get-ip", AuthController.getIp);
router.post("/store-login-data", AuthController.storeLoginData);
router.post("/store-firebase-id", AuthController.storeFirebaseIdController);

export default router;
