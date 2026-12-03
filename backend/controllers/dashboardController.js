const SiteContent = require('../models/SiteContent');
const Gallery = require('../models/Gallery');
const Notice = require('../models/Notice');
const Tender = require('../models/Tender');
const Document = require('../models/Document');
const Staff = require('../models/Staff');

const PUBLIC_PAGES_COUNT = 12;

let cachedGaClient = null;
let cachedGaConfigKey = '';

function getGoogleAnalyticsClient() {
  const propertyId = (process.env.GA_PROPERTY_ID || '').trim();
  const clientEmail = (process.env.GA_CLIENT_EMAIL || '').trim();
  const rawPrivateKey = (process.env.GA_PRIVATE_KEY || '').trim();

  if (!propertyId || !clientEmail || !rawPrivateKey) {
    return null;
  }

  const configKey = `${propertyId}|${clientEmail}|${rawPrivateKey.length}`;
  if (cachedGaClient && cachedGaConfigKey === configKey) {
    return { client: cachedGaClient, propertyId };
  }

  const { BetaAnalyticsDataClient } = require('@google-analytics/data');
  const privateKey = rawPrivateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');

  cachedGaClient = new BetaAnalyticsDataClient({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey
    }
  });
  cachedGaConfigKey = configKey;

  return { client: cachedGaClient, propertyId };
}

async function fetchGoogleAnalyticsMetrics() {
  try {
    const ga = getGoogleAnalyticsClient();
    if (!ga) {
      return { configured: false, connected: false };
    }

    const startDate = (process.env.GA_START_DATE || '2026-12-03').trim();
    const property = `properties/${ga.propertyId}`;

    const [reportRes, todayRes, realtimeRes] = await Promise.all([
      ga.client.runReport({
        property,
        dateRanges: [{ startDate, endDate: 'today' }],
        metrics: [
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'totalUsers' }
        ]
      }),
      ga.client.runReport({
        property,
        dateRanges: [{ startDate: 'today', endDate: 'today' }],
        metrics: [
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'totalUsers' }
        ]
      }).catch(() => null),
      ga.client.runRealtimeReport({
        property,
        metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }]
      }).catch(() => null)
    ]);

    const reportRow = reportRes?.[0]?.rows?.[0]?.metricValues || [];
    const todayRow = todayRes?.[0]?.rows?.[0]?.metricValues || [];
    const realtimeRow = realtimeRes?.[0]?.rows?.[0]?.metricValues || [];

    const reportSessions = parseInt(reportRow[0]?.value || '0', 10) || 0;
    const reportViews = parseInt(reportRow[1]?.value || '0', 10) || 0;
    const totalUsers = parseInt(reportRow[2]?.value || '0', 10) || 0;
    const reportTodayVisits = parseInt(todayRow[0]?.value || '0', 10) || 0;
    const reportTodayViews = parseInt(todayRow[1]?.value || '0', 10) || 0;
    const activeNow = parseInt(realtimeRow[0]?.value || '0', 10) || 0;
    const realtimeViews = parseInt(realtimeRow[1]?.value || '0', 10) || 0;

    return {
      configured: true,
      connected: true,
      sessions: reportSessions > 0 ? reportSessions : activeNow,
      pageViews: reportViews > 0 ? reportViews : realtimeViews,
      totalUsers: totalUsers > 0 ? totalUsers : activeNow,
      todayVisits: reportTodayVisits > 0 ? reportTodayVisits : activeNow,
      todayPageViews: reportTodayViews > 0 ? reportTodayViews : realtimeViews,
      activeNow
    };
  } catch (error) {
    console.error('GA4 fetch error:', error.message);
    return {
      configured: true,
      connected: false,
      error: error.message
    };
  }
}

const getAnalyticsDetails = async (req, res) => {
  try {
    const content = await SiteContent.findOne().lean();
    const ga = getGoogleAnalyticsClient();

    if (!ga) {
      return res.status(200).json({
        success: true,
        gaConnected: false,
        summary: {
          totalVisits: content?.totalVisits || 0,
          todayVisits: 0,
          liveNow: 0,
          totalUsers: 0,
          newUsers: 0,
          pageViews: 0,
          todayPageViews: 0,
          avgSessionDuration: 0
        },
        locations: [],
        liveLocations: [],
        devices: [],
        platforms: [],
        topPages: [],
        trafficSources: []
      });
    }

    const startDate = (process.env.GA_START_DATE || '2026-12-03').trim();
    const property = `properties/${ga.propertyId}`;
    const dateRanges = [{ startDate, endDate: 'today' }];

    const [
      totalRes,
      todayRes,
      realtimeRes,
      realtimeLocationsRes,
      realtimeDevicesRes,
      realtimePagesRes,
      realtimePlatformRes,
      locationsRes,
      devicesRes,
      platformsRes,
      topPagesRes,
      sourcesRes
    ] = await Promise.all([
      ga.client.runReport({
        property,
        dateRanges,
        metrics: [
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'totalUsers' },
          { name: 'newUsers' },
          { name: 'averageSessionDuration' }
        ]
      }),
      ga.client.runReport({
        property,
        dateRanges: [{ startDate: 'today', endDate: 'today' }],
        metrics: [
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'totalUsers' }
        ]
      }).catch(() => null),
      ga.client.runRealtimeReport({
        property,
        metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }]
      }).catch(() => null),
      ga.client.runRealtimeReport({
        property,
        dimensions: [{ name: 'city' }, { name: 'country' }],
        metrics: [{ name: 'activeUsers' }],
        limit: 10
      }).catch(() => null),
      ga.client.runRealtimeReport({
        property,
        dimensions: [{ name: 'deviceCategory' }],
        metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
        limit: 5
      }).catch(() => null),
      ga.client.runRealtimeReport({
        property,
        dimensions: [{ name: 'unifiedScreenName' }],
        metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
        limit: 8
      }).catch(() => null),
      ga.client.runRealtimeReport({
        property,
        dimensions: [{ name: 'platform' }],
        metrics: [{ name: 'activeUsers' }],
        limit: 5
      }).catch(() => null),
      ga.client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: 'city' }, { name: 'country' }],
        metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 10
      }).catch(() => null),
      ga.client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: 'deviceCategory' }],
        metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 5
      }).catch(() => null),
      ga.client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: 'operatingSystem' }, { name: 'browser' }],
        metrics: [{ name: 'sessions' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 8
      }).catch(() => null),
      ga.client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }],
        metrics: [{ name: 'screenPageViews' }, { name: 'totalUsers' }],
        orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
        limit: 8
      }).catch(() => null),
      ga.client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: 'sessionDefaultChannelGroup' }],
        metrics: [{ name: 'sessions' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 6
      }).catch(() => null)
    ]);

    const totalRow = totalRes?.[0]?.rows?.[0]?.metricValues || [];
    const todayRow = todayRes?.[0]?.rows?.[0]?.metricValues || [];
    const realtimeRow = realtimeRes?.[0]?.rows?.[0]?.metricValues || [];

    const parseRows = (report, mapFn) => (report?.[0]?.rows || []).map(mapFn);

    const locations = parseRows(locationsRes, (r) => ({
      city: r.dimensionValues?.[0]?.value || '(not set)',
      country: r.dimensionValues?.[1]?.value || '(not set)',
      sessions: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0,
      users: parseInt(r.metricValues?.[1]?.value || '0', 10) || 0
    }));

    const liveLocations = parseRows(realtimeLocationsRes, (r) => ({
      city: r.dimensionValues?.[0]?.value || '(not set)',
      country: r.dimensionValues?.[1]?.value || '(not set)',
      activeUsers: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0
    }));

    const reportDevices = parseRows(devicesRes, (r) => ({
      device: r.dimensionValues?.[0]?.value || 'unknown',
      sessions: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0,
      users: parseInt(r.metricValues?.[1]?.value || '0', 10) || 0
    }));

    const liveDevices = parseRows(realtimeDevicesRes, (r) => ({
      device: r.dimensionValues?.[0]?.value || 'unknown',
      sessions: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0,
      users: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0
    }));

    const devices = reportDevices.length > 0 ? reportDevices : liveDevices;

    const mergedLocations =
      locations.length > 0
        ? locations
        : liveLocations.map((l) => ({
            city: l.city,
            country: l.country,
            sessions: l.activeUsers,
            users: l.activeUsers
          }));

    const reportPlatforms = parseRows(platformsRes, (r) => ({
      os: r.dimensionValues?.[0]?.value || 'Unknown',
      browser: r.dimensionValues?.[1]?.value || 'Unknown',
      sessions: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0
    }));

    const livePlatforms = parseRows(realtimePlatformRes, (r) => ({
      os: (r.dimensionValues?.[0]?.value || 'web').toUpperCase(),
      browser: 'Live Browser',
      sessions: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0
    }));

    const platforms = reportPlatforms.length > 0 ? reportPlatforms : livePlatforms;

    const reportTopPages = parseRows(topPagesRes, (r) => ({
      path: r.dimensionValues?.[0]?.value || '/',
      title: r.dimensionValues?.[1]?.value || 'Page',
      views: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0,
      users: parseInt(r.metricValues?.[1]?.value || '0', 10) || 0
    }));

    const livePages = parseRows(realtimePagesRes, (r) => ({
      path: r.dimensionValues?.[0]?.value || 'Page',
      title: r.dimensionValues?.[0]?.value || 'Page',
      views: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0,
      users: parseInt(r.metricValues?.[1]?.value || '0', 10) || 0
    }));

    const topPages = reportTopPages.length > 0 ? reportTopPages : livePages;

    const trafficSources = parseRows(sourcesRes, (r) => ({
      channel: r.dimensionValues?.[0]?.value || 'Direct',
      sessions: parseInt(r.metricValues?.[0]?.value || '0', 10) || 0
    }));

    const liveNow = parseInt(realtimeRow[0]?.value || '0', 10) || 0;
    const realtimeViews = parseInt(realtimeRow[1]?.value || '0', 10) || 0;
    const reportSessions = parseInt(totalRow[0]?.value || '0', 10) || 0;
    const reportPageViews = parseInt(totalRow[1]?.value || '0', 10) || 0;
    const reportTotalUsers = parseInt(totalRow[2]?.value || '0', 10) || 0;
    const reportTodayVisits = parseInt(todayRow[0]?.value || '0', 10) || 0;
    const reportTodayViews = parseInt(todayRow[1]?.value || '0', 10) || 0;
    const reportTodayUsers = parseInt(todayRow[2]?.value || '0', 10) || 0;

    res.status(200).json({
      success: true,
      gaConnected: true,
      startDate,
      summary: {
        totalVisits: reportSessions > 0 ? reportSessions : Math.max(liveNow, content?.totalVisits || 0),
        pageViews: reportPageViews > 0 ? reportPageViews : realtimeViews,
        totalUsers: reportTotalUsers > 0 ? reportTotalUsers : liveNow,
        newUsers: parseInt(totalRow[3]?.value || '0', 10) || 0,
        avgSessionDuration: Math.round(parseFloat(totalRow[4]?.value || '0') || 0),
        todayVisits: reportTodayVisits > 0 ? reportTodayVisits : liveNow,
        todayPageViews: reportTodayViews > 0 ? reportTodayViews : realtimeViews,
        todayUsers: reportTodayUsers > 0 ? reportTodayUsers : liveNow,
        liveNow,
        localCounter: content?.totalVisits || 0
      },
      locations: mergedLocations,
      liveLocations,
      devices,
      platforms,
      topPages,
      trafficSources
    });
  } catch (error) {
    console.error('GA4 details error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

const trackVisit = async (req, res) => {
  try {
    let content = await SiteContent.findOneAndUpdate(
      {},
      { $inc: { totalVisits: 1 } },
      { new: true }
    );

    if (!content) {
      content = new SiteContent({
        phone: '06432 299 927',
        email: 'principal.pjmc@gmail.com',
        noticeTicker: 'Welcome to Phulo Jhano Medical College.',
        totalVisits: 1
      });
      await content.save();
    }

    res.status(200).json({ success: true, totalVisits: content.totalVisits || 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const [
      content,
      galleryImages,
      galleryVideos,
      activeNotices,
      tendersCount,
      documentsCount,
      staffCount,
      recentNotices,
      recentDocuments,
      recentGallery,
      recentTenders,
      recentStaff,
      gaStats
    ] = await Promise.all([
      SiteContent.findOne().lean(),
      Gallery.countDocuments({ type: 'photo' }),
      Gallery.countDocuments({ type: 'video' }),
      Notice.countDocuments(),
      Tender.countDocuments(),
      Document.countDocuments(),
      Staff.countDocuments(),
      Notice.find().sort({ createdAt: -1 }).limit(3).lean(),
      Document.find().sort({ createdAt: -1 }).limit(3).lean(),
      Gallery.find().sort({ createdAt: -1 }).limit(3).lean(),
      Tender.find().sort({ createdAt: -1 }).limit(3).lean(),
      Staff.find().sort({ createdAt: -1 }).limit(3).lean(),
      fetchGoogleAnalyticsMetrics()
    ]);

    const activities = [];

    if (content?.updatedAt) {
      activities.push({
        id: `content-${content._id}`,
        title: 'Updated Global Site Content / Notice Ticker',
        type: 'Site Content',
        timestamp: content.updatedAt
      });
    }

    recentNotices.forEach((n) => {
      activities.push({
        id: `notice-${n._id}`,
        title: `Notice published: ${n.title}`,
        type: n.category || 'Notice',
        timestamp: n.createdAt || n.date
      });
    });

    recentDocuments.forEach((d) => {
      const catLabel = (d.category || 'Document').replace('_', ' ');
      activities.push({
        id: `doc-${d._id}`,
        title: `Document uploaded (${catLabel}): ${d.title}`,
        type: 'Document',
        timestamp: d.createdAt
      });
    });

    recentGallery.forEach((g) => {
      const titleSuffix = g.title && g.title.trim() ? `: ${g.title.trim()}` : '';
      activities.push({
        id: `gallery-${g._id}`,
        title: `Added ${g.type === 'video' ? 'video' : 'photo'} to Gallery${titleSuffix}`,
        type: 'Gallery',
        timestamp: g.createdAt
      });
    });

    recentTenders.forEach((t) => {
      activities.push({
        id: `tender-${t._id}`,
        title: `Tender published: ${t.name}`,
        type: 'Tender',
        timestamp: t.createdAt
      });
    });

    recentStaff.forEach((s) => {
      activities.push({
        id: `staff-${s._id}`,
        title: `Staff record added: ${s.name}${s.department ? ` (${s.department})` : ''}`,
        type: 'Staff',
        timestamp: s.createdAt
      });
    });

    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const totalVisits = gaStats.connected
      ? gaStats.sessions
      : (content?.totalVisits || 0);

    res.status(200).json({
      success: true,
      stats: {
        totalVisits,
        todayVisits: gaStats.connected ? gaStats.todayVisits : null,
        pageViews: gaStats.connected ? gaStats.pageViews : null,
        activeNow: gaStats.connected ? gaStats.activeNow : null,
        gaConfigured: gaStats.configured,
        gaConnected: gaStats.connected,
        gaError: gaStats.error || null,
        galleryImages,
        galleryVideos,
        activeNotices,
        tendersCount,
        documentsCount,
        staffCount,
        pagesCount: PUBLIC_PAGES_COUNT
      },
      recentActivity: activities.slice(0, 6)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  trackVisit,
  getDashboardStats,
  getAnalyticsDetails
};
