import React, { useState, useEffect } from 'react';
import CountryFlag, { COUNTRY_OPTIONS, normalizeCountryName } from '../components/CountryFlag';

const PRESET_AVATARS = [
  'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Knight',
  'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=King',
  'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Queen',
  'https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Rook',
  'https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=Tal',
  'https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=Fischer',
];

export default function ProfilePage({ user, onUpdateUser, onOpenAuth }) {
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [country, setCountry] = useState(normalizeCountryName(user?.country || 'India'));
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const [stats, setStats] = useState({
    total_games: 0,
    average_accuracy: 0,
  });

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setEmail(user.email || '');
      setCountry(normalizeCountryName(user.country || 'India'));
      setBio(user.bio || '');
      setAvatar(user.avatar || '');

      fetch(`/api/v1/users/profile?user_id=${encodeURIComponent(user.user_id)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.profile?.stats) {
            setStats(d.profile.stats);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 2) {
      setProfileErr('Image file must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCountryChange(newCountry) {
    setCountry(newCountry);
    if (!user) return;
    onUpdateUser({ ...user, country: newCountry });
    try {
      await fetch('/api/v1/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.user_id,
          country: newCountry,
        }),
      });
    } catch {}
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!user) return;
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await fetch('/api/v1/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.user_id,
          username,
          email,
          avatar,
          country,
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.detail || 'Could not update profile');
      }
      if (data.user) {
        onUpdateUser(data.user);
        setProfileMsg('Profile saved.');
      }
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (!user) return;
    setPwdMsg('');
    setPwdErr('');

    if (!oldPassword) {
      setPwdErr('Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      setPwdErr('New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('New password and confirmation do not match.');
      return;
    }

    setSavingPwd(true);
    try {
      const res = await fetch('/api/v1/users/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.user_id,
          old_password: oldPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.detail || 'Password update failed');
      }
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('Password updated.');
      setTimeout(() => {
        setPwdModalOpen(false);
        setPwdMsg('');
      }, 900);
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  }

  if (!user) {
    return (
      <div
        className="max-w-xl mx-auto mt-16 bg-white border rounded-2xl p-8 text-center shadow-sm space-y-4"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div
          className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center font-bold text-2xl"
          style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
        >
          ?
        </div>
        <h2 className="font-grotesk font-bold text-2xl">Sign In to View Profile</h2>
        <p className="text-xs opacity-75 max-w-sm mx-auto">
          Sign in or create an account to customize your profile picture, country flag, and bio.
        </p>
        <button
          onClick={onOpenAuth}
          style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
          className="px-6 py-3 rounded-xl font-bold text-sm shadow cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-10">
      <div
        className="bg-white border rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="flex items-center gap-4">
          {avatar ? (
            <img
              src={avatar}
              alt={username}
              className="w-20 h-20 rounded-2xl object-cover border-2 shadow-sm"
              style={{ borderColor: 'var(--theme-deep)' }}
            />
          ) : (
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center font-bold text-3xl shadow-sm"
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            >
              {(username || 'U')[0].toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-grotesk font-bold text-2xl">{username || user.username}</h1>
              <CountryFlag country={country} className="w-6 h-4" />
            </div>
            <p className="text-xs opacity-75 mt-1 max-w-md">
              {bio || 'No bio added yet.'}
            </p>
          </div>
        </div>

        <div className="flex gap-3 text-center">
          <div
            className="px-4 py-2.5 rounded-xl border"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            <span className="text-[11px] opacity-70 block">Rating</span>
            <span className="font-grotesk font-bold text-lg">{user.rating || 1200}</span>
          </div>
          <div
            className="px-4 py-2.5 rounded-xl border"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            <span className="text-[11px] opacity-70 block">Games</span>
            <span className="font-grotesk font-bold text-lg">{stats.total_games || 0}</span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white border rounded-2xl p-6 shadow-sm space-y-5"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-grotesk font-bold text-lg">Edit Profile</h2>
          <button
            type="button"
            onClick={() => {
              setPwdErr('');
              setPwdMsg('');
              setPwdModalOpen(true);
            }}
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            className="px-3.5 py-2 rounded-xl border text-xs font-bold hover:opacity-90 cursor-pointer"
          >
            Change Password
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold block">Avatar</label>
          <div className="flex flex-wrap items-center gap-3">
            <label
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer hover:opacity-90"
            >
              Upload Photo
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            {avatar && (
              <button
                type="button"
                onClick={() => setAvatar('')}
                className="text-xs font-semibold underline opacity-75 cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            {PRESET_AVATARS.map((url, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setAvatar(url)}
                className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                  avatar === url ? 'scale-105' : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  borderColor: avatar === url ? 'var(--theme-deep)' : 'var(--theme-mid)',
                }}
              >
                <img src={url} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold block mb-1">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Country / Flag</label>
            <div className="flex items-center gap-2.5">
              <div
                className="px-3 py-2.5 rounded-xl border flex items-center justify-center"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              >
                <CountryFlag country={country} className="w-6 h-4" />
              </div>
              <select
                value={country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          />
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell other players a bit about yourself..."
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          />
        </div>

        {profileErr && <p className="text-xs text-red-600 font-bold">{profileErr}</p>}
        {profileMsg && <p className="text-xs text-emerald-700 font-bold">{profileMsg}</p>}

        <button
          type="submit"
          disabled={savingProfile}
          style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
          className="px-6 py-2.5 rounded-xl font-bold text-xs shadow cursor-pointer"
        >
          {savingProfile ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {pwdModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleChangePassword}
            className="bg-white border rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            style={{ borderColor: 'var(--theme-mid)', color: 'var(--theme-deep)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-grotesk font-bold text-lg">Change Password</h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold opacity-60 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">Current Password</label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              />
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 4 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              />
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              />
            </div>

            {pwdErr && <p className="text-xs text-red-600 font-bold">{pwdErr}</p>}
            {pwdMsg && <p className="text-xs text-emerald-700 font-bold">{pwdMsg}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--theme-mid)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPwd}
                style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
                className="px-5 py-2 rounded-xl font-bold text-xs shadow cursor-pointer"
              >
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
