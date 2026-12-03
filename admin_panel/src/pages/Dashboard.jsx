import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import {
  Users,
  Image as ImageIcon,
  FileText,
  Bell,
  Building,
  FileSpreadsheet,
  Video,
  RefreshCw,
  Loader2,
  Activity,
  X,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  Clock,
  Eye,
  TrendingUp,
  MapPin,
  Share2
} from 'lucide-react';

function formatTimeAgo(dateInput) {
  if (!dateInput) return 'Recently';
  const diffMs = Date.now() - new Date(dateInput).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return new Date(dateInput).toLocaleDateString();
}

function formatDuration(seconds) {
  const secs = Number(seconds) || 0;
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}m ${rem}s`;
}

function getDeviceIcon(deviceName) {
  const d = (deviceName || '').toLowerCase();
  if (d === 'mobile') return <Smartphone size={16} className="text-blue-600" />;
  if (d === 'tablet') return <Tablet size={16} className="text-purple-600" />;
  return <Monitor size={16} className="text-teal-600" />;
}

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalVisits: 0,
    todayVisits: null,
    pageViews: null,
    activeNow: null,
    gaConfigured: false,
    gaConnected: false,
    gaError: null,
    galleryImages: 0,
    galleryVideos: 0,
    activeNotices: 0,
    tendersCount: 0,
    documentsCount: 0,
    staffCount: 0,
    pagesCount: 12
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Analytics Popup Modal State
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [analyticsDetails, setAnalyticsDetails] = useState(null);

  const loadDashboardData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await api.get('/dashboard/stats');
      if (res.data?.success) {
        setStats(res.data.stats);
        setRecentActivity(res.data.recentActivity || []);
      }
    } catch (error) {
      console.error('Failed to load dashboard stats', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchAnalyticsDetails = useCallback(async () => {
    setDetailsLoading(true);
    try {
      const res = await api.get('/dashboard/analytics-details');
      if (res.data?.success) {
        setAnalyticsDetails(res.data);
      }
    } catch (error) {
      console.error('Failed to load analytics details', error);
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  const openAnalyticsModal = () => {
    setShowAnalyticsModal(true);
    fetchAnalyticsDetails();
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/dashboard/stats')
      .then((res) => {
        if (!cancelled && res.data?.success) {
          setStats(res.data.stats);
          setRecentActivity(res.data.recentActivity || []);
        }
      })
      .catch((error) => {
        console.error('Failed to load dashboard stats', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const primaryCards = [
    {
      label: 'Total Visits',
      value: (stats.totalVisits ?? 0).toLocaleString(),
      subtext: stats.gaConnected
        ? `Today: ${(stats.todayVisits ?? 0).toLocaleString()} • Live: ${stats.activeNow ?? 0} • Click for report`
        : 'Click for detailed analytics report',
      icon: <Users size={24} className="text-blue-500" />,
      onClick: openAnalyticsModal
    },
    {
      label: 'Gallery Images',
      value: (stats.galleryImages ?? 0).toLocaleString(),
      subtext: 'Published photos',
      icon: <ImageIcon size={24} className="text-green-500" />,
      to: '/gallery/photos'
    },
    {
      label: 'Active Notices',
      value: (stats.activeNotices ?? 0).toLocaleString(),
      subtext: 'Published announcements',
      icon: <Bell size={24} className="text-amber-500" />,
      to: '/notices/announcements'
    },
    {
      label: 'Pages',
      value: (stats.pagesCount ?? 12).toLocaleString(),
      subtext: 'Public website pages',
      icon: <FileText size={24} className="text-purple-500" />,
      to: '/content'
    }
  ];

  const secondaryCards = [
    {
      label: 'Faculty & Staff',
      value: (stats.staffCount ?? 0).toLocaleString(),
      icon: <Building size={20} className="text-teal-600" />,
      to: '/department'
    },
    {
      label: 'Uploaded Documents',
      value: (stats.documentsCount ?? 0).toLocaleString(),
      icon: <FileSpreadsheet size={20} className="text-indigo-600" />,
      to: '/about/affiliation'
    },
    {
      label: 'Published Tenders',
      value: (stats.tendersCount ?? 0).toLocaleString(),
      icon: <FileText size={20} className="text-rose-600" />,
      to: '/notices/tenders'
    },
    stats.gaConnected
      ? {
          label: 'GA4 Page Views',
          value: (stats.pageViews ?? 0).toLocaleString(),
          icon: <Activity size={20} className="text-emerald-600" />,
          onClick: openAnalyticsModal
        }
      : {
          label: 'Gallery Videos',
          value: (stats.galleryVideos ?? 0).toLocaleString(),
          icon: <Video size={20} className="text-cyan-600" />,
          to: '/gallery/videos'
        }
  ];

  const summary = analyticsDetails?.summary || {};
  const totalDeviceSessions = (analyticsDetails?.devices || []).reduce(
    (sum, d) => sum + (d.sessions || 0),
    0
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-1">
            Live overview of Phulo Jhano Medical College portal statistics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!loading && stats.gaConnected && (
            <button
              type="button"
              onClick={openAnalyticsModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
              title="View detailed Google Analytics report"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              GA4 Connected ({stats.activeNow ?? 0} Live)
            </button>
          )}
          {!loading && !stats.gaConnected && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium"
              title={stats.gaError || 'Add GA_PROPERTY_ID, GA_CLIENT_EMAIL & GA_PRIVATE_KEY in backend/.env'}
            >
              GA4 API: {stats.gaConfigured ? 'Check Credentials' : 'Using Local Counter'}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadDashboardData(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card text-sm font-medium hover:bg-muted transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {primaryCards.map((stat) =>
          stat.onClick ? (
            <button
              key={stat.label}
              type="button"
              onClick={stat.onClick}
              className="text-left bg-card p-6 rounded-xl border border-border shadow-sm flex items-center gap-4 hover:border-primary/60 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                {stat.icon}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                  <span>{stat.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 font-semibold">
                    View Details
                  </span>
                </p>
                <h3 className="text-2xl font-bold mt-0.5">
                  {loading ? '...' : stat.value}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{stat.subtext}</p>
              </div>
            </button>
          ) : (
            <Link
              key={stat.label}
              to={stat.to}
              className="bg-card p-6 rounded-xl border border-border shadow-sm flex items-center gap-4 hover:border-primary/40 hover:shadow-md transition-all"
            >
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center shrink-0">
                {stat.icon}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <h3 className="text-2xl font-bold mt-0.5">
                  {loading ? '...' : stat.value}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{stat.subtext}</p>
              </div>
            </Link>
          )
        )}
      </div>

      {/* Additional Live Database Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {secondaryCards.map((item) =>
          item.onClick ? (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="text-left bg-card px-4 py-3.5 rounded-xl border border-border/80 flex items-center justify-between hover:border-primary/50 transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                <p className="text-lg font-bold mt-0.5">{loading ? '...' : item.value}</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                {item.icon}
              </div>
            </button>
          ) : (
            <Link
              key={item.label}
              to={item.to}
              className="bg-card px-4 py-3.5 rounded-xl border border-border/80 flex items-center justify-between hover:border-primary/40 transition-colors"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                <p className="text-lg font-bold mt-0.5">{loading ? '...' : item.value}</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                {item.icon}
              </div>
            </Link>
          )
        )}
      </div>

      {/* Live Recent Activity */}
      <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
        <h2 className="text-xl font-bold font-serif mb-4">Recent Activity</h2>
        {loading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 size={18} className="animate-spin" />
            <span>Loading recent activity...</span>
          </div>
        ) : recentActivity.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">No recent activity found.</p>
        ) : (
          <div className="space-y-4">
            {recentActivity.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 items-start pb-4 border-b border-border last:border-0 last:pb-0"
              >
                <div className="h-2.5 w-2.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-foreground break-words">
                    {item.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-muted font-medium">
                      {item.type}
                    </span>
                    <span>•</span>
                    <span>{formatTimeAgo(item.timestamp)}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detailed Visitor Analytics Popup Modal */}
      {showAnalyticsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
          onClick={() => setShowAnalyticsModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-primary via-teal-800 to-primary/95 text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <Activity size={20} />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold font-serif">
                    Website Visitor Analytics Report
                  </h2>
                  <p className="text-xs text-white/80">
                    {analyticsDetails?.gaConnected
                      ? `Live Google Analytics 4 Data (Since ${analyticsDetails.startDate})`
                      : 'Local Website Counter & Analytics'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchAnalyticsDetails}
                  disabled={detailsLoading}
                  className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer disabled:opacity-50"
                  title="Refresh Report"
                >
                  <RefreshCw size={18} className={detailsLoading ? 'animate-spin' : ''} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAnalyticsModal(false)}
                  className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 bg-gray-50/50">
              {detailsLoading && !analyticsDetails ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500 gap-3">
                  <Loader2 size={32} className="animate-spin text-primary" />
                  <p className="text-sm font-medium">Fetching live analytics from Google Analytics...</p>
                </div>
              ) : (
                <>
                  {/* Top Summary Grid: Live Now, Today's Visits, Total Visits, Page Views & Avg Duration */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs">
                      <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                        <span>Live Active Now</span>
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      </div>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {(summary.liveNow ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">Users on site right now</p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-xs">
                      <div className="flex items-center justify-between text-xs font-semibold text-blue-600">
                        <span>Today&apos;s Visits</span>
                        <TrendingUp size={15} />
                      </div>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {(summary.todayVisits ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Today Views: {(summary.todayPageViews ?? 0).toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
                      <div className="flex items-center justify-between text-xs font-semibold text-primary">
                        <span>Total Visits</span>
                        <Users size={15} />
                      </div>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {(summary.totalVisits ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Users: {(summary.totalUsers ?? 0).toLocaleString()} (New: {(summary.newUsers ?? 0).toLocaleString()})
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
                      <div className="flex items-center justify-between text-xs font-semibold text-purple-600">
                        <span>Total Page Views</span>
                        <Eye size={15} />
                      </div>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {(summary.pageViews ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1">
                        <Clock size={11} /> Avg Time: {formatDuration(summary.avgSessionDuration)}
                      </p>
                    </div>
                  </div>

                  {/* Live Locations Banner (when realtime visitors are active) */}
                  {(analyticsDetails?.liveLocations || []).length > 0 && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                      <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2 mb-2.5">
                        <MapPin size={16} className="text-emerald-600" />
                        <span>Live Active Visitors by Location (Right Now)</span>
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analyticsDetails.liveLocations.map((loc, idx) => (
                          <span
                            key={`${loc.city}-${loc.country}-${idx}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-emerald-200 text-xs font-medium text-gray-800 shadow-2xs"
                          >
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>
                              {loc.city !== '(not set)' ? `${loc.city}, ` : ''}
                              {loc.country}
                            </span>
                            <span className="font-bold text-emerald-700">({loc.activeUsers})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Locations & Devices Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Visitor Locations */}
                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
                      <h3 className="text-base font-bold font-serif text-gray-900 flex items-center gap-2 mb-4">
                        <Globe size={18} className="text-primary" />
                        <span>Visitor Locations (City &amp; Country)</span>
                      </h3>
                      {(analyticsDetails?.locations || []).length === 0 ? (
                        <p className="text-xs text-gray-500 py-6 text-center">
                          No location data recorded yet. Data appears as visitors browse the site.
                        </p>
                      ) : (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                          {analyticsDetails.locations.map((loc, i) => (
                            <div
                              key={`${loc.city}-${loc.country}-${i}`}
                              className="flex items-center justify-between text-sm py-2 px-3 rounded-lg bg-gray-50 border border-gray-100"
                            >
                              <div className="min-w-0">
                                {loc.city && loc.city !== '(not set)' ? (
                                  <>
                                    <p className="font-semibold text-gray-800 truncate">{loc.city}</p>
                                    <p className="text-xs text-gray-500">{loc.country}</p>
                                  </>
                                ) : (
                                  <>
                                    <p className="font-semibold text-gray-800 truncate">{loc.country}</p>
                                    <p className="text-xs text-gray-500">City pending GA4 GeoIP</p>
                                  </>
                                )}
                              </div>
                              <div className="text-right shrink-0 ml-3">
                                <p className="font-bold text-primary">{loc.sessions} visits</p>
                                <p className="text-[11px] text-gray-500">{loc.users} users</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Devices & OS/Browser */}
                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-5">
                      <div>
                        <h3 className="text-base font-bold font-serif text-gray-900 flex items-center gap-2 mb-4">
                          <Smartphone size={18} className="text-primary" />
                          <span>Devices Used</span>
                        </h3>
                        {(analyticsDetails?.devices || []).length === 0 ? (
                          <p className="text-xs text-gray-500 py-4 text-center">
                            No device data recorded yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {analyticsDetails.devices.map((dev) => {
                              const pct = totalDeviceSessions
                                ? Math.round((dev.sessions / totalDeviceSessions) * 100)
                                : 0;
                              return (
                                <div key={dev.device} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs font-semibold">
                                    <span className="flex items-center gap-2 capitalize text-gray-800">
                                      {getDeviceIcon(dev.device)}
                                      {dev.device}
                                    </span>
                                    <span className="text-gray-700">
                                      {dev.sessions} ({pct}%)
                                    </span>
                                  </div>
                                  <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-primary transition-all"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {(analyticsDetails?.platforms || []).length > 0 && (
                        <div className="pt-3 border-t border-gray-100">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
                            OS &amp; Browsers
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {analyticsDetails.platforms.map((p, i) => (
                              <span
                                key={`${p.os}-${p.browser}-${i}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200 text-xs text-gray-700"
                              >
                                <span className="font-medium">{p.os}</span>
                                <span className="text-gray-400">•</span>
                                <span>{p.browser}</span>
                                <span className="font-bold text-primary">({p.sessions})</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Top Pages & Traffic Channels */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Most Visited Pages */}
                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
                      <h3 className="text-base font-bold font-serif text-gray-900 flex items-center gap-2 mb-4">
                        <FileText size={18} className="text-primary" />
                        <span>Most Visited Pages</span>
                      </h3>
                      {(analyticsDetails?.topPages || []).length === 0 ? (
                        <p className="text-xs text-gray-500 py-4 text-center">
                          No page view data recorded yet.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                          {analyticsDetails.topPages.map((pg, idx) => (
                            <div
                              key={`${pg.path}-${idx}`}
                              className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-gray-50 border border-gray-100"
                            >
                              <span className="font-mono font-medium text-gray-800 truncate pr-3">
                                {pg.path}
                              </span>
                              <span className="font-bold text-primary shrink-0">
                                {pg.views} views
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Traffic Channels */}
                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
                      <h3 className="text-base font-bold font-serif text-gray-900 flex items-center gap-2 mb-4">
                        <Share2 size={18} className="text-primary" />
                        <span>Traffic Sources</span>
                      </h3>
                      {(analyticsDetails?.trafficSources || []).length === 0 ? (
                        <p className="text-xs text-gray-500 py-4 text-center">
                          Traffic source breakdown updates within 2–4 hours as Google Analytics processes new sessions. Live location, device &amp; page views are shown in real time.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {analyticsDetails.trafficSources.map((src) => (
                            <div
                              key={src.channel}
                              className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-gray-50 border border-gray-100"
                            >
                              <span className="font-semibold text-gray-800">{src.channel}</span>
                              <span className="font-bold text-primary">{src.sessions} visits</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
