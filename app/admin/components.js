'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatBeneficiaryId } from '@/lib/beneficiary-id';
import {
  Heart,
  LayoutDashboard,
  UsersRound,
  CalendarDays,
  Settings,
  LogOut,
  ArrowLeft,
  Plus,
  Upload,
  Download,
  Eye,
  EyeOff,
} from 'lucide-react';

export function AdminShell({ children, active = 'dashboard', email }) {
  const router = useRouter();
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }
  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <Link className="brand admin-brand" href="/admin">
          <img className="brand-logo" src="/api/media/logo" alt="Ekow Prince Ministries" />
        </Link>
        <div className="portal-label">ADMIN PORTAL</div>
        <nav>
          <Link className={active === 'dashboard' ? 'active' : ''} href="/admin">
            <LayoutDashboard size={18} /> Dashboard
          </Link>
          <Link className={active === 'records' ? 'active' : ''} href="/admin/records">
            <UsersRound size={18} /> Widow records
          </Link>
          <Link className={active === 'events' ? 'active' : ''} href="/admin/events">
            <CalendarDays size={18} /> Events & news
          </Link>
          <Link className={active === 'settings' ? 'active' : ''} href="/admin/settings">
            <Settings size={18} /> Settings
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <span>
            Signed in as
            <br />
            <b>{email}</b>
          </span>
          <button onClick={logout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <span>
            EKOW PRINCE MINISTRIES <b>/</b> ADMIN PORTAL
          </span>
          <Link href="/">View website ↗</Link>
        </div>
        {children}
      </div>
    </div>
  );
}
export function LoginForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) setError(result.error);
      else {
        router.push('/admin');
        router.refresh();
      }
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="form-stack">
      <label>
        Email address
        <input
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="username"
          required
        />
      </label>
      <div className="password-control">
        <label htmlFor="admin-password">Password</label>
        <div className="password-field">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-dark wide" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in to portal'} <span>→</span>
      </button>
    </form>
  );
}
const blank = {
  full_name: '',
  dob: '',
  phone: '',
  community: '',
  address: '',
  occupation: '',
  denomination: '',
  emergency_name: '',
  emergency_relationship: '',
  emergency_phone: '',
  status: 'Active',
  notes: '',
  number_of_children: '',
  children_names: [],
  gender: '',
  emergency_priority: 'None',
};
async function resizeCameraPhoto(file) {
  const imageUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Unable to read camera photo.'));
      image.src = imageUrl;
    });
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to prepare camera photo.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new Error('Unable to prepare camera photo.');
    return new File([blob], 'camera-photo.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export function RecordForm({ record }) {
  const [data, setData] = useState(
      record
        ? { ...record, gender: ['Female', 'Male'].includes(record.gender) ? record.gender : '' }
        : blank
    ),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  function field(name) {
    return {
      value: data[name] ?? '',
      onChange: (e) => setData({ ...data, [name]: e.target.value }),
    };
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const cameraPhoto = e.currentTarget.elements.camera_photo?.files?.[0];
      let photo = cameraPhoto || e.currentTarget.elements.profile_photo?.files?.[0];
      if (cameraPhoto && cameraPhoto.size > 4 * 1024 * 1024) {
        try {
          photo = await resizeCameraPhoto(cameraPhoto);
        } catch {
          setError('Unable to prepare the camera photo. Please try another photo.');
          return;
        }
      }
      if (photo && photo.size > 4 * 1024 * 1024) {
        setError('Choose a profile photo up to 4 MB.');
        return;
      }
      const payload = {
        ...data,
        children_names: (data.children_names || []).slice(0, Number(data.number_of_children) || 0),
      };
      const form = new FormData();
      form.append('record', JSON.stringify(payload));
      if (photo) form.append('profile_photo', photo);
      const res = await fetch(record ? `/api/records/${record.id}` : '/api/records', {
        method: record ? 'PUT' : 'POST',
        body: form,
      });
      const result = await res.json();
      if (!res.ok) setError(result.error);
      else {
        router.push(`/admin/records/${result.id}`);
        router.refresh();
      }
    } catch {
      setError('Unable to save. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="record-form">
      <div className="form-panel">
        <div className="panel-heading">
          <div>
            <span>01 / PERSONAL DETAILS</span>
            <h2>About the beneficiary</h2>
            <p>Start with the essential information.</p>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Beneficiary ID
            <input
              value={record ? formatBeneficiaryId(record.id) : 'Generated when the record is saved'}
              readOnly
              aria-describedby="beneficiary-id-help"
            />
            <small id="beneficiary-id-help">
              Each beneficiary receives a unique ID automatically.
            </small>
          </label>
          <fieldset className="full photo-picker">
            <legend>
              Profile photo <span className="optional-label">Optional</span>
            </legend>
            {record?.has_photo && (
              <div className="current-profile-photo">
                <img
                  className="profile-photo"
                  src={`/api/records/${record.id}/photo`}
                  alt="Current profile photo"
                  width={88}
                  height={88}
                />
                <span>Current photo</span>
              </div>
            )}
            <div className="photo-picker-options">
              <label>
                Take a photo
                <input
                  type="file"
                  name="camera_photo"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={(e) => {
                    if (e.target.files?.length) e.target.form.elements.profile_photo.value = '';
                  }}
                />
              </label>
              <label>
                Choose from files
                <input
                  type="file"
                  name="profile_photo"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    if (e.target.files?.length) e.target.form.elements.camera_photo.value = '';
                  }}
                />
              </label>
            </div>
            <small>
              {record
                ? 'Choose a new photo to replace the current one, or leave both fields empty to keep it. '
                : 'Choose one photo. '}
              JPG, PNG or WebP, up to 4 MB. Larger camera photos will be resized. Only authorised
              staff can view it. Camera availability depends on your device.
            </small>
          </fieldset>
          <label>
            Full name <em>*</em>
            <input {...field('full_name')} required placeholder="Enter full name" />
          </label>
          <label>
            Gender <em>*</em>
            <select {...field('gender')} required>
              <option value="" disabled>
                Select gender
              </option>
              <option>Female</option>
              <option>Male</option>
            </select>
          </label>
          <label>
            Date of birth <em>*</em>
            <input
              {...field('dob')}
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              required
            />
            <small>Age is calculated automatically.</small>
          </label>
          <label>
            Phone number <em>*</em>
            <input {...field('phone')} required placeholder="e.g. 024 000 0000" />
          </label>
          <label>
            Occupation <span className="optional-label">Optional</span>
            <input {...field('occupation')} maxLength={200} placeholder="Enter occupation" />
          </label>
          <label>
            Denomination <span className="optional-label">Optional</span>
            <input {...field('denomination')} maxLength={200} placeholder="Enter denomination" />
          </label>
          <label>
            Community
            <input {...field('community')} placeholder="Community or town" />
          </label>
          <label className="full">
            Residential address
            <input {...field('address')} placeholder="Enter address or digital address" />
          </label>
        </div>
      </div>
      <div className="form-panel">
        <div className="panel-heading">
          <div>
            <span>02 / FAMILY DETAILS</span>
            <h2>Children</h2>
            <p>Add the number of children and their names if known.</p>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Number of children
            <input
              type="number"
              min="0"
              max="50"
              step="1"
              {...field('number_of_children')}
              placeholder="Enter number of children"
            />
            <small>Leave blank if not recorded.</small>
          </label>
        </div>
        {Number.isInteger(Number(data.number_of_children)) &&
          data.number_of_children !== '' &&
          data.number_of_children !== null &&
          Number(data.number_of_children) > 0 &&
          Number(data.number_of_children) <= 50 && (
            <div className="form-grid children-fields">
              {Array.from({ length: Number(data.number_of_children) }, (_, i) => (
                <label key={i}>
                  Child {i + 1} name
                  <input
                    value={data.children_names?.[i] || ''}
                    onChange={(e) => {
                      const names = Array.from(
                        { length: Number(data.number_of_children) },
                        (_, index) => data.children_names?.[index] || ''
                      );
                      names[i] = e.target.value;
                      setData({ ...data, children_names: names });
                    }}
                    placeholder="Enter name if known"
                    maxLength={200}
                  />
                </label>
              ))}
            </div>
          )}
      </div>
      <div className="form-panel">
        <div className="panel-heading">
          <div>
            <span>03 / EMERGENCY CONTACT</span>
            <h2>Someone we can reach</h2>
            <p>Contact details for a trusted person.</p>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Contact name <em>*</em>
            <input {...field('emergency_name')} required placeholder="Full name" />
          </label>
          <label>
            Relationship
            <input {...field('emergency_relationship')} placeholder="e.g. daughter, neighbour" />
          </label>
          <label>
            Contact phone <em>*</em>
            <input {...field('emergency_phone')} required placeholder="Phone number" />
          </label>
        </div>
      </div>
      <div className="form-panel">
        <div className="panel-heading">
          <div>
            <span>04 / CASE DETAILS</span>
            <h2>Support information</h2>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Case status
            <select {...field('status')}>
              <option>Active</option>
              <option>Under review</option>
              <option>Temporarily inactive</option>
              <option>No longer receiving support</option>
            </select>
          </label>
          <label>
            Emergency response priority
            <select {...field('emergency_priority')}>
              <option>None</option>
              <option>Urgent</option>
              <option>Critical</option>
            </select>
            <small>Flag people needing follow-up. Keep details in internal notes.</small>
          </label>
          <label className="full">
            Internal notes
            <textarea {...field('notes')} rows="4" placeholder="Add any helpful notes" />
          </label>
        </div>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <Link href={record ? `/admin/records/${record.id}` : '/admin/records'}>Cancel</Link>
        <button className="button button-dark" disabled={busy}>
          {busy ? 'Saving…' : 'Save record'} <span>→</span>
        </button>
      </div>
    </form>
  );
}
export function RecordActions({ id, kind }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  async function assistance(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/records/${id}/assistance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error);
      else {
        e.target.reset();
        router.refresh();
      }
    } catch {
      setError('Unable to save assistance.');
    } finally {
      setBusy(false);
    }
  }
  async function upload(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/records/${id}/attachments`, {
        method: 'POST',
        body: new FormData(e.currentTarget),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error);
      else {
        e.target.reset();
        router.refresh();
      }
    } catch {
      setError('Unable to upload.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {kind === 'assistance' ? (
        <form className="compact-form benefit-form" onSubmit={assistance}>
          <h3>Record a benefit</h3>
          <p>Add support provided to this beneficiary.</p>
          <label>
            Date
            <input
              type="date"
              name="assistance_date"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
            />
          </label>
          <label>
            Type
            <select name="type" required>
              <option>Food</option>
              <option>Clothing</option>
              <option>Cash assistance</option>
              <option>Medical care</option>
              <option>School support</option>
              <option>Household items</option>
              <option>Emergency support</option>
              <option>Transportation</option>
              <option>Other</option>
            </select>
          </label>
          <label>
            Details
            <textarea name="description" rows="2" placeholder="What support was provided?" />
          </label>
          <button className="button button-dark" disabled={busy}>
            <Plus size={16} /> Add benefit
          </button>
        </form>
      ) : (
        <form className="form-panel compact-form" onSubmit={upload}>
          <h3>Upload a document or photo</h3>
          <p>Keep relevant files together with this record.</p>
          <label>
            Choose a file
            <input
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              required
            />
            <small>JPG, PNG, WebP or PDF. Maximum 5 MB.</small>
          </label>
          <button className="button button-outline" disabled={busy}>
            <Upload size={16} /> Upload file
          </button>
        </form>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function ArchiveRecordButton({ id, name, restore = false }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const router = useRouter();
  async function changeState() {
    if (
      !restore &&
      !window.confirm(
        `Delete ${name}'s record? It will be moved to archived records and can be restored later.`
      )
    )
      return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/records/${id}`, { method: restore ? 'PATCH' : 'DELETE' });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Unable to update record.');
        return;
      }
      if (!restore) router.push('/admin/records');
      router.refresh();
    } catch {
      setError('Unable to update record. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="archive-action">
      <button
        type="button"
        onClick={changeState}
        disabled={busy}
        className={restore ? 'button button-outline' : 'button button-danger'}
      >
        {busy ? 'Please wait…' : restore ? 'Restore' : 'Delete record'}
      </button>
      {error && (
        <span className="archive-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
