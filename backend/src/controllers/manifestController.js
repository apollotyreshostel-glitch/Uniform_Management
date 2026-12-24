import { AppSetting } from '../models/index.js';

/**
 * Public branding endpoint (safe to call on Login Page before authentication).
 */
export async function getPublicBranding(_req, res, next) {
  try {
    const doc = await AppSetting.findOne({ key: 'default' }).lean();
    return res.json({
      status: 'ok',
      data: {
        siteName: doc?.siteName || 'UniformVault — Store Management System',
        appName: doc?.appName || 'UniformVault',
        appSubtitle: doc?.appSubtitle || 'Store Management System',
        logoUrl: doc?.logoUrl || null,
        appIconUrl: doc?.appIconUrl || null,
        faviconUrl: doc?.faviconUrl || null,
        primaryColor: doc?.primaryColor || '#7c3aed',
        secondaryColor: doc?.secondaryColor || '#a78bfa',
        darkMode: Boolean(doc?.darkMode),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Dynamic PWA manifest served straight from MongoDB AppSetting so Chrome
 * "Install App" always reflects Super Admin's latest App Name, Color & Icon.
 */
export async function getDynamicManifest(_req, res) {
  let doc = null;
  try {
    doc = await AppSetting.findOne({ key: 'default' }).lean();
  } catch {
    // serve defaults if DB temporarily unavailable
  }

  const appName = doc?.appName || 'UniformVault';
  const appSubtitle = doc?.appSubtitle || 'Store Management System';
  const siteName = doc?.siteName || `${appName} — ${appSubtitle}`;
  const themeColor = doc?.primaryColor || '#6d28d9';
  const bgColor = doc?.darkMode ? '#0e0c18' : '#f7f6fb';
  const customIcon = doc?.appIconUrl;

  const icons = customIcon
    ? [
        { src: customIcon, sizes: '192x192', purpose: 'any maskable' },
        { src: customIcon, sizes: '512x512', purpose: 'any maskable' },
      ]
    : [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ];

  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  return res.json({
    name: siteName,
    short_name: appName.slice(0, 20),
    description: appSubtitle,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: bgColor,
    theme_color: themeColor,
    icons,
  });
}
