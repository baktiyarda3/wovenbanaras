import React, { useState } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { Address } from "../../../types";
import { MapPin, Plus, Trash2, Edit2, ShieldAlert, Check, CheckCircle2 } from "lucide-react";

export const AddressesTab: React.FC = () => {
  const { user, addUserAddress, updateUserAddress, deleteUserAddress, setDefaultUserAddress } = useApp();

  const addresses = user ? user.addresses || [] : [];

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [altMobile, setAltMobile] = useState("");
  const [pincode, setPincode] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("India");
  const [type, setType] = useState<Address["type"]>("Home");
  const [isDefault, setIsDefault] = useState(false);

  const resetForm = () => {
    setName("");
    setMobile("");
    setAltMobile("");
    setPincode("");
    setHouseNumber("");
    setStreet("");
    setLandmark("");
    setArea("");
    setCity("");
    setState("");
    setCountry("India");
    setType("Home");
    setIsDefault(false);
    setIsEditing(false);
    setEditingId(null);
  };

  const handleEditClick = (addr: Address) => {
    setEditingId(addr.id);
    setName(addr.name);
    setMobile(addr.mobile);
    setAltMobile(addr.altMobile || "");
    setPincode(addr.pincode);
    setHouseNumber(addr.houseNumber);
    setStreet(addr.street);
    setLandmark(addr.landmark || "");
    setArea(addr.area);
    setCity(addr.city);
    setState(addr.state);
    setCountry(addr.country);
    setType(addr.type);
    setIsDefault(addr.isDefault);
    setIsEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const addressData = {
      name,
      mobile,
      altMobile: altMobile || null,
      pincode,
      houseNumber,
      street,
      landmark: landmark || null,
      area,
      city,
      state,
      country,
      type,
      isDefault
    };

    if (editingId) {
      await updateUserAddress(editingId, addressData);
    } else {
      await addUserAddress(addressData);
    }
    resetForm();
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="pb-4 border-b border-luxury-border/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
            <span>SAVED COORDINATES ADDRESS BOOK</span>
          </h3>
          <p className="text-[10px] text-gray-400 mt-1">Manage multiple dispatch locations and default billing coordinates.</p>
        </div>
        {!isEditing && (
          <button
            onClick={() => {
              resetForm();
              setIsEditing(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-bold text-[9px] tracking-widest uppercase transition-colors"
          >
            <Plus size={11} />
            <span>ADD NEW ADDRESS</span>
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="bg-luxury-cream/15 p-6 border border-luxury-border/50 rounded-xl space-y-5 animate-fade-in">
          <div className="flex justify-between items-center pb-3 border-b border-luxury-border/30">
            <h4 className="text-[10px] tracking-widest text-luxury-black font-bold uppercase">
              {editingId ? "REDEFINE ADDRESS COORDINATES" : "GENERATE NEW ADDRESS ENTRY"}
            </h4>
            <button
              type="button"
              onClick={resetForm}
              className="text-[9px] text-gray-400 hover:text-luxury-black uppercase tracking-widest font-bold"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">CONSIGNEE FULL NAME</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Aditi Sharma"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">CONTACT TELEPHONE</label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                placeholder="e.g. +91 99999 88888"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">ALTERNATE TELEPHONE (OPTIONAL)</label>
              <input
                type="tel"
                value={altMobile}
                onChange={e => setAltMobile(e.target.value)}
                placeholder="e.g. +91 99999 77777"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">POSTAL PINCODE</label>
              <input
                type="text"
                required
                value={pincode}
                onChange={e => setPincode(e.target.value)}
                placeholder="e.g. 282001"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">FLAT / HOUSE NUMBER / VILLA</label>
              <input
                type="text"
                required
                value={houseNumber}
                onChange={e => setHouseNumber(e.target.value)}
                placeholder="e.g. Apt 4B, Loom Manor"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">STREET ADDRESS / LANDMARK</label>
              <input
                type="text"
                required
                value={street}
                onChange={e => setStreet(e.target.value)}
                placeholder="e.g. Kabir Marg, near Temple"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">AREA / COLONY / LOCALITY</label>
              <input
                type="text"
                required
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder="e.g. Shivala Colony"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">CITY / DISTRICT</label>
              <input
                type="text"
                required
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="e.g. Varanasi"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">STATE / UNION TERRITORY</label>
              <input
                type="text"
                required
                value={state}
                onChange={e => setState(e.target.value)}
                placeholder="e.g. Uttar Pradesh"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <div>
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">COUNTRY</label>
              <input
                type="text"
                required
                value={country}
                onChange={e => setCountry(e.target.value)}
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>
          </div>

          {/* Address Label Selector */}
          <div>
            <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-2">ADDRESS TYPE PRESET</label>
            <div className="flex gap-4">
              {(["Home", "Office", "Other"] as const).map(lbl => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setType(lbl)}
                  className={`flex-1 py-2 text-xs font-bold uppercase border tracking-widest transition-all ${
                    type === lbl
                      ? "bg-luxury-black text-white border-luxury-black"
                      : "bg-white text-gray-500 border-luxury-border hover:border-luxury-gold hover:text-luxury-black"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Default Checkbox */}
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isDefault"
              checked={isDefault}
              onChange={e => setIsDefault(e.target.checked)}
              className="accent-luxury-black h-4 w-4 cursor-pointer"
            />
            <label htmlFor="isDefault" className="text-[10px] tracking-wider text-gray-500 font-medium cursor-pointer select-none uppercase">
              DESIGNATE AS PRIMARY EXPRESS DISPATCH ADDRESS
            </label>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              className="flex-1 py-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[10px] tracking-widest font-bold uppercase transition-colors"
            >
              {editingId ? "SAVE REFINED COORDINATES" : "ACTIVATE ADDRESS ENTRY"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[10px] tracking-widest font-bold uppercase transition-colors"
            >
              DISCARD
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {addresses.length === 0 ? (
            <div className="md:col-span-2 py-16 text-center border-2 border-dashed border-luxury-border/60 rounded-2xl bg-luxury-cream/5">
              <MapPin size={24} className="text-gray-300 mx-auto mb-3" />
              <span className="text-[10px] tracking-[0.25em] font-bold text-gray-400 uppercase">NO DISPATCH ADDRESSES REGISTERED</span>
              <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">Please add an address layout to enable express wooden-case priority shipping.</p>
            </div>
          ) : (
            addresses.map(addr => (
              <div
                key={addr.id}
                className={`p-5 rounded-2xl border bg-white flex flex-col justify-between transition-all relative ${
                  addr.isDefault
                    ? "border-luxury-gold/60 shadow-md ring-1 ring-luxury-gold/30"
                    : "border-luxury-border/60 hover:border-luxury-gold/40 shadow-xs"
                }`}
              >
                {addr.isDefault && (
                  <div className="absolute top-4 right-4 flex items-center gap-1 bg-luxury-cream text-luxury-black px-2.5 py-1 text-[7px] tracking-[0.2em] font-bold uppercase border border-luxury-gold/40 rounded-full">
                    <CheckCircle2 size={10} className="text-luxury-gold" />
                    <span>PRIMARY</span>
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[8px] tracking-widest text-white bg-luxury-black font-bold px-2 py-0.5 uppercase rounded-sm">
                      {addr.type}
                    </span>
                    <span className="font-serif text-xs font-bold text-luxury-black tracking-wider">{addr.name}</span>
                  </div>

                  <div className="text-[11px] text-gray-500 leading-relaxed font-light space-y-0.5">
                    <p className="font-medium text-luxury-black">{addr.houseNumber}, {addr.street}</p>
                    <p>{addr.area}</p>
                    <p>{addr.city} - {addr.pincode}</p>
                    <p className="uppercase tracking-wider font-semibold text-gray-400 text-[10px]">{addr.state}, {addr.country}</p>
                    <p className="mt-2 text-[10px] font-medium text-luxury-black">
                      Mobile: <span className="font-mono">{addr.mobile}</span>
                      {addr.altMobile && <span> | Alt: <span className="font-mono">{addr.altMobile}</span></span>}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-luxury-border/40 flex items-center justify-between gap-4">
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleEditClick(addr)}
                      className="p-1.5 hover:bg-luxury-cream text-gray-500 hover:text-luxury-black transition-colors rounded"
                      title="Edit Coordinates"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={() => deleteUserAddress(addr.id)}
                      className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors rounded"
                      title="Delete Entry"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {!addr.isDefault && (
                    <button
                      onClick={() => setDefaultUserAddress(addr.id)}
                      className="text-[8px] tracking-widest font-bold text-luxury-gold hover:text-luxury-black uppercase transition-colors"
                    >
                      Set as Primary
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
