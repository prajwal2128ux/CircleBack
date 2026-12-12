import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  Eye,
  EyeSlash,
  GlobeHemisphereWest,
  MagnifyingGlass,
  MapPin,
  UserPlus,
} from '@phosphor-icons/react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import VerifiedBadge from '../components/VerifiedBadge';

function createAlumniIcon(name, isSelected) {
  const initials = (name || '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return L.divIcon({
    className: 'circleback-map-pin',
    html: `<div style="
      width: 34px;
      height: 34px;
      border-radius: 9999px;
      background: ${isSelected ? '#5865F2' : '#1E293B'};
      color: #FFFFFF;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(0,0,0,0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      font-family: Geist, sans-serif;
    ">${initials}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
}

function MapViewportController({ points, focusTarget }) {
  const map = useMap();

  useEffect(() => {
    if (focusTarget) {
      map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom || 11, { duration: 0.8 });
      return;
    }
    if (points.length === 1) {
      map.flyTo([points[0].lat, points[0].lng], 10, { duration: 0.8 });
    } else if (points.length > 1) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 11 });
    }
  }, [map, points, focusTarget]);

  return null;
}

export default function AlumniMap() {
  const { user, refreshUser } = useAuth();
  const [alumni, setAlumni] = useState([]);
  const [filters, setFilters] = useState({
    countries: [],
    cities: [],
    institutions: [],
    departments: [],
    batchYears: [],
  });
  const [query, setQuery] = useState({
    q: '',
    country: '',
    city: '',
    institution: '',
    department: '',
    batchYear: '',
  });
  const [selectedId, setSelectedId] = useState(null);
  const [focusTarget, setFocusTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadMap = async (params = query) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v) sp.set(k, v);
      });
      const res = await apiRequest(`/users/map?${sp.toString()}`);
      setAlumni(res.alumni || []);
      if (res.filters) setFilters(res.filters);
      setFocusTarget(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMap();
  }, []);

  // Deterministic slight offset when multiple alumni share exact city coordinates
  const markerPoints = useMemo(() => {
    const seen = new Map();
    return alumni.map((person) => {
      const key = `${person.latitude.toFixed(3)},${person.longitude.toFixed(3)}`;
      const idx = seen.get(key) || 0;
      seen.set(key, idx + 1);
      const angle = idx * 1.4;
      const radius = idx === 0 ? 0 : 0.018 * Math.ceil(idx / 4);
      return {
        person,
        lat: person.latitude + Math.sin(angle) * radius,
        lng: person.longitude + Math.cos(angle) * radius,
      };
    });
  }, [alumni]);

  const citySummary = useMemo(() => {
    const map = new Map();
    alumni.forEach((a) => {
      const city = a.resolvedCity || a.location || 'Unknown';
      if (!map.has(city)) {
        map.set(city, { city, lat: a.latitude, lng: a.longitude, count: 0 });
      }
      map.get(city).count += 1;
    });
    return Array.from(map.values());
  }, [alumni]);

  const handleConnect = async (userId) => {
    try {
      await apiRequest(`/connections/request/${userId}`, { method: 'POST', body: {} });
      setToast('Connection request sent.');
      loadMap();
    } catch (err) {
      setToast(err.message);
    }
  };

  const toggleMapPrivacy = async () => {
    try {
      const nextVal = user?.showOnMap === false;
      await apiRequest('/auth/profile', {
        method: 'PUT',
        body: { showOnMap: nextVal },
      });
      await refreshUser();
      setToast(
        nextVal ? 'Your location is now visible on the map.' : 'Your location is now hidden from the map.'
      );
      loadMap();
    } catch (err) {
      setToast(err.message);
    }
  };

  const resetFilters = () => {
    const clean = { q: '', country: '', city: '', institution: '', department: '', batchYear: '' };
    setQuery(clean);
    setSelectedId(null);
    setFocusTarget({ lat: 20, lng: 15, zoom: 2 });
    loadMap(clean);
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="badge mb-2">Global Network</span>
          <h1 className="page-title flex items-center gap-2">
            <GlobeHemisphereWest size={26} /> Global Alumni Map
          </h1>
          <p className="page-subtitle">
            Interactive OpenStreetMap view of alumni across {filters.countries.length} countries
          </p>
        </div>
        <button type="button" onClick={toggleMapPrivacy} className="btn btn-outline btn-sm">
          {user?.showOnMap === false ? <EyeSlash size={15} /> : <Eye size={15} />}
          <span>{user?.showOnMap === false ? 'Hidden on map' : 'Visible on map'}</span>
        </button>
      </div>

      {toast && <div className="alert-success">{toast}</div>}

      <div className="card mb-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSelectedId(null);
            loadMap();
          }}
          className="grid gap-3 md:grid-cols-6"
        >
          <div className="md:col-span-2 relative">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute left-3 top-3 text-[var(--text-secondary)]"
            />
            <input
              type="text"
              placeholder="Search name, city, country, company..."
              value={query.q}
              onChange={(e) => setQuery({ ...query, q: e.target.value })}
              className="input w-full pl-9"
            />
          </div>
          <select
            className="select w-full"
            value={query.country}
            onChange={(e) => setQuery({ ...query, country: e.target.value })}
          >
            <option value="">All Countries</option>
            {filters.countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="select w-full"
            value={query.city}
            onChange={(e) => setQuery({ ...query, city: e.target.value })}
          >
            <option value="">All Cities</option>
            {filters.cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="select w-full"
            value={query.institution}
            onChange={(e) => setQuery({ ...query, institution: e.target.value })}
          >
            <option value="">All Colleges</option>
            {filters.institutions.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
          <select
            className="select w-full"
            value={query.department}
            onChange={(e) => setQuery({ ...query, department: e.target.value })}
          >
            <option value="">All Departments</option>
            {filters.departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            className="select w-full"
            value={query.batchYear}
            onChange={(e) => setQuery({ ...query, batchYear: e.target.value })}
          >
            <option value="">All Graduation Years</option>
            {filters.batchYears.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <div className="md:col-span-5 flex flex-wrap items-center gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply Filters</button>
            <button type="button" onClick={resetFilters} className="btn btn-outline btn-sm">Reset</button>
            <button
              type="button"
              onClick={() => setFocusTarget({ lat: 20, lng: 15, zoom: 2 })}
              className="btn btn-outline btn-sm"
            >
              <Crosshair size={14} /> World View
            </button>
          </div>
        </form>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card lg:col-span-2 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="caption-3 text-[var(--text-secondary)]">
              Showing {alumni.length} alumni across {citySummary.length} locations
            </div>
            <div className="caption-4 text-[var(--text-secondary)]">
              Drag to pan · Scroll or +/- to zoom · Click a marker
            </div>
          </div>

          <div className="relative isolate z-0 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <MapContainer
              center={[20, 15]}
              zoom={2}
              minZoom={2}
              maxZoom={18}
              scrollWheelZoom
              style={{ height: '480px', width: '100%', zIndex: 1 }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapViewportController points={markerPoints} focusTarget={focusTarget} />
              {markerPoints.map(({ person, lat, lng }) => (
                <Marker
                  key={person._id}
                  position={[lat, lng]}
                  icon={createAlumniIcon(person.name, selectedId === person._id)}
                  eventHandlers={{
                    click: () => setSelectedId(person._id),
                  }}
                >
                  <Popup minWidth={240}>
                    <div style={{ fontFamily: 'Geist, sans-serif', color: '#0F172A' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <Avatar name={person.name} src={person.avatar} size={42} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{person.name}</div>
                          <div style={{ fontSize: 12, color: '#334155', fontWeight: 500 }}>
                            {person.jobTitle
                              ? `${person.jobTitle}${person.company ? ` at ${person.company}` : ''}`
                              : person.headline || 'Alumni'}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginBottom: 10, display: 'grid', gap: 2 }}>
                        {person.institution && (
                          <div>
                            <strong>College:</strong> {person.institution}
                            {person.batchYear ? ` (${person.batchYear})` : ''}
                          </div>
                        )}
                        <div>
                          <strong>Location:</strong>{' '}
                          {person.resolvedCity && person.resolvedCountry
                            ? `${person.resolvedCity}, ${person.resolvedCountry}`
                            : person.location || `${person.latitude.toFixed(2)}, ${person.longitude.toFixed(2)}`}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link
                          to={`/profile/${person._id}`}
                          style={{
                            flex: 1,
                            textAlign: 'center',
                            padding: '6px 8px',
                            borderRadius: 6,
                            border: '1px solid #CBD5E1',
                            fontSize: 12,
                            fontWeight: 600,
                            color: '#0F172A',
                            textDecoration: 'none',
                          }}
                        >
                          View Profile
                        </Link>
                        {!person.isSelf && !person.connection && (
                          <button
                            type="button"
                            onClick={() => handleConnect(person._id)}
                            style={{
                              flex: 1,
                              padding: '6px 8px',
                              borderRadius: 6,
                              border: 'none',
                              background: '#4F46E5',
                              color: '#FFFFFF',
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Connect
                          </button>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {citySummary.slice(0, 10).map((c) => (
              <button
                key={c.city}
                type="button"
                onClick={() => setFocusTarget({ lat: c.lat, lng: c.lng, zoom: 11 })}
                className="btn btn-outline btn-sm"
              >
                <MapPin size={13} />
                <span>{c.city} ({c.count})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card p-4 flex flex-col max-h-[600px]">
          <h3 className="title-3 mb-3">Alumni Directory on Map</h3>
          {loading ? (
            <div className="body-5 text-[var(--text-secondary)]">Loading alumni locations...</div>
          ) : alumni.length === 0 ? (
            <div className="body-5 text-[var(--text-secondary)] space-y-2">
              <p>No alumni have shared their live location yet or match these filters.</p>
              <Link to="/profile" className="btn btn-primary btn-sm inline-flex">
                Set Your Live Location in Profile
              </Link>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto pr-1">
              {alumni.map((person) => (
                <div
                  key={person._id}
                  onClick={() => {
                    setSelectedId(person._id);
                    setFocusTarget({ lat: person.latitude, lng: person.longitude, zoom: 11 });
                  }}
                  className={`rounded-xl border p-3 space-y-2 cursor-pointer transition-colors ${
                    selectedId === person._id
                      ? 'border-indigo-500 bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={person.name} src={person.avatar} size={38} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Link to={`/profile/${person._id}`} className="title-4 truncate hover:underline">
                          {person.name}
                        </Link>
                        <VerifiedBadge status={person.verificationStatus} />
                      </div>
                      <div className="caption-4 text-[var(--text-secondary)] truncate">
                        {person.headline || person.institution}
                      </div>
                      <div className="caption-4 text-[var(--text-secondary)]">
                        {person.resolvedCity}
                        {person.resolvedCountry ? `, ${person.resolvedCountry}` : ''}
                        {person.batchYear ? ` · Batch ${person.batchYear}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    <Link to={`/profile/${person._id}`} className="btn btn-outline btn-sm flex-1">
                      View Profile
                    </Link>
                    {!person.isSelf && !person.connection && (
                      <button
                        type="button"
                        onClick={() => handleConnect(person._id)}
                        className="btn btn-primary btn-sm flex-1"
                      >
                        <UserPlus size={14} /> Connect
                      </button>
                    )}
                    {person.connection?.status === 'pending' && <span className="badge">Pending</span>}
                    {person.connection?.status === 'accepted' && (
                      <span className="badge badge-success">Connected</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
