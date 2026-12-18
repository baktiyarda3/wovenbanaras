import React, { useState } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { userService } from "../../../core/services/userService";
import { authAPI, userAPI } from "../../../core/services/apiClient";
import { Check, AlertCircle, Camera, Trash2, Eye, EyeOff } from "lucide-react";

// Premium avatar list
const LUXURY_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80"
];

export const ProfileTab: React.FC = () => {
  const { user, addNotification, logout } = useApp();

  const [name, setName] = useState(user?.name || user?.displayName || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || "");
  const [email, setEmail] = useState(user?.email || "");
  const [photoUrl, setPhotoUrl] = useState(user?.photoUrl || LUXURY_AVATARS[0]);

  // Passwords
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);

  // States
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Delete Account modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState("");

  if (!user) return null;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setErrorMsg("");
    setIsSuccess(false);

    try {
      await userService.updateUserFields(user.uid, {
        name,
        displayName: name,
        phoneNumber,
        email,
        photoUrl
      });

      setIsSuccess(true);
      addNotification("Profile Updated", "Your profile credentials have been successfully updated.", "system");
      setTimeout(() => setIsSuccess(false), 4000);
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || "An error occurred while updating coordinates.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg("New passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setIsUpdating(true);
    setErrorMsg("");
    setIsSuccess(false);

    try {
      await authAPI.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsSuccess(true);
      addNotification("Password Updated", "Your account password has been changed securely.", "system");
      setIsChangingPass(false);
      setTimeout(() => setIsSuccess(false), 4000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to update security credentials.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmationInput !== "DELETE") {
      setErrorMsg("Confirmation word 'DELETE' mismatch.");
      return;
    }

    setIsUpdating(true);
    setErrorMsg("");

    try {
      await userAPI.deleteAccount();
      addNotification("Account Deleted", "Your profile has been deactivated and removed.", "system");
      await logout();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Account deletion failed.");
    } finally {
      setIsUpdating(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="pb-4 border-b border-luxury-border/60">
        <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
          <span>PROFILE SETTINGS</span>
        </h3>
        <p className="text-[10px] text-gray-400 mt-1">Manage your basic contact information and profile identity.</p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2 rounded">
          <AlertCircle size={14} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isSuccess && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2 rounded font-semibold tracking-wider">
          <Check size={14} className="shrink-0" />
          <span>UPDATED SUCCESSFULLY</span>
        </div>
      )}

      {/* Avatar Custom Picker */}
      <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-luxury-cream/10 border border-luxury-border/40 rounded-xl">
        <div className="relative">
          <img
            src={photoUrl}
            alt="Profile Avatar"
            className="w-20 h-20 rounded-full border-2 border-luxury-gold/50 object-cover shadow-sm"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-1 -right-1 p-1.5 bg-luxury-black text-white rounded-full border border-luxury-gold/30 cursor-pointer hover:bg-luxury-gold hover:text-luxury-black transition-colors">
            <Camera size={12} />
          </div>
        </div>
        <div className="flex-1 text-center sm:text-left">
          <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase block mb-2">SELECT AVATAR</span>
          <div className="flex justify-center sm:justify-start gap-3">
            {LUXURY_AVATARS.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPhotoUrl(url)}
                className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all ${
                  photoUrl === url ? "border-luxury-gold scale-105 shadow-md" : "border-transparent hover:border-luxury-border"
                }`}
              >
                <img src={url} alt={`Avatar Option ${i}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Core Profile Coordinates Form */}
      <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-5 font-sans">
        <div>
          <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">FULL NAME</label>
          <input
            type="text"
            required
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold"
          />
        </div>

        <div>
          <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">PHONE NUMBER</label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={e => setPhoneNumber(e.target.value)}
            placeholder="+91 XXXXX XXXXX"
            className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">EMAIL ADDRESS</label>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full border border-luxury-border px-3.5 py-2.5 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold focus:ring-1 focus:ring-luxury-gold"
          />
        </div>

        <div className="sm:col-span-2 pt-2 flex items-center gap-4">
          <button
            type="submit"
            disabled={isUpdating}
            className="py-3 px-8 bg-luxury-black hover:bg-luxury-gold disabled:bg-gray-400 text-white text-[10px] tracking-widest font-bold uppercase hover:text-luxury-black transition-colors cursor-pointer"
          >
            {isUpdating ? "SAVING..." : "SAVE CHANGES"}
          </button>
        </div>
      </form>

      {/* Collapsible Security Settings (Change Password) */}
      <div className="pt-6 border-t border-luxury-border/60">
        {!isChangingPass ? (
          <button
            type="button"
            onClick={() => setIsChangingPass(true)}
            className="text-[10px] tracking-widest font-bold text-luxury-gold hover:text-luxury-black transition-colors uppercase"
          >
            → CHANGE PASSWORD
          </button>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md bg-luxury-cream/15 p-5 border border-luxury-border/50 rounded-xl">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] tracking-widest text-luxury-black font-bold uppercase">UPDATE PASSWORD</span>
              <button
                type="button"
                onClick={() => {
                  setIsChangingPass(false);
                  setErrorMsg("");
                }}
                className="text-[9px] text-gray-400 hover:text-luxury-black uppercase tracking-wider"
              >
                Cancel
              </button>
            </div>

            <div>
              <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1">NEW PASSWORD</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-luxury-black"
                >
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1">CONFIRM NEW PASSWORD</label>
              <input
                type={showPass ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold"
              />
            </div>

            <button
              type="submit"
              disabled={isUpdating}
              className="py-2.5 px-6 bg-luxury-black hover:bg-luxury-gold text-white text-[9px] tracking-widest font-bold uppercase hover:text-luxury-black transition-colors"
            >
              UPDATE PASSWORD
            </button>
          </form>
        )}
      </div>

      {/* Dangerous Zone (Delete Account) */}
      <div className="pt-6 border-t border-red-200/50">
        <span className="text-[9px] tracking-widest text-red-500 font-bold uppercase block mb-1">ACCOUNT MANAGEMENT</span>
        <p className="text-[10px] text-gray-400 mb-4">Deleting your account will permanently remove all your order history and profile data from our registers.</p>
        
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="flex items-center gap-2 py-2 px-4 border border-red-200 hover:border-red-500 hover:bg-red-50/50 text-red-600 font-bold text-[10px] tracking-widest uppercase transition-colors"
        >
          <Trash2 size={13} />
          <span>DELETE ACCOUNT</span>
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <div className="bg-white max-w-md w-full p-6 border border-luxury-border shadow-2xl rounded-xl">
            <h4 className="text-sm font-serif font-bold tracking-widest text-red-600 uppercase mb-2">DELETE ACCOUNT</h4>
            <p className="text-xs text-gray-500 mb-4 leading-relaxed">
              This will irreversibly erase your entire customer profile, saved delivery addresses, and order history.
            </p>
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-3">
              Type the word <span className="text-red-600 font-mono font-bold select-all bg-red-50 px-1 py-0.5 rounded">DELETE</span> below to confirm:
            </p>

            <input
              type="text"
              placeholder="Type DELETE"
              value={deleteConfirmationInput}
              onChange={e => setDeleteConfirmationInput(e.target.value)}
              className="w-full border border-luxury-border px-3 py-2 text-xs mb-6 focus:outline-none focus:border-red-500 text-center uppercase tracking-widest font-bold text-red-600"
            />

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmationInput("");
                  setErrorMsg("");
                }}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold uppercase tracking-widest transition-colors"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 size={13} />
                <span>DELETE PERMANENTLY</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
