import express from 'express';
import * as CronsController from './controller.js';

const router = express.Router();

// Auth routes
router.get('/country_quantity_views_readers', CronsController.country_quantity_views_readers);
router.get('/reseller_quantity_views_readers', CronsController.reseller_quantity_views_readers);
router.get('/clients_quantity_views_readers', CronsController.clients_quantity_views_readers);
router.get('/cron_for_country_stats', CronsController.cron_for_country_stats);
router.get('/sales_quantity_views_readers', CronsController.sales_quantity_views_readers);
router.get('/get_readers_precent_limit_data', CronsController.get_readers_precent_limit_data);
router.get('/get_views_precent_limit_data', CronsController.get_views_precent_limit_data);

export default router;
