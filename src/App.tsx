import { useEffect, useRef, useState } from 'react';
import { 
  MapPin, 
  Search, 
  Phone, 
  Compass, 
  Map as MapIcon, 
  List, 
  Star, 
  Activity, 
  ShoppingBag, 
  Coffee, 
  ShieldCheck, 
  HeartHandshake,
  X,
  Wrench,
  Flower2,
  Home,
  Utensils,
  CookingPot,
  WashingMachine,
  Pizza,
  IceCream,
  Droplet,
  Bus,
  Paintbrush,
  Sparkles,
  Sprout,
  Wheat
} from 'lucide-react';
import { LOCATIONS } from './data';
import { Location } from './types';

// Declare Leaflet globally since we're loading it via CDN in App
declare const L: any;

const CATEGORY_ICONS: Record<string, any> = {
  'Bienestar': HeartHandshake,
  'Gastronomía': Coffee,
  'Compras': ShoppingBag,
  'Salud': ShieldCheck,
  'Servicios': Activity,
};

const CATEGORY_COLORS: Record<string, { bg: string; text: string; hex: string; border: string; hover: string; selectedRing: string }> = {
  'Bienestar': { bg: 'bg-[#FF6B6B]/10', text: 'text-[#FF6B6B]', border: 'border-pink-200', hex: '#FF6B6B', hover: 'hover:border-[#FF6B6B]', selectedRing: 'ring-[#FF6B6B]/20' },
  'Gastronomía': { bg: 'bg-[#FFE66D]/20', text: 'text-[#7A6100]', border: 'border-amber-200', hex: '#FFE66D', hover: 'hover:border-[#FFE66D]', selectedRing: 'ring-[#FFE66D]/40' },
  'Compras': { bg: 'bg-[#4ECDC4]/10', text: 'text-[#1D827A]', border: 'border-teal-200', hex: '#4ECDC4', hover: 'hover:border-[#4ECDC4]', selectedRing: 'ring-[#4ECDC4]/20' },
  'Salud': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', hex: '#1E90FF', hover: 'hover:border-[#1E90FF]', selectedRing: 'ring-blue-100' },
  'Servicios': { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', hex: '#2D3436', hover: 'hover:border-[#2D3436]', selectedRing: 'ring-slate-100' },
};

const CATEGORY_EMOJIS: Record<string, string> = {
  'Bienestar': '🌸',
  'Gastronomía': '🍔',
  'Compras': '🛍️',
  'Salud': '⚕️',
  'Servicios': '💼'
};

const getCustomIconAndEmoji = (loc: Location) => {
  const nameLower = loc.name.toLowerCase();
  
  if (nameLower.includes('under 12')) {
    return { icon: ShoppingBag, emoji: '🛍️' };
  }
  if (nameLower.includes('ferretería peralto') || nameLower.includes('ferreteria peralto')) {
    return { icon: Wrench, emoji: '🔧' };
  }
  if (nameLower.includes('marfil')) {
    return { icon: Flower2, emoji: '🌸' };
  }
  if (nameLower.includes('fábrica de la naturaleza') || nameLower.includes('fabrica de la naturaleza')) {
    return { icon: Sprout, emoji: '🍯' };
  }
  if (nameLower.includes('diaz&webber') || nameLower.includes('diaz y webber') || nameLower.includes('inmobiliaria d&w') || nameLower.includes('inmobiliaria diaz')) {
    return { icon: Home, emoji: '🏠' };
  }
  if (nameLower.includes('al laito de la iglesia')) {
    return { icon: Utensils, emoji: '🍽️' };
  }
  if (nameLower.includes('pollos mary') || nameLower.includes('pollos mari')) {
    return { icon: CookingPot, emoji: '🍗' };
  }
  if (nameLower.includes('doña luna') || nameLower.includes('dona luna')) {
    return { icon: Utensils, emoji: '🍽️' };
  }
  if (nameLower.includes('la colada infantes') || nameLower.includes('colada infantes')) {
    return { icon: WashingMachine, emoji: '🧺' };
  }
  if (nameLower.includes('telepizza')) {
    return { icon: Pizza, emoji: '🍕' };
  }
  if (nameLower.includes('ana garrigós') || nameLower.includes('ana garrigos')) {
    return { icon: IceCream, emoji: '🍦' };
  }
  if (nameLower.includes('panadería flores') || nameLower.includes('panaderia flores') || nameLower.includes('panadería') || nameLower.includes('panaderia')) {
    return { icon: Wheat, emoji: '🥖' };
  }
  if (nameLower.includes('sanaxa') || nameLower.includes('sanasa') || nameLower.includes('saneamientos axarquía') || nameLower.includes('saneamientos axarquia')) {
    return { icon: Droplet, emoji: '💧' };
  }
  if (nameLower.includes('churrería') || nameLower.includes('churreria') || nameLower.includes('el edén') || nameLower.includes('el eden')) {
    return { icon: Coffee, emoji: '☕' };
  }
  if (nameLower.includes('loymer')) {
    return { icon: Bus, emoji: '🚌' };
  }
  if (nameLower.includes('pinturas luz color') || nameLower.includes('luz color')) {
    return { icon: Paintbrush, emoji: '🎨' };
  }
  if (nameLower.includes('100mil perfumes') || nameLower.includes('perfumes')) {
    return { icon: Sparkles, emoji: '🧴' };
  }

  // Fallback to defaults
  return {
    icon: CATEGORY_ICONS[loc.category] || MapPin,
    emoji: CATEGORY_EMOJIS[loc.category] || '📍'
  };
};

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeLoc, setActiveLoc] = useState<Location | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const markersMapRef = useRef<Record<string, any>>({});

  // Centralized standard coordinates for Torre del Mar
  const centerCoords = { lat: 36.7412, lng: -4.094 };

  // 1. Asynchronously load Leaflet CSS and JS if not already loaded dynamically
  useEffect(() => {
    let cssLink: HTMLLinkElement | null = null;
    let jsScript: HTMLScriptElement | null = null;

    if ((window as any).L) {
      setLeafletLoaded(true);
      return;
    }

    // Leaflet CSS
    cssLink = document.createElement('link');
    cssLink.rel = 'stylesheet';
    cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    cssLink.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    cssLink.crossOrigin = '';
    document.head.appendChild(cssLink);

    // Leaflet JS
    jsScript = document.createElement('script');
    jsScript.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    jsScript.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    jsScript.crossOrigin = '';
    jsScript.onload = () => {
      setLeafletLoaded(true);
    };
    document.body.appendChild(jsScript);

    return () => {
      // Clean up scripts on global unmount just in case
    };
  }, []);

  // Filter Locations dynamically
  const filteredLocations = LOCATIONS.filter(loc => {
    const matchesCategory = selectedCategory === 'all' || loc.category === selectedCategory;
    const matchesSearch = 
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.address.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // 2. Initialize Map once Leaflet is loaded
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      return;
    }

    const leafletInstance = (window as any).L;
    if (!leafletInstance) return;

    // Create Map
    const map = leafletInstance.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: true
    }).setView([centerCoords.lat, centerCoords.lng], 15);

    // Load lovely Voyager layer from CartoDB (perfect clean style for turismo)
    leafletInstance.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution: '&copy; CartoDB &copy; OpenStreetMap contributors'
    }).addTo(map);

    // Add zoom controls to the top right
    leafletInstance.control.zoom({ position: 'topright' }).addTo(map);

    // Layer group to manage markers
    const markersGroup = leafletInstance.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersGroupRef.current = markersGroup;

    // Clean up on component unmount
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersGroupRef.current = null;
      }
    };
  }, [leafletLoaded]);

  // 3. Update Markers when locations or search query changes
  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current || !markersGroupRef.current) return;

    const leafletInstance = (window as any).L;
    markersGroupRef.current.clearLayers();
    markersMapRef.current = {};

    filteredLocations.forEach(loc => {
      const catColor = CATEGORY_COLORS[loc.category] || { hex: '#4ECDC4' };
      const { emoji } = getCustomIconAndEmoji(loc);

      // Create beautiful round marker in Leaflet utilizing Tailwind-like styled HTML with theme hex
      const markerHtml = `
        <div class="flex items-center justify-center w-8 h-8 rounded-full shadow-lg text-white border-2 border-white transition-all transform hover:scale-110 cursor-pointer" 
             style="background-color: ${catColor.hex};">
          <span style="font-size: 14px;">${emoji}</span>
        </div>
      `;

      const customIcon = leafletInstance.divIcon({
        className: 'custom-leaflet-marker',
        html: markerHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -14]
      });

      const marker = leafletInstance.marker([loc.lat, loc.lng], { icon: customIcon })
        .addTo(markersGroupRef.current);

      marker.on('click', () => {
        setActiveLoc(loc);
        mapInstanceRef.current.panTo([loc.lat, loc.lng]);
      });

      marker.bindTooltip(`
        <div style="font-family: 'Inter', sans-serif; padding: 2px;">
          <strong style="color: #2D3436; display: block; font-size: 12px;">${loc.name}</strong>
          <span style="color: #64748b; font-size: 10px; font-weight: 500;">${loc.category}</span>
        </div>
      `, { direction: 'top', offset: [0, -5] });

      // Save marker ref to pan programmatically
      markersMapRef.current[loc.id] = marker;
    });
  }, [filteredLocations, leafletLoaded]);

  // Assist trigger to focus map when item is clicked or selected from sidebar
  const handleSelectLocation = (loc: Location) => {
    setActiveLoc(loc);
    
    if (mapInstanceRef.current) {
      if (window.innerWidth < 768) {
        // In mobile view, toggle to map and pan
        setMobileView('map');
        setTimeout(() => {
          mapInstanceRef.current.setView([loc.lat, loc.lng], 17);
          mapInstanceRef.current.invalidateSize();
        }, 150);
      } else {
        // Desktop view, just view and zoom
        mapInstanceRef.current.setView([loc.lat, loc.lng], 17);
      }
    }
  };

  // Recenter map function
  const handleRecenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([centerCoords.lat, centerCoords.lng], 15);
      setActiveLoc(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col font-sans text-[#2D3436] antialiased overflow-hidden">
      
      {/* Upper Navigation / Bar */}
      <header className="bg-white border-b-2 border-slate-100 z-50 flex-shrink-0 px-4 md:px-8 py-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FF6B6B] rounded-xl flex items-center justify-center shadow-lg shadow-red-200">
            <MapPin className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-[#2D3436] tracking-tight">Torre del Mar <span className="text-[#FF6B6B]">2026</span></h1>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8]">Guía de Establecimientos Locales</p>
          </div>
        </div>
      </header>

      {/* Mobile Top View Switcher */}
      <div className="bg-white border-b-2 border-slate-100 flex md:hidden z-40 shadow-xs">
        <button 
          onClick={() => setMobileView('list')}
          className={`flex-1 py-3 text-center text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
            mobileView === 'list' 
              ? 'border-[#FF6B6B] text-[#FF6B6B]' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <List className="h-4 w-4" />
          Lista de Sitios ({filteredLocations.length})
        </button>
        <button 
          onClick={() => {
            setMobileView('map');
            setTimeout(() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.invalidateSize();
              }
            }, 100);
          }}
          className={`flex-1 py-3 text-center text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
            mobileView === 'map' 
              ? 'border-[#FF6B6B] text-[#FF6B6B]' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <MapIcon className="h-4 w-4" />
          Mapa Interactivo
        </button>
      </div>

      {/* Main Core Body Split */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        
        {/* SIDEBAR: Search, Filters & Listed items */}
        <aside 
          className={`w-full md:w-[390px] border-r-2 border-slate-100 bg-white flex flex-col h-full z-30 transition-all duration-300 ${
            mobileView === 'list' ? 'flex' : 'hidden md:flex'
          }`}
        >
          {/* Search bar inputs */}
          <div className="p-5 border-b-2 border-slate-100 bg-slate-50/50 flex flex-col gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar negocio..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F0F3F7] border-0 rounded-xl text-sm text-[#2D3436] focus:outline-none focus:ring-2 focus:ring-[#4ECDC4] focus:bg-white transition-all placeholder:text-slate-400 font-medium"
              />
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-3 text-neutral-450 hover:text-neutral-600 p-0.5 rounded-full"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quick horizontally scrollable categories filter */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-5 px-5 scroll-smooth">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border-2 transition-all cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#FFE66D] text-[#2D3436] border-[#FFE66D]'
                    : 'bg-white text-slate-500 border-slate-100 hover:border-slate-200'
                }`}
              >
                Todos
              </button>
              {Object.keys(CATEGORY_COLORS).map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border-2 transition-all cursor-pointer flex items-center gap-1 ${
                    selectedCategory === cat
                      ? 'bg-[#FFE66D] text-[#2D3436] border-[#FFE66D]'
                      : 'bg-white text-slate-500 border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <span>{CATEGORY_EMOJIS[cat]}</span>
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Locations listings mapping */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-slate-400 px-1 mb-1">
              <span>{filteredLocations.length} SITIOS ENCONTRADOS</span>
              <span>TORRE DEL MAR</span>
            </div>

            {filteredLocations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border-2 border-dashed border-slate-100">
                <Search className="h-8 w-8 text-slate-300 mb-2" />
                <p className="font-bold text-[#2D3436] text-sm">Sin coincidencias</p>
                <p className="text-xs text-slate-400 mt-1">Inténtalo de nuevo filtrando por otra categoría.</p>
              </div>
            ) : (
              filteredLocations.map(loc => {
                const isSelected = activeLoc?.id === loc.id;
                const catColor = CATEGORY_COLORS[loc.category] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', hover: 'hover:border-slate-300', selectedRing: 'ring-slate-100' };
                const { icon: IconComp } = getCustomIconAndEmoji(loc);

                return (
                  <div
                    key={loc.id}
                    onClick={() => handleSelectLocation(loc)}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      isSelected 
                        ? `bg-white border-[#FF6B6B] ring-4 ${catColor.selectedRing} shadow-md`
                        : `bg-white border-slate-100 ${catColor.hover} shadow-xs`
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${catColor.bg} ${catColor.text} ${catColor.border}`}>
                        <IconComp className="h-3 w-3" />
                        {loc.category}
                      </span>
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-500 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                        <Star className="h-3 w-3 fill-current" />
                        <span>{loc.rating}</span>
                      </div>
                    </div>

                    <h3 className="font-bold text-[#2D3436] text-sm md:text-[15px] leading-snug tracking-tight">{loc.name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed font-medium">{loc.description}</p>
                    
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-dashed border-slate-100">
                      <span className="text-[11px] text-[#4ECDC4] font-bold hover:underline">
                        Detalles e indicaciones &rarr;
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* MAP PANEL: Leaflet integration with vibrant background wrapper panel */}
        <main 
          className={`flex-1 h-full relative bg-[#E1EBF5] p-5 md:p-6 ${
            mobileView === 'map' ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="w-full h-full bg-slate-100 md:bg-white/45 rounded-2xl md:rounded-[36px] border-2 md:border-4 border-white flex relative overflow-hidden shadow-inner">
            {/* Map DIV container */}
            <div ref={mapContainerRef} className="w-full h-full min-h-[400px] rounded-xl md:rounded-[30px]" id="root-leaflet-map-unified" />
          </div>

          {/* Recenter Map Floating Compass */}
          <button
            onClick={handleRecenter}
            className="absolute bottom-10 right-10 bg-white hover:bg-slate-50 text-neutral-850 p-3.5 rounded-full shadow-2xl border-2 border-slate-100 z-[900] cursor-pointer transition-all hover:scale-110 flex items-center justify-center group"
            title="Recentrar en Torre del Mar"
          >
            <Compass className="h-6 w-6 text-[#FF6B6B] group-hover:rotate-45 transition-transform duration-300" />
          </button>

          {/* Floater Banner for Guide Info */}
          <div className="absolute top-10 left-10 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border-2 border-slate-100 z-[900] max-w-xs hidden lg:block">
            <h4 className="text-xs font-black text-[#FF6B6B] uppercase tracking-widest mb-1">📍 Guía de la Axarquía</h4>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              Explora el maravilloso casco urbano de Torre del Mar. Filtra negocios, toca cualquier pin de color para abrir sus contactos rápidos y trazar indicaciones guiadas por GPS.
            </p>
          </div>
        </main>

      </div>

      {/* DETAILS SLIDEOUT DRAWER / CARD PANEL */}
      {activeLoc && (
        <div className="fixed inset-x-0 bottom-0 md:left-auto md:right-8 md:bottom-8 md:w-[420px] bg-white border-2 border-slate-100 md:rounded-3xl rounded-t-3xl shadow-2xl z-[1000] transform translate-y-0 transition-transform duration-300 flex flex-col max-h-[85vh]">
          {/* Drawer Handle Helper */}
          <div className="h-6 flex items-center justify-center cursor-pointer md:hidden" onClick={() => setActiveLoc(null)}>
            <div className="w-12 h-1.5 bg-slate-200 rounded-full"></div>
          </div>

          <div className="px-6 pb-6 overflow-y-auto pt-2 md:pt-4">
            <div className="flex justify-between items-start gap-4 mb-3">
              <div>
                <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase mb-1 tracking-wider border ${CATEGORY_COLORS[activeLoc.category].bg} ${CATEGORY_COLORS[activeLoc.category].text} ${CATEGORY_COLORS[activeLoc.category].border}`}>
                  {getCustomIconAndEmoji(activeLoc).emoji} {activeLoc.category}
                </span>
                <h2 className="text-xl font-black text-[#2D3436] tracking-tight leading-tight">{activeLoc.name}</h2>
              </div>
              <button 
                onClick={() => setActiveLoc(null)}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Stats and Rating */}
            <div className="flex items-center gap-1.5 mb-4 bg-[#F7F9FC] p-3 rounded-2xl border-2 border-slate-100">
              <div className="flex text-amber-400">
                <Star className="h-4.5 w-4.5 fill-current" />
              </div>
              <span className="text-xs font-bold text-[#2D3436]">{activeLoc.rating} / 5.0</span>
              <span className="text-slate-350 text-xs select-none">•</span>
              <span className="text-green-700 bg-green-50 text-[10px] font-extrabold px-2.5 py-1 rounded-md tracking-wider border border-green-250">Abierto hoy</span>
            </div>

            {/* Description */}
            <p className="text-xs md:text-sm text-slate-600 leading-relaxed mb-5 font-medium">{activeLoc.description}</p>

            {/* Address & Contacts breakdown */}
            <div className="space-y-4 mb-6 border-t-2 border-slate-100 pt-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                  <MapPin className="h-4 w-4 text-orange-500" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-[#2D3436]">Dirección Física</p>
                  <p className="text-slate-500 mt-0.5 font-medium">{activeLoc.address}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-pink-50 border border-pink-100 flex items-center justify-center shrink-0">
                  <Phone className="h-4 w-4 text-pink-500" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-[#2D3436]">Contacto Telefónico</p>
                  <a 
                    href={`tel:${activeLoc.phone.replace(/\s+/g, '')}`}
                    className="text-[#4ECDC4] hover:underline font-bold mt-0.5 inline-block"
                  >
                    {activeLoc.phone}
                  </a>
                </div>
              </div>
            </div>

            {/* Action buttons footer */}
            <div className="flex gap-3 pt-1">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${activeLoc.lat},${activeLoc.lng}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 text-center bg-[#4ECDC4] hover:bg-[#3dbbb2] text-white py-3 px-4 rounded-full text-xs font-bold shadow-lg shadow-teal-100 transition-all flex items-center justify-center gap-1.5 active:scale-95 border-0 hover:scale-[1.02]"
              >
                <Compass className="h-4 w-4" />
                Cómo llegar
              </a>
              <a
                href={`tel:${activeLoc.phone.replace(/\s+/g, '')}`}
                className="flex-1 text-center bg-[#2D3436] hover:bg-black text-white py-3 px-4 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 hover:scale-[1.02]"
              >
                <Phone className="h-4 w-4" />
                Llamar Directo
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
