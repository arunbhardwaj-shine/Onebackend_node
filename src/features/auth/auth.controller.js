// auth/controller.js
import { asyncHandler ,validateFields, sendResponse, getClientMeta,} from '../../core/utils/shared.js';
import * as authService from './auth.service.js';


export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!validateFields({ email, password }, res)) return;

    const { ipAddress, userAgent } = await getClientMeta(req);
    const result = await authService.login(email, password, userAgent, ipAddress);
    sendResponse(res, 200, 'Login successful', result);
});

export const logout = asyncHandler(async (req, res) => {
    const { event_id, user_id, speed } = req.body || {};
    if (!validateFields({ event_id, user_id }, res)) return;

    const { ipAddress, userAgent } = await getClientMeta(req);
    const result = await authService.logout(event_id, user_id, speed, userAgent, ipAddress);
    sendResponse(res, 200, 'Logout successful', result);
});

export const logoutFromLive = asyncHandler(async (req, res) => {
    const { event_id, user_id } = req.body || {};
    if (!validateFields({ event_id, user_id }, res)) return;

    const result = await authService.logoutFromLive(event_id, user_id);
    sendResponse(res, 200, 'Live logout successful', result);
});

export const checkPasswordLink = asyncHandler(async (req, res) => {
    const { email, token, user_id, LangCode } = req.body || {};
    if (!validateFields({ email, token }, res)) return;

    const result = await authService.checkPasswordLink(email, token, user_id, LangCode);
    sendResponse(res, 200, 'Password link check complete', result);
});

export const changePassword = asyncHandler(async (req, res) => {
    const { email, password, token, user_id } = req.body || {};
    if (!validateFields({ email, password, token }, res)) return;

    const result = await authService.changePassword(email, password, token, user_id);
    sendResponse(res, 200, 'Password changed successfully', result);
});

export const oneClickLogin = asyncHandler(async (req, res) => {
    const { user_id } = req.body || {};
    if (!validateFields({ user_id }, res)) return;

    const { ipAddress, userAgent } = await getClientMeta(req);
    const result = await authService.oneClickLogin(user_id, userAgent, ipAddress);
    sendResponse(res, 200, 'One-click login successful', result);
});

export const register = asyncHandler(async (req, res) => {
    const { email, name, country, consent } = req.body || {};
    if (!validateFields({ email, name, country, consent }, res)) return;

    const { ipAddress, userAgent } = await getClientMeta(req);
    const result = await authService.register(email, name, country, consent, userAgent, ipAddress);
    sendResponse(res, 200, 'Registration successful', result);
});

export const getIp = asyncHandler(async (req, res) => {
    const { ipAddress, userAgent } = await getClientMeta(req,);
    sendResponse(res, 200, 'Ip fetched successfully', {
        ipAddress,
        userAgent
    });
});

export const storeLoginData = asyncHandler(async (req, res) => {
    const userId = req.body.user_id;
    const real_event_id = req.body.real_event_id;
    const { ipAddress, userAgent } = await getClientMeta(req);
    const speed = req.body.speed;

    const data = await authService.storeLoginDataFromLiveStreaming(userId, userAgent, speed, ipAddress, real_event_id);

    sendResponse(res, 200, 'Data retrieved successfully', {
        code: data.status,
        ...data
    });
});
export const storeFirebaseIdController = asyncHandler(async (req, res) => {
    const { user_id, firebase_id } = req.body;
    if (!user_id || !firebase_id) {
        return res.status(400).json({ error: 'user_id and firebase_id are required' });
    }
    const result = await authService.storeFirebaseId(user_id, firebase_id);
    sendResponse(res, 200, result.message);
});