import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  Check,
  Lock,
  Palette,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import userService from "../services/userService";
import SocialLoginButtons from "../components/auth/SocialLoginButtons";
import { cn } from "../utils/cn";

const tabs = [
  { key: "account", label: "Account", icon: User },
  { key: "security", label: "Security", icon: Lock },
  { key: "privacy", label: "Privacy", icon: Shield },
  { key: "theme", label: "Theme", icon: Palette },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "danger", label: "Delete Account", icon: Trash2 },
];

const notificationOptions = [
  { key: "emailDigest", label: "Weekly email digest", description: "A summary of your progress every Monday." },
  { key: "revisionReminders", label: "Revision reminders", description: "A reminder when problems are due for revision." },
  { key: "interviewReminders", label: "Interview reminders", description: "A reminder before scheduled mock interviews." },
];

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        checked ? "bg-primary" : "bg-bg-border",
      )}
    >
      <span
        className={cn(
          "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

function PreferenceRow({ label, description, checked, onChange }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-5 py-4 sm:py-5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-text">{label}</p>
        <p className="mt-1 text-sm leading-5 text-text-muted">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export default function Settings() {
  const { user, logout, updateUser } = useAuth();
  const toast = useToast();
  const [active, setActive] = useState("account");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    username: "",
    college: "",
    branch: "",
    year: "",
  });
  const [password, setPassword] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [prefs, setPrefs] = useState({
    profileVisible: true,
    showOnLeaderboard: true,
    emailDigest: true,
    revisionReminders: true,
    interviewReminders: true,
  });

  useEffect(() => {
    setProfile({
      name: user?.name || "",
      username: user?.username || "",
      college: user?.college || "",
      branch: user?.branch || "",
      year: user?.year || "",
    });
  }, [user]);

  const savePreferences = async () => {
    setSaving(true);
    try {
      await userService.updatePreferences(prefs);
      toast.success("Settings saved.");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save your settings.");
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await userService.updateProfile({
        ...profile,
        username: profile.username.trim().toLowerCase(),
      });
      updateUser(data);
      toast.success("Profile details saved.");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save your profile details.");
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (password.newPassword !== password.confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await userService.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password updated.");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update your password.");
    } finally {
      setSaving(false);
    }
  };

  const linkGoogleAccount = async (idToken) => {
    await userService.linkGoogle(idToken);
    toast.success("Google account linked.");
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await userService.deleteAccount();
      setConfirmOpen(false);
      toast.success("Account deleted.");
      logout();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not delete your account.");
    } finally {
      setDeleting(false);
    }
  };

  const closeDeleteConfirmation = () => {
    if (deleting) return;
    setConfirmOpen(false);
    setDeleteEmail("");
  };

  const changePreference = (key, value) => {
    setPrefs((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-text">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage your account, security, and preferences.
        </p>
      </header>

      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
        <nav aria-label="Settings sections" className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActive(key)}
              aria-current={active === key ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                active === key
                  ? "border-primary/30 bg-primary/10 text-primary-light"
                  : "border-transparent text-text-muted hover:border-bg-border hover:bg-bg-card hover:text-text",
                key === "danger" && active !== key && "text-danger/80 hover:text-danger",
              )}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <motion.div
          key={active}
          className="min-w-0"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {active === "account" && (
            <Card className="p-5 sm:p-6" hover={false}>
              <form onSubmit={saveProfile} className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-text">Account details</h2>
                  <p className="mt-1 text-sm text-text-muted">Edit the personal information on your account.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Full name"
                    value={profile.name}
                    onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                    maxLength={100}
                    required
                  />
                  <Input label="Email" value={user?.email || ""} type="email" readOnly />
                  <Input
                    label="Username"
                    value={profile.username}
                    onChange={(event) => setProfile((current) => ({ ...current, username: event.target.value }))}
                    pattern="[A-Za-z0-9_]{3,20}"
                    minLength={3}
                    maxLength={20}
                    autoComplete="username"
                    required
                  />
                  <Input
                    label="College"
                    value={profile.college}
                    onChange={(event) => setProfile((current) => ({ ...current, college: event.target.value }))}
                    maxLength={120}
                  />
                  <Input
                    label="Branch"
                    value={profile.branch}
                    onChange={(event) => setProfile((current) => ({ ...current, branch: event.target.value }))}
                    maxLength={120}
                  />
                  <Input
                    label="Academic year"
                    value={profile.year}
                    onChange={(event) => setProfile((current) => ({ ...current, year: event.target.value }))}
                    maxLength={40}
                  />
                </div>
                <p className="text-xs leading-5 text-text-muted">
                  Usernames use 3–20 letters, numbers, or underscores. College information may appear publicly on the leaderboard.
                </p>
                <Button type="submit" loading={saving}>Save changes</Button>
              </form>
            </Card>
          )}

          {active === "security" && (
            <Card className="space-y-8 p-5 sm:p-6" hover={false}>
              <form onSubmit={savePassword} className="max-w-xl space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-text">Password and security</h2>
                  <p className="mt-1 text-sm text-text-muted">Choose a new password for your PrepFlow account.</p>
                </div>
                <Input
                  label="Current password"
                  type="password"
                  value={password.currentPassword}
                  onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))}
                  autoComplete="current-password"
                  required
                />
                <Input
                  label="New password"
                  type="password"
                  value={password.newPassword}
                  onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={100}
                  required
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  value={password.confirmPassword}
                  onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={100}
                  required
                />
                <Button type="submit" loading={saving}>Update password</Button>
              </form>
              <div className="max-w-xl border-t border-bg-border pt-6">
                <h2 className="text-base font-semibold text-text">Linked accounts</h2>
                <p className="mt-1 mb-4 text-sm text-text-muted">
                  Link Google after signing in to PrepFlow. For account safety, the Google email must match this account.
                </p>
                <SocialLoginButtons
                  onCredential={linkGoogleAccount}
                  onError={(error) => toast.error(error?.response?.data?.message || error?.message || "Could not link Google account.")}
                />
              </div>
            </Card>
          )}

          {active === "privacy" && (
            <Card className="divide-y divide-bg-border p-5 sm:p-6" hover={false}>
              <div className="mb-1">
                <h2 className="text-base font-semibold text-text">Privacy</h2>
                <p className="mt-1 text-sm text-text-muted">Choose how your profile appears to other PrepFlow users.</p>
              </div>
              <PreferenceRow
                label="Public profile"
                description="Allow others to view your profile page."
                checked={prefs.profileVisible}
                onChange={(value) => changePreference("profileVisible", value)}
              />
              <PreferenceRow
                label="Show on leaderboard"
                description="Display your rank and experience points publicly."
                checked={prefs.showOnLeaderboard}
                onChange={(value) => changePreference("showOnLeaderboard", value)}
              />
              <div className="pt-5">
                <Button type="button" onClick={savePreferences} loading={saving}>Save changes</Button>
              </div>
            </Card>
          )}

          {active === "theme" && (
            <Card className="p-5 sm:p-6" hover={false}>
              <div className="mb-5">
                <h2 className="text-base font-semibold text-text">Theme</h2>
                <p className="mt-1 text-sm text-text-muted">Choose the appearance used across PrepFlow.</p>
              </div>
              <div className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed="true"
                  className="rounded-xl border-2 border-primary bg-primary/5 p-4 text-left ring-1 ring-primary/15 transition-colors"
                >
                  <div className="mb-4 overflow-hidden rounded-lg border border-bg-border bg-bg">
                    <div className="flex h-8 items-center gap-1.5 border-b border-bg-border px-3">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      <span className="h-2 w-2 rounded-full bg-bg-border" />
                      <span className="h-2 w-2 rounded-full bg-bg-border" />
                    </div>
                    <div className="grid h-20 grid-cols-[24px_1fr] gap-2 p-2.5">
                      <div className="rounded bg-bg-card" />
                      <div className="space-y-2">
                        <div className="h-4 rounded bg-bg-card" />
                        <div className="grid grid-cols-2 gap-2">
                          <div className="h-9 rounded border border-bg-border bg-[#141B2A]" />
                          <div className="h-9 rounded border border-bg-border bg-[#141B2A]" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="flex items-center justify-between gap-3">
                    <span>
                      <span className="block text-sm font-semibold text-text">Dark</span>
                      <span className="mt-1 block text-xs text-text-muted">Current theme</span>
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white">
                      <Check size={14} aria-hidden="true" />
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled
                  aria-label="Light theme, coming soon"
                  className="cursor-not-allowed rounded-xl border border-bg-border bg-bg-card/40 p-4 text-left opacity-70"
                >
                  <div className="mb-4 overflow-hidden rounded-lg border border-bg-border bg-slate-100">
                    <div className="flex h-8 items-center gap-1.5 border-b border-slate-200 px-3">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      <span className="h-2 w-2 rounded-full bg-slate-300" />
                      <span className="h-2 w-2 rounded-full bg-slate-300" />
                    </div>
                    <div className="grid h-20 grid-cols-[24px_1fr] gap-2 p-2.5">
                      <div className="rounded bg-white" />
                      <div className="space-y-2">
                        <div className="h-4 rounded bg-white" />
                        <div className="grid grid-cols-2 gap-2">
                          <div className="h-9 rounded border border-slate-200 bg-white" />
                          <div className="h-9 rounded border border-slate-200 bg-white" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="flex items-center justify-between gap-3">
                    <span>
                      <span className="block text-sm font-semibold text-text">Light</span>
                      <span className="mt-1 block text-xs text-text-muted">Coming soon</span>
                    </span>
                  </span>
                </button>
              </div>
            </Card>
          )}

          {active === "notifications" && (
            <Card className="divide-y divide-bg-border p-5 sm:p-6" hover={false}>
              <div className="mb-1">
                <h2 className="text-base font-semibold text-text">Notifications</h2>
                <p className="mt-1 text-sm text-text-muted">Choose which study reminders you want to receive.</p>
              </div>
              {notificationOptions.map((option) => (
                <PreferenceRow
                  key={option.key}
                  label={option.label}
                  description={option.description}
                  checked={prefs[option.key]}
                  onChange={(value) => changePreference(option.key, value)}
                />
              ))}
              <div className="pt-5">
                <Button type="button" onClick={savePreferences} loading={saving}>Save changes</Button>
              </div>
            </Card>
          )}

          {active === "danger" && (
            <Card className="border-danger/30 p-5 sm:p-6" hover={false}>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-danger/20 bg-danger/10 text-danger">
                  <AlertTriangle size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold text-text">Delete your account</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">
                    Deleting your account permanently removes your profile and saved progress. This action cannot be undone.
                  </p>
                  <Button
                    type="button"
                    variant="danger"
                    className="mt-5"
                    onClick={() => setConfirmOpen(true)}
                  >
                    Delete account
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </motion.div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={closeDeleteConfirmation}
        title="Delete account?"
        footer={
          <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={closeDeleteConfirmation} disabled={deleting}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={deleteAccount}
              loading={deleting}
              disabled={!user?.email || deleteEmail.trim().toLowerCase() !== user.email.toLowerCase()}
            >
              Yes, delete my account
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-text-muted">
          This permanently removes your account and associated progress. To confirm, enter the email address on your account.
        </p>
        <Input
          label="Account email"
          type="email"
          value={deleteEmail}
          onChange={(event) => setDeleteEmail(event.target.value)}
          autoComplete="email"
          className="mt-4"
        />
      </Modal>
    </div>
  );
}
