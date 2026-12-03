const express = require('express');
const router = express.Router();
const { trackVisit, getDashboardStats, getAnalyticsDetails } = require('../controllers/dashboardController');

router.get('/stats', getDashboardStats);
router.get('/analytics-details', getAnalyticsDetails);
router.post('/visit', trackVisit);

module.exports = router;
