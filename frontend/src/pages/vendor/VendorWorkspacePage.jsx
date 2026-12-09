import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Layers, Plus, Save } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import { VENDOR_PROFESSIONS, VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

function splitCsv(text) {
  return String(text || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function defaultDraftForProfession(professionType, workspace) {
  if (professionType === "Photographer") {
    return {
      equipmentText: (workspace?.equipment || []).join(", "),
      deliverablesText: (workspace?.deliverablesList || []).join(", "),
      shootCalendar: workspace?.shootCalendar || [],
      newShoot: { date: "", clientName: "", notes: "" },
    };
  }
  if (professionType === "Caterer") {
    return {
      minPrice: String(workspace?.perPlatePricing?.min ?? 500),
      maxPrice: String(workspace?.perPlatePricing?.max ?? 1500),
      staffCount: String(workspace?.staffCount ?? 15),
      menuItems: workspace?.menuItems || [],
      newMenuItem: { name: "", category: "Starter", isVeg: true },
    };
  }
  if (professionType === "Venue") {
    return {
      facilitiesText: (workspace?.facilities || []).join(", "),
      halls: workspace?.halls || [],
      newHall: { name: "", capacity: "", pricePerDay: "" },
    };
  }
  if (professionType === "Decorator") {
    return {
      materialsText: (workspace?.materialsInventory || []).join(", "),
      themes: workspace?.themes || [],
      newTheme: { name: "", basePrice: "", imageUrl: "" },
    };
  }
  if (professionType === "Makeup Artist") {
    return {
      specialtiesText: (workspace?.specialties || []).join(", "),
      kitBrandsText: (workspace?.kitBrands || []).join(", "),
      sessionRate: String(workspace?.sessionRate ?? 15000),
      trialAvailable: Boolean(workspace?.trialAvailable ?? true),
    };
  }
  if (professionType === "Transportation") {
    return {
      serviceAreasText: (workspace?.serviceAreas || []).join(", "),
      fleet: workspace?.fleet || [],
      newVehicle: { vehicleType: "Luxury Sedan", model: "", capacity: "4", pricePerDay: "" },
    };
  }
  return {
    genresText: (workspace?.genres || []).join(", "),
    soundEquipmentText: (workspace?.soundEquipment || []).join(", "),
    lightingIncluded: Boolean(workspace?.lightingIncluded ?? true),
    basePackageHours: String(workspace?.basePackageHours ?? 4),
  };
}

export default function VendorWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedType = searchParams.get("type") || "";
  const [profile, setProfile] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeProfession, setActiveProfession] = useState(
    VENDOR_PROFESSIONS[requestedType] ? requestedType : ""
  );
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const myProfile = await vendorService.getMyProfile();
      setProfile(myProfile);
      if (!myProfile) {
        setWorkspaces([]);
        return;
      }

      const wsList = await vendorService.getWorkspaces();
      const list = Array.isArray(wsList) ? wsList : [];
      setWorkspaces(list);

      const availableProfs = myProfile.professions || [];
      setActiveProfession((prev) => {
        if (VENDOR_PROFESSIONS[requestedType]) return requestedType;
        if (prev && VENDOR_PROFESSIONS[prev]) return prev;
        return availableProfs[0] || VENDOR_PROFESSION_LIST[0]?.key || "";
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load multi-type vendor workspaces."));
    } finally {
      setLoading(false);
    }
  }, [requestedType]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const currentWorkspace = workspaces.find((w) => w.professionType === activeProfession) || null;

  useEffect(() => {
    if (activeProfession) {
      setDraft(defaultDraftForProfession(activeProfession, currentWorkspace));
    } else {
      setDraft(null);
    }
  }, [activeProfession, currentWorkspace]);

  const buildPayload = () => {
    if (activeProfession === "Photographer") {
      return {
        equipment: splitCsv(draft.equipmentText),
        deliverablesList: splitCsv(draft.deliverablesText),
        shootCalendar: draft.shootCalendar.map((item) => ({
          date: item.date,
          clientName: item.clientName,
          ...(item.notes ? { notes: item.notes } : {}),
        })),
      };
    }
    if (activeProfession === "Caterer") {
      return {
        perPlatePricing: {
          min: Number(draft.minPrice || 0),
          max: Number(draft.maxPrice || 0),
        },
        staffCount: Number.parseInt(draft.staffCount || "0", 10),
        menuItems: draft.menuItems.map((item) => ({
          name: item.name,
          category: item.category,
          isVeg: Boolean(item.isVeg),
        })),
      };
    }
    if (activeProfession === "Venue") {
      return {
        facilities: splitCsv(draft.facilitiesText),
        halls: draft.halls.map((h) => ({
          name: h.name,
          capacity: Number(h.capacity),
          pricePerDay: Number(h.pricePerDay),
        })),
      };
    }
    if (activeProfession === "Decorator") {
      return {
        materialsInventory: splitCsv(draft.materialsText),
        themes: draft.themes.map((t) => ({
          name: t.name,
          basePrice: Number(t.basePrice),
          images: Array.isArray(t.images) ? t.images : [],
        })),
      };
    }
    if (activeProfession === "Makeup Artist") {
      return {
        specialties: splitCsv(draft.specialtiesText),
        kitBrands: splitCsv(draft.kitBrandsText),
        sessionRate: Number(draft.sessionRate || 0),
        trialAvailable: Boolean(draft.trialAvailable),
      };
    }
    if (activeProfession === "Transportation") {
      return {
        serviceAreas: splitCsv(draft.serviceAreasText),
        fleet: draft.fleet.map((f) => ({
          vehicleType: f.vehicleType,
          model: f.model,
          capacity: Number(f.capacity),
          pricePerDay: Number(f.pricePerDay),
        })),
      };
    }
    return {
      genres: splitCsv(draft.genresText),
      soundEquipment: splitCsv(draft.soundEquipmentText),
      lightingIncluded: Boolean(draft.lightingIncluded),
      basePackageHours: Number.parseInt(draft.basePackageHours || "4", 10),
    };
  };

  const handleSaveWorkspace = async (e) => {
    e.preventDefault();
    if (!activeProfession || !draft || !profile) return;
    setSaving(true);
    setError(null);
    setFeedback("");
    try {
      const currentProfs = profile.professions || [];
      if (!currentProfs.includes(activeProfession)) {
        await vendorService.updateProfile(profile._id, {
          professions: [...currentProfs, activeProfession],
        });
      }
      const body = buildPayload();
      if (currentWorkspace?._id) {
        await vendorService.updateWorkspace(currentWorkspace._id, body);
        setFeedback(`${activeProfession} workspace updated!`);
      } else {
        await vendorService.createWorkspace({
          professionType: activeProfession,
          ...body,
        });
        setFeedback(`${activeProfession} workspace activated!`);
      }
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, `Unable to save ${activeProfession} workspace.`));
    } finally {
      setSaving(false);
    }
  };

  const profMeta = VENDOR_PROFESSIONS[activeProfession];
  const professions = profile?.professions || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Multi-Type Vendor Workspaces
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Operate multiple vendor types simultaneously — switch between your active profession workspaces below.
          </p>
        </div>

        <Link
          to="/dashboard/vendor/calendar"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" />
          Manage Vendor Types ({professions.length})
        </Link>
      </div>

      {error ? <ErrorState message={error} onRetry={loadData} /> : null}

      {feedback ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : !profile ? (
        <EmptyState
          icon={Layers}
          title="No vendor profile yet"
          description="Create your vendor business profile and select your vendor professions first."
          action={
            <Link
              to="/dashboard/vendor/calendar"
              className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white"
            >
              Setup Vendor Profile
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {VENDOR_PROFESSION_LIST.map((item) => {
              const prof = item.key;
              const isEnabled = professions.includes(prof);
              const hasWs = workspaces.some((w) => w.professionType === prof);
              const selected = activeProfession === prof;
              return (
                <button
                  key={prof}
                  type="button"
                  onClick={() => {
                    setActiveProfession(prof);
                    setSearchParams({ type: prof }, { replace: true });
                    setFeedback("");
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? "bg-slate-950 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{prof}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      selected
                        ? "bg-white/20 text-white"
                        : hasWs
                          ? "bg-emerald-50 text-emerald-700"
                          : isEnabled
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {hasWs ? "Active" : isEnabled ? "New" : "Available"}
                  </span>
                </button>
              );
            })}
          </div>

          {profMeta && draft ? (
            <form
              onSubmit={handleSaveWorkspace}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">{profMeta.workspaceTitle}</h2>
                  <p className="text-xs text-slate-500">{profMeta.workspaceSubtitle}</p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving
                    ? "Saving..."
                    : currentWorkspace
                      ? `Save ${activeProfession} Workspace`
                      : `Activate ${activeProfession} Workspace`}
                </button>
              </div>

              {activeProfession === "Photographer" ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Camera & Lighting Equipment (comma-separated)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.equipmentText}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, equipmentText: e.target.value }))
                        }
                        placeholder="Sony A7IV, 85mm Prime, DJI Mavic Drone"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Standard Deliverables (comma-separated)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.deliverablesText}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, deliverablesText: e.target.value }))
                        }
                        placeholder="400 Edited Photos, 4K Highlight Film, Online Gallery"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-800">Shoot Calendar</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <input
                        type="date"
                        value={draft.newShoot.date}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newShoot: { ...p.newShoot, date: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Client name"
                        value={draft.newShoot.clientName}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newShoot: { ...p.newShoot, clientName: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Notes (optional)"
                        value={draft.newShoot.notes}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newShoot: { ...p.newShoot, notes: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.newShoot.date || !draft.newShoot.clientName.trim()) return;
                          setDraft((p) => ({
                            ...p,
                            shootCalendar: [...p.shootCalendar, { ...p.newShoot }],
                            newShoot: { date: "", clientName: "", notes: "" },
                          }));
                        }}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Add Shoot
                      </button>
                    </div>
                    {draft.shootCalendar.length > 0 ? (
                      <ul className="mt-3 divide-y divide-slate-200">
                        {draft.shootCalendar.map((s, idx) => (
                          <li key={idx} className="flex items-center justify-between py-2 text-xs">
                            <span>
                              <strong>{formatDate(s.date)}</strong> — {s.clientName}{" "}
                              {s.notes ? `(${s.notes})` : ""}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  shootCalendar: p.shootCalendar.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {activeProfession === "Caterer" ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Min Per-Plate Price (INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={draft.minPrice}
                        onChange={(e) => setDraft((p) => ({ ...p, minPrice: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Max Per-Plate Price (INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={draft.maxPrice}
                        onChange={(e) => setDraft((p) => ({ ...p, maxPrice: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Service Staff Count
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={draft.staffCount}
                        onChange={(e) => setDraft((p) => ({ ...p, staffCount: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-800">Menu Items</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        placeholder="Dish name"
                        value={draft.newMenuItem.name}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newMenuItem: { ...p.newMenuItem, name: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Category (Starter, Main...)"
                        value={draft.newMenuItem.category}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newMenuItem: { ...p.newMenuItem, category: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <select
                        value={draft.newMenuItem.isVeg ? "veg" : "nonveg"}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newMenuItem: { ...p.newMenuItem, isVeg: e.target.value === "veg" },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="veg">Veg</option>
                        <option value="nonveg">Non-Veg</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.newMenuItem.name.trim()) return;
                          setDraft((p) => ({
                            ...p,
                            menuItems: [...p.menuItems, { ...p.newMenuItem }],
                            newMenuItem: { name: "", category: "Starter", isVeg: true },
                          }));
                        }}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Add Dish
                      </button>
                    </div>
                    {draft.menuItems.length > 0 ? (
                      <ul className="mt-3 divide-y divide-slate-200">
                        {draft.menuItems.map((m, idx) => (
                          <li key={idx} className="flex items-center justify-between py-2 text-xs">
                            <span>
                              <strong>{m.name}</strong> • {m.category} •{" "}
                              {m.isVeg ? "Pure Veg" : "Non-Veg"}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  menuItems: p.menuItems.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {activeProfession === "Venue" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Venue Facilities (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.facilitiesText}
                      onChange={(e) => setDraft((p) => ({ ...p, facilitiesText: e.target.value }))}
                      placeholder="Valet Parking, Air Conditioning, Bridal Suite, Power Backup"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-800">Event Halls & Lawns</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        placeholder="Hall name"
                        value={draft.newHall.name}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newHall: { ...p.newHall, name: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Guest capacity"
                        value={draft.newHall.capacity}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newHall: { ...p.newHall, capacity: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Price per day (INR)"
                        value={draft.newHall.pricePerDay}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newHall: { ...p.newHall, pricePerDay: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.newHall.name.trim() || !draft.newHall.capacity) return;
                          setDraft((p) => ({
                            ...p,
                            halls: [
                              ...p.halls,
                              {
                                name: p.newHall.name.trim(),
                                capacity: Number(p.newHall.capacity),
                                pricePerDay: Number(p.newHall.pricePerDay || 0),
                              },
                            ],
                            newHall: { name: "", capacity: "", pricePerDay: "" },
                          }));
                        }}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Add Hall
                      </button>
                    </div>
                    {draft.halls.length > 0 ? (
                      <ul className="mt-3 divide-y divide-slate-200">
                        {draft.halls.map((h, idx) => (
                          <li key={idx} className="flex items-center justify-between py-2 text-xs">
                            <span>
                              <strong>{h.name}</strong> • {h.capacity} guests •{" "}
                              {formatCurrency(h.pricePerDay)}/day
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  halls: p.halls.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {activeProfession === "Decorator" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Materials Inventory (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.materialsText}
                      onChange={(e) => setDraft((p) => ({ ...p, materialsText: e.target.value }))}
                      placeholder="Marigold garlands, Brass lanterns, Floral arches"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-800">Decor Themes</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        placeholder="Theme name"
                        value={draft.newTheme.name}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newTheme: { ...p.newTheme, name: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Base price (INR)"
                        value={draft.newTheme.basePrice}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newTheme: { ...p.newTheme, basePrice: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="url"
                        placeholder="Theme photo URL (optional)"
                        value={draft.newTheme.imageUrl}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newTheme: { ...p.newTheme, imageUrl: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.newTheme.name.trim()) return;
                          setDraft((p) => ({
                            ...p,
                            themes: [
                              ...p.themes,
                              {
                                name: p.newTheme.name.trim(),
                                basePrice: Number(p.newTheme.basePrice || 0),
                                images: p.newTheme.imageUrl.trim()
                                  ? [p.newTheme.imageUrl.trim()]
                                  : [],
                              },
                            ],
                            newTheme: { name: "", basePrice: "", imageUrl: "" },
                          }));
                        }}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Add Theme
                      </button>
                    </div>
                    {draft.themes.length > 0 ? (
                      <ul className="mt-3 divide-y divide-slate-200">
                        {draft.themes.map((t, idx) => (
                          <li key={idx} className="flex items-center justify-between py-2 text-xs">
                            <span>
                              <strong>{t.name}</strong> • {formatCurrency(t.basePrice)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  themes: p.themes.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {activeProfession === "Makeup Artist" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Specialties (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.specialtiesText}
                      onChange={(e) => setDraft((p) => ({ ...p, specialtiesText: e.target.value }))}
                      placeholder="Bridal HD, Airbrush, Party Glam"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Kit Brands (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.kitBrandsText}
                      onChange={(e) => setDraft((p) => ({ ...p, kitBrandsText: e.target.value }))}
                      placeholder="MAC, Charlotte Tilbury, Huda Beauty"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Session Rate (INR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.sessionRate}
                      onChange={(e) => setDraft((p) => ({ ...p, sessionRate: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 pt-6 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={draft.trialAvailable}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, trialAvailable: e.target.checked }))
                      }
                    />
                    Pre-event makeup trial available
                  </label>
                </div>
              ) : null}

              {activeProfession === "Transportation" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Service Areas (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.serviceAreasText}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, serviceAreasText: e.target.value }))
                      }
                      placeholder="Delhi NCR, Jaipur, Chandigarh"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-800">Fleet Vehicles</p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-5">
                      <input
                        type="text"
                        placeholder="Type (Sedan, Coach)"
                        value={draft.newVehicle.vehicleType}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newVehicle: { ...p.newVehicle, vehicleType: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Model"
                        value={draft.newVehicle.model}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newVehicle: { ...p.newVehicle, model: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Seats"
                        value={draft.newVehicle.capacity}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newVehicle: { ...p.newVehicle, capacity: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Rate/Day"
                        value={draft.newVehicle.pricePerDay}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            newVehicle: { ...p.newVehicle, pricePerDay: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.newVehicle.model.trim()) return;
                          setDraft((p) => ({
                            ...p,
                            fleet: [
                              ...p.fleet,
                              {
                                vehicleType: p.newVehicle.vehicleType.trim() || "Vehicle",
                                model: p.newVehicle.model.trim(),
                                capacity: Number(p.newVehicle.capacity || 4),
                                pricePerDay: Number(p.newVehicle.pricePerDay || 0),
                              },
                            ],
                            newVehicle: {
                              vehicleType: "Luxury Sedan",
                              model: "",
                              capacity: "4",
                              pricePerDay: "",
                            },
                          }));
                        }}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Add Vehicle
                      </button>
                    </div>
                    {draft.fleet.length > 0 ? (
                      <ul className="mt-3 divide-y divide-slate-200">
                        {draft.fleet.map((f, idx) => (
                          <li key={idx} className="flex items-center justify-between py-2 text-xs">
                            <span>
                              <strong>{f.model}</strong> ({f.vehicleType}) • {f.capacity} seats •{" "}
                              {formatCurrency(f.pricePerDay)}/day
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  fleet: p.fleet.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {activeProfession === "DJ" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Music Genres (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.genresText}
                      onChange={(e) => setDraft((p) => ({ ...p, genresText: e.target.value }))}
                      placeholder="Bollywood, Punjabi, House, Retro"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Sound Equipment (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={draft.soundEquipmentText}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, soundEquipmentText: e.target.value }))
                      }
                      placeholder="Pioneer CDJ-3000, JBL Line Array, Dual Subwoofers"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Standard Set Duration (Hours)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="72"
                      value={draft.basePackageHours}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, basePackageHours: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 pt-6 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={draft.lightingIncluded}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, lightingIncluded: e.target.checked }))
                      }
                    />
                    Includes LED / Moving-head stage lighting
                  </label>
                </div>
              ) : null}
            </form>
          ) : null}
        </>
      )}
    </div>
  );
}
