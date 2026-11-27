import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Check, Edit3, LogOut, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLoadingState } from '../components/BrandLogo';
import { supabase } from '../lib/supabase';
import {
  createUserAddress,
  deleteUserAddress,
  fetchUserAddresses,
  fetchUserProfile,
  setDefaultUserAddress,
  updateUserAddress,
} from '../lib/checkout';
import type { SavedAddress } from '../types/store';

export function AccountPage() {
  const { user, authLoading, logout, showToast } = useStore();
  const location = useLocation();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);

  const [aName, setAName] = useState('');
  const [aPhone, setAPhone] = useState('');
  const [aLine1, setALine1] = useState('');
  const [aLine2, setALine2] = useState('');
  const [aCity, setACity] = useState('');
  const [aState, setAState] = useState('');
  const [aPincode, setAPincode] = useState('');
  const [aIsDefault, setAIsDefault] = useState(false);

  const loadAddresses = useCallback(async (userId: string) => {
    setAddressesLoading(true);
    try {
      const list = await fetchUserAddresses(userId);
      setAddresses(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load addresses', 'error');
    } finally {
      setAddressesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone || '');

    fetchUserProfile(user.id).then((profile) => {
      if (profile.fullName && !user.name) setName(profile.fullName);
      if (profile.phone && !user.phone) setPhone(profile.phone);
    });

    loadAddresses(user.id);
  }, [user, loadAddresses]);

  if (authLoading) return <BrandLoadingState label="LOADING ACCOUNT" />;
  if (!user) {
    const returnUrl = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/signin?redirect=${encodeURIComponent(returnUrl)}`}
        state={{ from: returnUrl }}
        replace
      />
    );
  }

  const resetAddressForm = () => {
    setEditingAddressId(null);
    setAName('');
    setAPhone('');
    setALine1('');
    setALine2('');
    setACity('');
    setAState('');
    setAPincode('');
    setAIsDefault(false);
    setAddrFormOpen(false);
  };

  const openNewAddressForm = () => {
    if (addrFormOpen && editingAddressId === null) {
      resetAddressForm();
      return;
    }
    setEditingAddressId(null);
    setAName(name || user.name || '');
    setAPhone(phone || user.phone || '');
    setALine1('');
    setALine2('');
    setACity('');
    setAState('');
    setAPincode('');
    setAIsDefault(addresses.length === 0);
    setAddrFormOpen(true);
  };

  const openEditAddressForm = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAName(addr.fullName);
    setAPhone(addr.phone);
    setALine1(addr.line1);
    setALine2(addr.line2 || '');
    setACity(addr.city);
    setAState(addr.state);
    setAPincode(addr.pincode);
    setAIsDefault(addr.isDefault);
    setAddrFormOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      showToast('Name cannot be empty.', 'error');
      return;
    }
    if (!supabase) {
      showToast('Supabase env missing', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: cleanName,
          phone: phone.trim() || null,
        },
      });
      if (error) {
        showToast(error.message || 'Could not update profile', 'error');
      } else if (data.user) {
        // Best-effort sync to profiles table if present
        await supabase
          .from('profiles')
          .update({ full_name: cleanName, phone: phone.trim() || null })
          .eq('id', user.id);
        showToast('Profile updated');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(aPincode.trim())) {
      showToast('Please enter a valid 6-digit pincode', 'error');
      return;
    }

    setSavingAddress(true);
    try {
      if (editingAddressId) {
        await updateUserAddress(user.id, editingAddressId, {
          fullName: aName,
          phone: aPhone,
          line1: aLine1,
          line2: aLine2,
          city: aCity,
          state: aState,
          pincode: aPincode,
          isDefault: aIsDefault,
        });
        showToast('Address updated');
      } else {
        await createUserAddress(user.id, {
          fullName: aName,
          phone: aPhone,
          line1: aLine1,
          line2: aLine2,
          city: aCity,
          state: aState,
          pincode: aPincode,
          isDefault: aIsDefault || addresses.length === 0,
        });
        showToast('Address saved');
      }
      resetAddressForm();
      await loadAddresses(user.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await deleteUserAddress(user.id, id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (editingAddressId === id) resetAddressForm();
      showToast('Address removed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove address', 'error');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultUserAddress(user.id, id);
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === id })).sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
      );
      showToast('Default address updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to set default address', 'error');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
      <div className="border-b border-zinc-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1">
            {user.email}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            My Account
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0A0A0A] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#0A0A0A] hover:text-white transition-colors"
          >
            <Package className="h-4 w-4" />
            My Orders
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-zinc-300 text-xs font-bold uppercase tracking-[0.14em] text-zinc-600 hover:text-[#DC2626] hover:border-[#DC2626] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Profile Form */}
        <section className="lg:col-span-5 bg-[#F5F5F5] border border-zinc-200 p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
            Athlete Profile
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                Email
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-3.5 py-2.5 bg-zinc-100 border border-zinc-200 text-sm text-zinc-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        {/* Saved Addresses */}
        <section className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Saved Addresses ({addresses.length})
            </h2>
            <button
              type="button"
              onClick={openNewAddressForm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {addrFormOpen && editingAddressId === null ? 'Cancel' : 'Add Address'}
            </button>
          </div>

          {addrFormOpen && (
            <form onSubmit={handleSaveAddress} className="p-6 border border-zinc-300 bg-[#F5F5F5] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0A0A0A]">
                  {editingAddressId ? 'Edit Address' : 'New Address'}
                </h3>
                {editingAddressId && (
                  <button
                    type="button"
                    onClick={resetAddressForm}
                    className="text-xs font-semibold uppercase tracking-wider text-zinc-500 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name"
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  className="px-3.5 py-2.5 bg-white border border-zinc-300 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={aPhone}
                  onChange={(e) => setAPhone(e.target.value)}
                  className="px-3.5 py-2.5 bg-white border border-zinc-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Address Line 1"
                  value={aLine1}
                  onChange={(e) => setALine1(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2.5 bg-white border border-zinc-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="Address Line 2 (Optional)"
                  value={aLine2}
                  onChange={(e) => setALine2(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2.5 bg-white border border-zinc-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={aCity}
                  onChange={(e) => setACity(e.target.value)}
                  className="px-3.5 py-2.5 bg-white border border-zinc-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={aState}
                  onChange={(e) => setAState(e.target.value)}
                  className="px-3.5 py-2.5 bg-white border border-zinc-300 text-sm"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="6-Digit Pincode"
                  value={aPincode}
                  onChange={(e) => setAPincode(e.target.value.replace(/\D/g, ''))}
                  className="px-3.5 py-2.5 bg-white border border-zinc-300 text-sm tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={aIsDefault}
                  onChange={(e) => setAIsDefault(e.target.checked)}
                  className="h-4 w-4 accent-[#0A0A0A] border-zinc-300"
                />
                Set as default address
              </label>
              <button
                type="submit"
                disabled={savingAddress}
                className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50"
              >
                {savingAddress ? 'Saving...' : editingAddressId ? 'Update Address' : 'Save Address'}
              </button>
            </form>
          )}

          {addressesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-36 bg-zinc-100 border border-zinc-200 animate-pulse" />
              <div className="h-36 bg-zinc-100 border border-zinc-200 animate-pulse" />
            </div>
          ) : addresses.length === 0 ? (
            <div className="p-8 border border-zinc-200 text-sm text-zinc-500">
              No saved addresses yet. Add one for faster checkout.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div key={addr.id} className="p-5 border border-zinc-200 flex flex-col justify-between gap-4">
                  <div className="text-sm space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0A0A0A]">{addr.fullName}</span>
                      {addr.isDefault && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#0A0A0A] text-white">
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-600">{addr.line1}</p>
                    {addr.line2 && <p className="text-zinc-600">{addr.line2}</p>}
                    <p className="text-zinc-600">
                      {addr.city}, {addr.state} — {addr.pincode}
                    </p>
                    <p className="text-zinc-500 text-xs">{addr.phone}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-zinc-100">
                    <button
                      type="button"
                      onClick={() => openEditAddressForm(addr)}
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-700 hover:text-[#0A0A0A] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-700 hover:text-[#0A0A0A] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-500 hover:text-[#DC2626] cursor-pointer ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
