# Adding Video Background to VIMS Homepage

## Quick Setup Guide

The homepage is already configured to use a video background. Follow these steps to add your own video:

### Step 1: Prepare Your Video
1. **Get a video file** (MP4 format recommended)
   - Duration: 10-30 seconds (will loop automatically)
   - Resolution: 1920x1080 (Full HD) or 1280x720 (HD)
   - File size: Under 10MB for optimal performance
   - Content: Professional, insurance-related, or business themes

### Step 2: Add the Video
1. **Replace the existing file**: Copy your video file to this directory
2. **Rename it to**: `insurance-hero.mp4`
3. **Or keep your filename** and update the source in `src/pages/Home.jsx`

### Step 3: Test
1. Start the development server: `npm start`
2. Visit the homepage
3. The video should play automatically in the background

### Current Configuration
The homepage video element is configured with:
- **Primary source**: `/videos/insurance-hero.mp4` (your main video)
- **Secondary source**: `/videos/Meskel Square, Addis Abeba.mp4` (if available)
- **Online fallback**: A sample video from Google's test bucket

### Free Video Sources
- **Pexels**: https://www.pexels.com/videos/ (search: "car insurance", "vehicle", "business")
- **Pixabay**: https://pixabay.com/videos/ (search: "automotive", "professional")
- **Coverr**: https://coverr.co/ (search: "business", "technology")

### Troubleshooting
- **Video not showing**: Check browser console for errors
- **File too large**: Compress the video or use a shorter clip
- **Wrong format**: Convert to MP4 with H.264 codec
- **Still not working**: The gradient background will show as fallback

### Technical Details
- Video plays with `autoPlay`, `muted`, `loop`, and `playsInline` attributes
- Has a dark overlay (opacity 30%) for text readability
- Gracefully falls back to gradient background if video fails
- Optimized for all device sizes and browsers