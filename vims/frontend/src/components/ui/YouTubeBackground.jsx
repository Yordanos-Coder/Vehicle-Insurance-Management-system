import React, { useState, useEffect } from 'react';

const YouTubeBackground = ({ videoId, className = "" }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    console.log('🎬 Loading YouTube video:', videoId);
  }, [videoId]);

  const handleLoad = () => {
    setIsLoaded(true);
    console.log('✅ YouTube video loaded successfully');
  };

  const handleError = () => {
    setHasError(true);
    console.log('⚠️ YouTube video failed to load, showing fallback');
  };

  if (hasError) {
    return (
      <video
        autoPlay
        muted
        loop
        playsInline
        className={`fixed inset-0 w-full h-full object-cover ${className}`}
        onError={() => console.log('⚠️ Fallback video also failed, using gradient background')}
      >
        <source src="/videos/highway-cars-driving.mp4" type="video/mp4" />
        <source src="/videos/vehicle-insurance-hero.mp4" type="video/mp4" />
        <source src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4" type="video/mp4" />
      </video>
    );
  }

  return (
    <>
      <iframe
        className={`youtube-iframe pointer-events-none ${className}`}
        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&showinfo=0&rel=0&iv_load_policy=3&modestbranding=1&disablekb=1&fs=0&cc_load_policy=0&start=0&end=0&version=3&enablejsapi=1`}
        title="Vehicle Insurance Background Video"
        frameBorder="0"
        allow="autoplay; encrypted-media"
        allowFullScreen={false}
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            height: '100vh',
            width: 'calc(100vh * (16/9))',
            minWidth: '100vw',
            transform: 'translate(-50%, -50%)',
            zIndex: 1,
            pointerEvents: 'none'
        }}
        onLoad={handleLoad}
        onError={handleError}
      />
      
      {/* Loading indicator */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-900 to-black flex items-center justify-center">
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
            <p className="text-lg">Loading video...</p>
          </div>
        </div>
      )}
    </>
  );
};

export default YouTubeBackground;