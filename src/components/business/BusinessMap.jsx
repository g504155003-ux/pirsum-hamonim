import React from 'react';

export default function BusinessMap({ address }) {
    if (!address) return null;

    // Use Google Maps Embed API (free for simple display)
    const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

    return (
        <div className="w-full h-full min-h-[300px] bg-slate-100 rounded-xl overflow-hidden relative">
            <iframe 
                width="100%" 
                height="100%" 
                src={mapSrc} 
                frameBorder="0" 
                scrolling="no" 
                marginHeight="0" 
                marginWidth="0"
                className="absolute inset-0 w-full h-full"
                title="Business Location"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-4 pointer-events-none">
                <p className="text-white text-sm font-bold flex items-center gap-2 drop-shadow-md">
                    📍 {address}
                </p>
            </div>
        </div>
    );
}