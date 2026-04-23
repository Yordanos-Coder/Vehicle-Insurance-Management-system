# Add Endo Ethiopia Background Image

## Instructions

1. **Save the provided image** as `endo-ethiopia-bg.jpg` in this directory (`vims/frontend/public/images/`)

2. **Image Details:**
   - The image shows the outline of Ethiopia map in white
   - Black background
   - Silhouettes of people (woman and child) in the center
   - Text "Endo Ethiopia" in green, yellow, and red colors
   - Should be high resolution for hero background usage

3. **File Requirements:**
   - Filename: `endo-ethiopia-bg.jpg`
   - Format: JPG or PNG
   - Recommended size: At least 1920x1080 for full-screen backgrounds

4. **Current Implementation:**
   - The Home.jsx file has been updated to use this image as background
   - Fallback gradient is in place if image fails to load
   - Overlay ensures text readability over the image

## Alternative: Use Base64 Encoding

If you prefer to embed the image directly in the code, you can:
1. Convert the image to base64
2. Replace the `backgroundImage` URL in Home.jsx with the base64 string