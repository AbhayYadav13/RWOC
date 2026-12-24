// @ts-nocheck
"use client";

import { Loader2, Save, UserPlus, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Button } from "../../../../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../../../components/ui/card";
import { Input } from "../../../../components/ui/input";
import { useAuth } from "../../../../context/AuthContext";
import { teamsApi } from "../../../../lib/teams";

const emptyMember = { name: "", email: "", phoneNumber: "", branch: "" };

export default function TeamProfilePage({ params }) {
  const unwrappedParams = use(params);
  const { slug } = unwrappedParams;
  const router = useRouter();
  const { updateTeam } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    teamName: "",
    collegeName: "",
    teamLeader: { name: "", email: "", phoneNumber: "", branch: "" },
    members: [],
  });

  useEffect(() => {
    const token = localStorage.getItem("teamToken");
    if (!token) {
      router.replace(`/events/${slug}/login`);
      return;
    }

    const fetchProfile = async () => {
      try {
        const res = await teamsApi.getDashboard(slug);
        const data = res.data?.data || res.data || {};
        const team = data.team || data;

        setForm({
          teamName: team?.teamName || "",
          collegeName: team?.collegeName || "",
          teamLeader: {
            name: team?.teamLeader?.name || "",
            email: team?.teamLeader?.email || "",
            phoneNumber: team?.teamLeader?.phoneNumber || "",
            branch: team?.teamLeader?.branch || "",
          },
          members: Array.isArray(team?.members) ? team.members : [],
        });
      } catch (err) {
        setError("Failed to load team profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router, slug]);

  const updateLeaderField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      teamLeader: { ...prev.teamLeader, [key]: value },
    }));
  };

  const updateMemberField = (index, key, value) => {
    setForm((prev) => {
      const nextMembers = [...prev.members];
      nextMembers[index] = { ...nextMembers[index], [key]: value };
      return { ...prev, members: nextMembers };
    });
  };

  const addMember = () => {
    setForm((prev) => ({ ...prev, members: [...prev.members, { ...emptyMember }] }));
  };

  const removeMember = (index) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        teamName: form.teamName,
        collegeName: form.collegeName,
        teamLeader: form.teamLeader,
        members: form.members,
      };
      const res = await teamsApi.updateMyProfile(slug, payload);
      const updated = res.data?.data || res.data;
      if (updated) {
        updateTeam(updated);
      }
      setSuccess("Profile updated successfully");
    } catch (err) {
      setError("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-black via-neutral-950 to-black" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 container max-w-4xl mx-auto space-y-6">
        <Card className="border-cyan-500/20 bg-neutral-900/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Users className="w-5 h-5 text-cyan-400" />
              Team Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-neutral-400">Team Name</label>
                  <Input
                    value={form.teamName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, teamName: e.target.value }))
                    }
                    placeholder="Team name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-neutral-400">College Name</label>
                  <Input
                    value={form.collegeName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, collegeName: e.target.value }))
                    }
                    placeholder="College name"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-white">Team Leader</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm text-neutral-400">Name</label>
                    <Input
                      value={form.teamLeader.name}
                      onChange={(e) => updateLeaderField("name", e.target.value)}
                      placeholder="Leader name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-neutral-400">Email</label>
                    <Input
                      value={form.teamLeader.email}
                      onChange={(e) => updateLeaderField("email", e.target.value)}
                      placeholder="Leader email"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-neutral-400">Phone</label>
                    <Input
                      value={form.teamLeader.phoneNumber}
                      onChange={(e) =>
                        updateLeaderField("phoneNumber", e.target.value)
                      }
                      placeholder="Leader phone"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-neutral-400">Branch</label>
                    <Input
                      value={form.teamLeader.branch}
                      onChange={(e) => updateLeaderField("branch", e.target.value)}
                      placeholder="Leader branch"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Team Members</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addMember}
                    className="gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    Add Member
                  </Button>
                </div>

                {form.members.length === 0 && (
                  <p className="text-xs text-neutral-500">
                    No members added yet.
                  </p>
                )}

                {form.members.map((member, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-white/10 p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-neutral-500">Member {idx + 1}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMember(idx)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm text-neutral-400">Name</label>
                        <Input
                          value={member?.name || ""}
                          onChange={(e) =>
                            updateMemberField(idx, "name", e.target.value)
                          }
                          placeholder="Member name"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm text-neutral-400">Email</label>
                        <Input
                          value={member?.email || ""}
                          onChange={(e) =>
                            updateMemberField(idx, "email", e.target.value)
                          }
                          placeholder="Member email"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm text-neutral-400">Phone</label>
                        <Input
                          value={member?.phoneNumber || ""}
                          onChange={(e) =>
                            updateMemberField(idx, "phoneNumber", e.target.value)
                          }
                          placeholder="Member phone"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm text-neutral-400">Branch</label>
                        <Input
                          value={member?.branch || ""}
                          onChange={(e) =>
                            updateMemberField(idx, "branch", e.target.value)
                          }
                          placeholder="Member branch"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm text-center">
                  {success}
                </div>
              )}

              <Button type="submit" variant="premium" className="gap-2" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
