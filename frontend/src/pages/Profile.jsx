import { useEffect, useState } from "react";
import { Code2, Flame, Pencil, Save, X } from "lucide-react";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useFetch } from "../hooks/useFetch";
import userService from "../services/userService";

function ProfileLoading() {
  return (
    <div className="space-y-5" aria-label="Loading profile" aria-busy="true">
      <div className="h-40 animate-pulse rounded-xl bg-bg-card" />
      <div className="h-56 animate-pulse rounded-xl bg-bg-card" />
    </div>
  );
}

function formatJoinedDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(date);
}

export default function Profile() {
  const { updateUser } = useAuth();
  const toast = useToast();
  const { data: user, loading, error, refetch } = useFetch(
    (signal) => userService.getProfile(signal),
    [],
  );
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    username: "",
    college: "",
    branch: "",
    year: "",
  });

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || "",
      username: user.username || "",
      college: user.college || "",
      branch: user.branch || "",
      year: user.year || "",
    });
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await userService.updateProfile({
        ...profile,
        username: profile.username.trim().toLowerCase(),
      });
      updateUser(data);
      setEditing(false);
      toast.success("Profile updated.");
    } catch (saveError) {
      toast.error(saveError?.response?.data?.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ProfileLoading />;

  if (error || !user) {
    return (
      <div className="pf-page">
        <Card className="p-5 sm:p-6" hover={false} role="alert">
          <h1 className="text-lg font-semibold text-text">Profile unavailable</h1>
          <p className="mt-2 text-sm text-text-muted">
            Your account details could not be loaded. Check your connection and try again.
          </p>
          <Button type="button" className="mt-5" onClick={refetch}>Retry</Button>
        </Card>
      </div>
    );
  }

  const accountDetails = [
    { label: "Account type", value: user.role || "Not available" },
    { label: "Member since", value: formatJoinedDate(user.joinedOn) },
    { label: "Experience points", value: user.xp == null ? "Not available" : user.xp.toLocaleString() },
    { label: "Level", value: user.level ?? "Not available" },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Profile</h1>
          <p className="mt-1 text-sm text-text-muted">Your account details and academic information.</p>
        </div>
        {!editing && (
          <Button type="button" variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
            Edit profile
          </Button>
        )}
      </header>

      <Card className="p-5 sm:p-6" hover={false}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={user.name || user.username || user.email} size="xl" />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 className="break-words text-xl font-semibold text-text">
              {user.name || "Name not added"}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {user.username ? `@${user.username}` : "Username not added"}
            </p>
            <p className="mt-1 break-all text-sm text-text-muted">{user.email}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {user.role && <span className="rounded-full border border-bg-border px-3 py-1 text-xs text-text-muted">{user.role}</span>}
              {user.streak != null && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-bg-border px-3 py-1 text-xs text-text-muted">
                  <Flame size={13} className="text-primary-light" aria-hidden="true" />
                  {user.streak} day streak
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {editing && (
        <Card className="p-5 sm:p-6" hover={false}>
          <form onSubmit={saveProfile} className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-text">Edit profile details</h2>
              <p className="mt-1 text-sm text-text-muted">Update the information saved to your account.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                value={profile.name}
                onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                maxLength={100}
                required
              />
              <Input label="Email" value={user.email || ""} readOnly />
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
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" icon={X} onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" icon={Save} loading={saving}>Save profile</Button>
            </div>
          </form>
        </Card>
      )}

      <section aria-labelledby="profile-account-heading">
        <div className="mb-3">
          <h2 id="profile-account-heading" className="text-base font-semibold text-text">Account information</h2>
          <p className="mt-1 text-sm text-text-muted">Details currently associated with your account.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {accountDetails.map((detail) => (
            <Card key={detail.label} className="p-4 sm:p-5" hover={false}>
              <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{detail.label}</p>
              <p className="mt-2 break-words text-sm font-medium text-text">{detail.value}</p>
            </Card>
          ))}
          {(user.college || user.branch || user.year) && (
            <Card className="p-4 sm:p-5 sm:col-span-2" hover={false}>
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-text-muted">
                <Code2 size={14} aria-hidden="true" />
                Academic information
              </div>
              <p className="mt-2 break-words text-sm font-medium text-text">
                {[user.college, user.branch, user.year].filter(Boolean).join(" · ")}
              </p>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
