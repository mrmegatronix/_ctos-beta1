import React, { useState } from 'react';
import { RiSunCloudyLine, RiTvLine, RiTrophyLine, RiComputerLine, RiExternalLinkLine, RiSettings3Line, RiAddLine, RiPlayCircleLine } from '@remixicon/react';
import { MediaSlide } from '../types';

const MediaView: React.FC = () => {
  const [slides, setSlides] = useState<MediaSlide[]>([
    { id: 'm1', name: 'Venue Weather', url: 'https://weatherwidget.io/', type: 'weather', isActive: true, isDemo: true },
    { id: 'm2', name: 'Lunch Specials Slide', url: 'https://github.com/your-username/tv-slides', type: 'slides', isActive: true, isDemo: true },
    { id: 'm3', name: 'Chase the Ace', url: 'https://docs.google.com/spreadsheets/d/your-id', type: 'chase-the-ace', isActive: false, isDemo: true },
  ]);

  const [activeSlide, setActiveSlide] = useState<MediaSlide | null>(slides[0]);

  return (
    <div className="flex h-full flex-col p-6 space-y-6 bg-background text-foreground overflow-y-auto relative custom-scrollbar">
      {/* Background Glows */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>

      <div className="relative z-10 flex justify-between items-center bg-card/80 backdrop-blur-md p-6 rounded-2xl border border-border shadow-xl">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-primary text-primary-foreground rounded-xl shadow-lg">
             <RiTvLine className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground tracking-tight">Adverts & Media</h2>
            <p className="text-sm text-muted-foreground mt-1 font-medium">Control all venue screens and outdoor billboards</p>
          </div>
        </div>
        <button className="flex items-center space-x-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl transition-all shadow-lg active:scale-95 font-bold">
          <RiAddLine className="w-4 h-4" />
          <span>New Advert / Slide</span>
        </button>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Device Controls */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-card/80 backdrop-blur-md p-5 rounded-2xl shadow-xl border border-border">
            <h3 className="text-xs font-black text-primary uppercase tracking-widest mb-4 flex items-center">
              <RiComputerLine className="w-4 h-4 mr-2" />
              Device Status
            </h3>
            <div className="space-y-2">
              {[
                { name: 'Outdoor LED Billboard', status: 'online', color: 'emerald' },
                { name: 'Main Bar TV 1', status: 'online', color: 'emerald' },
                { name: 'Garden TV', status: 'offline', color: 'rose' },
                { name: 'Restaurant TV', status: 'online', color: 'emerald' },
              ].map((device, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-muted/50 hover:bg-muted border border-border transition-all group">
                  <div className="flex items-center space-x-3">
                    <RiComputerLine className={`w-4 h-4 text-${device.color}-400 group-hover:scale-110 transition-transform`} />
                    <span className="text-sm font-semibold text-foreground">{device.name}</span>
                  </div>
                  <span className={`text-[10px] uppercase font-black px-2.5 py-1 rounded-md bg-${device.color}-500/20 text-${device.color}-300 border border-${device.color}-500/30 shadow-inner`}>
                    {device.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card/80 backdrop-blur-md p-5 rounded-2xl shadow-xl border border-border flex-1">
            <h3 className="text-xs font-black text-primary uppercase tracking-widest mb-4 flex items-center">
              <RiPlayCircleLine className="w-4 h-4 mr-2" />
              Content Library
            </h3>
            <div className="space-y-2">
              {slides.map(slide => (
                <button
                  key={slide.id}
                  onClick={() => setActiveSlide(slide)}
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl transition-all active:scale-[0.98] ${
                    activeSlide?.id === slide.id 
                      ? 'bg-primary/15 ring-1 ring-primary/50 shadow-lg' 
                      : 'bg-muted/50 hover:bg-muted border border-border'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className={`p-2 rounded-lg ${activeSlide?.id === slide.id ? 'bg-primary/20' : 'bg-muted'}`}>
                      {slide.type === 'weather' && <RiSunCloudyLine className="w-5 h-5 text-sky-400" />}
                      {slide.type === 'slides' && <RiTvLine className="w-5 h-5 text-purple-400" />}
                      {slide.type === 'chase-the-ace' && <RiTrophyLine className="w-5 h-5 text-amber-400" />}
                      {slide.type === 'billboard' && <RiComputerLine className="w-5 h-5 text-emerald-400" />}
                    </div>
                    <div className="text-left">
                      <div className={`text-sm font-bold ${activeSlide?.id === slide.id ? 'text-foreground' : 'text-card-foreground'}`}>
                        {slide.name}
                      </div>
                      <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5">
                        {slide.type.replace(/-/g, ' ')}
                      </div>
                    </div>
                  </div>
                  <div className={`w-2.5 h-2.5 rounded-full shadow-inner border border-border ${slide.isActive ? 'bg-emerald-500 shadow-emerald-500/50' : 'bg-muted-foreground/40'}`}></div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Preview & Configuration */}
        <div className="lg:col-span-2">
          {activeSlide ? (
            <div className="bg-card backdrop-blur-xl border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[650px] relative group">
              <div className="p-5 border-b border-border flex justify-between items-center bg-muted/30 backdrop-blur-md relative z-10">
                <div className="flex items-center space-x-3">
                  <span className="text-lg font-bold text-foreground tracking-tight">{activeSlide.name}</span>
                  {activeSlide.isDemo && <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md font-black tracking-widest">DEMO</span>}
                </div>
                <div className="flex items-center space-x-2">
                  <button className="p-2 hover:bg-muted rounded-xl text-muted-foreground hover:text-foreground transition-all active:scale-95">
                    <RiSettings3Line className="w-5 h-5" />
                  </button>
                  <a href={activeSlide.url} target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-muted rounded-xl text-muted-foreground hover:text-foreground transition-all active:scale-95">
                    <RiExternalLinkLine className="w-5 h-5" />
                  </a>
                </div>
              </div>
              
              <div className="flex-1 bg-black relative z-10">
                <iframe 
                  src={activeSlide.url} 
                  className="w-full h-full border-none opacity-90 group-hover:opacity-100 transition-opacity"
                  title={activeSlide.name}
                />
                {!activeSlide.isActive && (
                  <div className="absolute inset-0 bg-background/85 flex items-center justify-center text-foreground backdrop-blur-md">
                    <div className="text-center">
                      <RiTvLine className="w-16 h-16 mx-auto mb-4 opacity-30 text-rose-400" />
                      <p className="font-bold text-xl tracking-tight mb-2">Content is currently Inactive</p>
                      <p className="text-muted-foreground text-sm mb-6">This media is not being broadcasted to any screens.</p>
                      <button className="px-8 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-bold shadow-lg hover:bg-primary/90 transition-all active:scale-95 hover:scale-105">
                        Activate on All Screens
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-5 bg-muted/40 border-t border-border backdrop-blur-md relative z-10">
                <div className="flex items-center justify-between text-xs font-medium">
                  <div className="flex space-x-6">
                    <span className="text-muted-foreground">Source: <span className="font-mono text-primary bg-primary/10 px-2 py-1 rounded-md border border-primary/20">{activeSlide.url}</span></span>
                    <span className="text-muted-foreground">Transition: <span className="text-foreground bg-muted px-2 py-1 rounded-md border border-border">Fade (5s)</span></span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-emerald-400 font-bold bg-emerald-400/10 px-3 py-1 rounded-lg border border-emerald-400/20 shadow-inner flex items-center">
                      <RiComputerLine className="w-3 h-3 mr-1.5" /> Target: All Screens
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[650px] flex items-center justify-center border-2 border-dashed border-border bg-card/50 rounded-3xl backdrop-blur-sm">
              <div className="text-center text-muted-foreground">
                <RiComputerLine className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <p className="font-medium tracking-wide">Select a slide or advert to configure</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediaView;
