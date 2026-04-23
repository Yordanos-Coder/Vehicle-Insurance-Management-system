// Helper script to convert image to base64 if needed
// Run this in Node.js if you want to embed the image directly

const fs = require('fs');
const path = require('path');

function imageToBase64(imagePath) {
  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64String = imageBuffer.toString('base64');
    const mimeType = path.extname(imagePath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
    
    return `data:${mimeType};base64,${base64String}`;
  } catch (error) {
    console.error('Error converting image:', error);
    return null;
  }
}

// Usage example:
// const base64 = imageToBase64('./endo-ethiopia-bg.jpg');
// console.log(base64);

module.exports = { imageToBase64 };