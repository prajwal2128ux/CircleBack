import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Briefcase, Camera, Crosshair, GraduationCap, MapPin, MessageSquare, Save, Search, Trash2, UserPlus } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import VerifiedBadge from '../components/VerifiedBadge';
import ImageCropModal from '../components/ImageCropModal';

const pickerIcon = L.divIcon({
  className: 'circleback-picker-pin',
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#5865F2;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function LocationMapEvents({ position, onPick }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, Math.max(map.getZoom(), 10));
    }
  }, [map, position]);

  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return position ? <Marker position={position} icon={pickerIcon} /> : null;
}

export default function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, setUser: setCurrentUser } = useAuth();
  const isOwn = !id || id === currentUser?._id;

  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [cropState, setCropState] = useState(null); // { mode: 'avatar' | 'banner', src: string }

  const openCropFile = (mode, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropState({ mode, src: reader.result });
    reader.readAsDataURL(file);
  };

  const handleSaveCropped = async (croppedFile) => {
    if (!cropState) return;
    setErr('');
    setMsg('');
    try {
      const fd = new FormData();
      fd.append(cropState.mode === 'banner' ? 'bannerFile' : 'avatarFile', croppedFile);
      const updated = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: fd,
        isFormData: true,
      });
      setProfile(updated);
      setCurrentUser(updated);
      setCropState(null);
      setMsg(cropState.mode === 'banner' ? 'Banner photo updated!' : 'Profile photo updated!');
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleRemovePhoto = async (mode) => {
    setErr('');
    setMsg('');
    try {
      const updated = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: mode === 'banner' ? { removeBanner: true } : { removeAvatar: true },
      });
      setProfile(updated);
      setCurrentUser(updated);
      setMsg(mode === 'banner' ? 'Banner photo removed.' : 'Profile photo removed.');
    } catch (e) {
      setErr(e.message);
    }
  };

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = isOwn ? await apiRequest('/auth/me') : await apiRequest(`/users/${id}`);
      setProfile(data);
      setForm({
        name: data.name || '',
        headline: data.headline || '',
        bio: data.bio || '',
        institution: data.institution || '',
        institutionType: data.institutionType || 'College',
        batchYear: data.batchYear || '',
        department: data.department || '',
        company: data.company || '',
        jobTitle: data.jobTitle || '',
        location: data.location || '',
        city: data.city || '',
        country: data.country || '',
        latitude: data.latitude ?? '',
        longitude: data.longitude ?? '',
        showOnMap: data.showOnMap !== false,
        skills: (data.skills || []).join(', '),
      });
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const [locSearch, setLocSearch] = useState('');
  const [locResults, setLocResults] = useState([]);
  const [locBusy, setLocBusy] = useState(false);

  const applyResolvedAddress = (lat, lng, addr = {}, displayName = '') => {
    const city =
      addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
    const country = addr.country || '';
    const summary = [city, country].filter(Boolean).join(', ') || displayName;
    setForm((prev) => ({
      ...prev,
      latitude: Number(lat).toFixed(6),
      longitude: Number(lng).toFixed(6),
      city,
      country,
      location: summary || prev.location,
    }));
  };

  const reverseGeocode = async (lat, lng) => {
    setLocBusy(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      applyResolvedAddress(lat, lng, data.address, data.display_name);
    } catch {
      setForm((prev) => ({
        ...prev,
        latitude: Number(lat).toFixed(6),
        longitude: Number(lng).toFixed(6),
      }));
    } finally {
      setLocBusy(false);
    }
  };

  const handleSearchAddress = async () => {
    if (!locSearch.trim()) return;
    setLocBusy(true);
    setErr('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(
          locSearch.trim()
        )}`
      );
      const list = await res.json();
      setLocResults(list || []);
      if (list?.length === 1) {
        const item = list[0];
        applyResolvedAddress(item.lat, item.lon, item.address, item.display_name);
        setLocResults([]);
      }
    } catch {
      setErr('Unable to search address right now.');
    } finally {
      setLocBusy(false);
    }
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setErr('Geolocation is not supported by your browser.');
      return;
    }
    setLocBusy(true);
    setErr('');
    navigator.geolocation.getCurrentPosition(
      (pos) => reverseGeocode(pos.coords.latitude, pos.coords.longitude),
      () => {
        setLocBusy(false);
        setErr('Unable to detect GPS location. Please allow location permission or search manually.');
      }
    );
  };

  useEffect(() => {
    loadProfile();
  }, [id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (avatarFile) fd.append('avatarFile', avatarFile);

      const updated = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: fd,
        isFormData: true,
      });
      setProfile(updated);
      setCurrentUser(updated);
      setEditing(false);
      setMsg('Profile updated successfully!');
    } catch (e) {
      setErr(e.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/auth/password', { method: 'PUT', body: pwForm });
      setPwForm({ currentPassword: '', newPassword: '' });
      setMsg('Password updated!');
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleConnect = async () => {
    try {
      await apiRequest(`/connections/request/${profile._id}`, { method: 'POST', body: {} });
      loadProfile();
    } catch (e) {
      setErr(e.message);
    }
  };

  if (loading) return <div className="container">Loading profile...</div>;
  if (!profile) return <div className="container alert-error">Profile not found.</div>;

  return (
    <div className="container fade-in" style={{ maxWidth: 920 }}>
      {msg && <div className="alert-success">{msg}</div>}
      {err && <div className="alert-error">{err}</div>}

      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <div
          className="relative h-40 sm:h-52 md:h-60 w-full overflow-hidden"
          style={{
            background: profile.banner
              ? '#0F172A'
              : 'linear-gradient(120deg, var(--navy-900), var(--navy-600))',
          }}
        >
          {profile.banner && (
            <img
              src={resolveMediaUrl(profile.banner)}
              alt={`${profile.name} banner`}
              className="h-full w-full object-cover"
            />
          )}
          {isOwn && (
            <div className="absolute right-3 top-3 flex flex-wrap gap-2">
              <label className="btn btn-outline btn-sm cursor-pointer bg-black/70 text-white border-white/25 hover:bg-black/90">
                <Camera size={14} />
                <span>{profile.banner ? 'Change Banner' : 'Add Banner'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    openCropFile('banner', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {profile.banner && (
                <>
                  <button
                    type="button"
                    onClick={() => setCropState({ mode: 'banner', src: resolveMediaUrl(profile.banner) })}
                    className="btn btn-outline btn-sm bg-black/70 text-white border-white/25 hover:bg-black/90"
                  >
                    Reposition
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto('banner')}
                    className="btn btn-outline btn-sm bg-black/70 text-red-300 border-white/25 hover:bg-black/90 px-2"
                    title="Remove Banner"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div style={{ padding: '0 24px 24px', marginTop: -46 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
              <div className="relative shrink-0">
                <div className="rounded-full ring-4 ring-[var(--bg-card)]">
                  <Avatar src={profile.avatar} name={profile.name} size={96} />
                </div>
                {isOwn && (
                  <div className="mt-2 flex items-center justify-center gap-1">
                    <label
                      title="Upload & Crop Profile Photo"
                      className="btn btn-outline btn-sm cursor-pointer px-2 py-1 text-xs"
                    >
                      <Camera size={12} />
                      <span>Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          openCropFile('avatar', e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {profile.avatar && (
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto('avatar')}
                        title="Remove Profile Photo"
                        className="btn btn-outline btn-sm px-2 py-1 text-xs text-red-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div style={{ paddingBottom: 4 }}>
                <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--navy-900)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>{profile.name}</span>
                  <VerifiedBadge status={profile.verificationStatus} />
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                  {profile.headline || `${profile.jobTitle || 'Alumni'} ${profile.company ? `at ${profile.company}` : ''}`}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {isOwn ? (
                <button className="btn btn-outline" onClick={() => setEditing(!editing)}>
                  {editing ? 'Cancel Edit' : 'Edit Profile'}
                </button>
              ) : (
                <>
                  {!profile.connection && (
                    <button className="btn btn-primary" onClick={handleConnect}>
                      <UserPlus size={16} /> Connect
                    </button>
                  )}
                  {profile.connection?.status === 'pending' && (
                    <span className="badge badge-warning">Request Pending</span>
                  )}
                  {profile.connection?.status === 'accepted' && (
                    <span className="badge badge-success">Connected</span>
                  )}
                  <button className="btn btn-outline" onClick={() => navigate(`/messages?user=${profile._id}`)}>
                    <MessageSquare size={16} /> Message
                  </button>
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 18, fontSize: 14, color: 'var(--text-muted)' }}>
            {profile.institution && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <GraduationCap size={16} color="var(--navy-700)" />
                {profile.institution} {profile.batchYear ? `(${profile.batchYear})` : ''}
              </span>
            )}
            {profile.company && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Briefcase size={16} color="var(--navy-700)" />
                {profile.jobTitle ? `${profile.jobTitle}, ` : ''}{profile.company}
              </span>
            )}
            {profile.location && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} color="var(--navy-700)" />
                {profile.location}
              </span>
            )}
          </div>
        </div>
      </div>

      {editing ? (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 16 }}>
            Edit Your Profile
          </h2>
          <form onSubmit={handleSave} style={{ display: 'grid', gap: 14 }}>
            <div className="grid-2">
              <div>
                <label className="label">Full Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Profile Photo</label>
                <input className="input" type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files[0])} />
              </div>
            </div>

            <div>
              <label className="label">Headline</label>
              <input className="input" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
            </div>

            <div>
              <label className="label">About / Bio</label>
              <textarea className="textarea" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>

            <div className="grid-3">
              <div>
                <label className="label">Institution</label>
                <input className="input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
              </div>
              <div>
                <label className="label">Batch Year</label>
                <input className="input" value={form.batchYear} onChange={(e) => setForm({ ...form, batchYear: e.target.value })} />
              </div>
              <div>
                <label className="label">Department</label>
                <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label className="label">Company</label>
                <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </div>
              <div>
                <label className="label">Job Title</label>
                <input className="input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
              </div>
              <div>
                <label className="label">Location</label>
                <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="label">Skills (comma-separated)</label>
              <input className="input" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, Node.js, Leadership" />
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="title-4 flex items-center gap-1.5">
                    <MapPin size={15} /> Live Location for Global Alumni Map
                  </div>
                  <div className="caption-4 text-[var(--text-secondary)]">
                    Use GPS, search an address, or click on the map to set your exact coordinates
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleDetectGps} disabled={locBusy} className="btn btn-outline btn-sm">
                    <Crosshair size={14} /> {locBusy ? 'Locating...' : 'Use GPS'}
                  </button>
                  {form.latitude !== '' && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, latitude: '', longitude: '', city: '', country: '' }))
                      }
                      className="btn btn-outline btn-sm"
                    >
                      Clear Coordinates
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="Search city or address (e.g. Bengaluru, India)"
                  value={locSearch}
                  onChange={(e) => setLocSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchAddress();
                    }
                  }}
                />
                <button type="button" onClick={handleSearchAddress} disabled={locBusy} className="btn btn-primary btn-sm shrink-0">
                  <Search size={14} /> Find
                </button>
              </div>

              {locResults.length > 0 && (
                <div className="space-y-1 max-h-36 overflow-y-auto rounded-lg border border-[var(--border-subtle)] p-2">
                  {locResults.map((item) => (
                    <button
                      key={item.place_id}
                      type="button"
                      onClick={() => {
                        applyResolvedAddress(item.lat, item.lon, item.address, item.display_name);
                        setLocResults([]);
                      }}
                      className="block w-full text-left rounded px-2 py-1.5 text-xs hover:bg-[var(--bg-elevated)]"
                    >
                      {item.display_name}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid-2">
                <div>
                  <label className="label">City</label>
                  <input className="input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Bengaluru" />
                </div>
                <div>
                  <label className="label">Country</label>
                  <input className="input" value={form.country || ''} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="India" />
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <label className="label">Latitude</label>
                  <input className="input" value={form.latitude ?? ''} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="12.9716" />
                </div>
                <div>
                  <label className="label">Longitude</label>
                  <input className="input" value={form.longitude ?? ''} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="77.5946" />
                </div>
              </div>

              <div className="relative isolate z-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                <MapContainer
                  center={
                    form.latitude !== '' && form.longitude !== ''
                      ? [Number(form.latitude), Number(form.longitude)]
                      : [20, 77]
                  }
                  zoom={form.latitude !== '' ? 10 : 3}
                  scrollWheelZoom
                  style={{ height: '220px', width: '100%', zIndex: 1 }}
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <LocationMapEvents
                    position={
                      form.latitude !== '' && form.longitude !== '' && !Number.isNaN(Number(form.latitude))
                        ? [Number(form.latitude), Number(form.longitude)]
                        : null
                    }
                    onPick={(lat, lng) => reverseGeocode(lat, lng)}
                  />
                </MapContainer>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showOnMap !== false}
                  onChange={(e) => setForm({ ...form, showOnMap: e.target.checked })}
                  style={{ width: 'auto' }}
                />
                <span>Share my live location on the Global Alumni Map (visible to other alumni)</span>
              </label>
            </div>

            <button className="btn btn-primary" type="submit" style={{ justifySelf: 'start' }}>
              <Save size={16} /> Save Profile
            </button>
          </form>
        </div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 10 }}>About</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', whiteSpace: 'pre-line' }}>
              {profile.bio || 'No bio added yet.'}
            </p>
            {profile.skills?.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Skills</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {profile.skills.map((s) => (
                    <span key={s} className="badge">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 10 }}>Academic & Role</h3>
            <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
              <div><strong>Institution:</strong> {profile.institution || '—'}</div>
              <div><strong>Type:</strong> {profile.institutionType || '—'}</div>
              <div><strong>Batch Year:</strong> {profile.batchYear || '—'}</div>
              <div><strong>Department:</strong> {profile.department || '—'}</div>
              <div><strong>Role on CircleBack:</strong> <span className="badge">{profile.role}</span></div>
            </div>
          </div>
        </div>
      )}

      {isOwn && (
        <div className="card" style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 12 }}>Security</h3>
          <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label className="label">Current Password</label>
              <input className="input" type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label className="label">New Password</label>
              <input className="input" type="password" required minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
            </div>
            <button className="btn btn-outline" type="submit">Update Password</button>
          </form>
        </div>
      )}
      {cropState && (
        <ImageCropModal
          imageSrc={cropState.src}
          aspectRatio={cropState.mode === 'banner' ? 3 : 1}
          circular={cropState.mode === 'avatar'}
          outputWidth={cropState.mode === 'banner' ? 1200 : 500}
          fileName={cropState.mode === 'banner' ? 'banner.jpg' : 'avatar.jpg'}
          title={cropState.mode === 'banner' ? 'Crop & Reposition Banner Photo' : 'Crop & Reposition Profile Photo'}
          onCancel={() => setCropState(null)}
          onSave={handleSaveCropped}
        />
      )}
    </div>
  );
}
