# iOS Testing Guide

## Known Issue: iOS Safari Connection Freeze

iOS Safari has strict WebSocket timeout and certificate validation policies that can cause Vite's development server to freeze at "checking connection" during Hot Module Replacement (HMR).

## Automatic Fix Applied

The application now automatically detects iOS Safari and disables HMR to prevent connection freezes. You'll see a console message when this happens:

```
📱 iOS Safari Detected
HMR (Hot Module Replacement) has been disabled for better iOS compatibility.
```

**What this means:**
- ✅ The app will work normally on iOS
- ✅ No more "checking connection" freezes
- ⚠️ Page refreshes instead of hot-reloading during development
- ⚠️ Slightly slower development experience (full page reload vs hot update)

## Recommended: Production Build Testing

For the **best iOS testing experience**, use a production build which doesn't need HMR:

```bash
# Build the production version
npm run build

# Serve the production build
npm run preview
```

Then access the app from your iOS device.

## Why This Happens

- **iOS Safari WebSocket limits**: iOS has stricter timeout policies than desktop browsers
- **Certificate validation**: Self-signed certificates can cause WebSocket rejections
- **Background throttling**: iOS aggressively closes WebSocket connections when tabs go to background

## Alternative Solutions

If you need HMR on iOS (advanced users):

1. **Use HTTP instead of HTTPS** during development
2. **Install trusted certificates** on your iOS device
3. **Use a tunnel service** like ngrok with proper SSL

## Still Having Issues?

If you're still experiencing connection problems on iOS:

1. **Clear browser cache**: Settings → Safari → Clear History and Website Data
2. **Disable Private Relay**: Settings → Apple ID → iCloud → Private Relay
3. **Try Incognito mode**: See if the issue persists in a private browsing tab
4. **Check network**: Ensure iOS device and dev server are on the same network

---

**Need Help?** This is a known Vite + iOS Safari compatibility issue affecting many developers. The automatic fix should resolve most cases.
