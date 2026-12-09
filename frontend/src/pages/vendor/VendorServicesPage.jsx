import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, CheckCircle2, Edit3, Plus, Trash2 } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import { catalogService } from "../../services/catalogService";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

const EMPTY_PACKAGE_FORM = {
  serviceId: "",
  title: "",
  price: "",
  duration: "",
  description: "",
  deliverablesText: "",
};

export default function VendorServicesPage() {
  const [profile, setProfile] = useState(null);
  const [catalogServices, setCatalogServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [formState, setFormState] = useState(EMPTY_PACKAGE_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [myProfile, servicesRes] = await Promise.all([
        vendorService.getMyProfile(),
        catalogService.getServices(),
      ]);
      setProfile(myProfile);
      setCatalogServices(Array.isArray(servicesRes) ? servicesRes : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch vendor packages."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingPkg(null);
    setFormState({
      ...EMPTY_PACKAGE_FORM,
      serviceId: catalogServices[0]?._id || "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (pkg) => {
    setEditingPkg(pkg);
    setFormState({
      serviceId: pkg.serviceId?._id || pkg.serviceId || catalogServices[0]?._id || "",
      title: pkg.title || "",
      price: String(pkg.price ?? ""),
      duration: pkg.duration || "",
      description: pkg.description || "",
      deliverablesText: Array.isArray(pkg.deliverables) ? pkg.deliverables.join(", ") : "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    if (!profile?._id) return;
    setFormError("");

    if (!formState.serviceId || !formState.title.trim() || formState.price === "" || !formState.duration.trim()) {
      setFormError("Service, title, price, and duration are required.");
      return;
    }

    const deliverables = formState.deliverablesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      serviceId: formState.serviceId,
      title: formState.title.trim(),
      price: Number(formState.price),
      duration: formState.duration.trim(),
      ...(formState.description.trim() ? { description: formState.description.trim() } : {}),
      ...(deliverables.length > 0 ? { deliverables } : {}),
    };

    setSaving(true);
    try {
      if (editingPkg) {
        await vendorService.updatePackage(profile._id, editingPkg._id, payload);
      } else {
        await vendorService.createPackage(profile._id, payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Unable to save package."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async (packageId) => {
    if (!profile?._id) return;
    try {
      await vendorService.deletePackage(profile._id, packageId);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete package."));
    }
  };

  const packages = Array.isArray(profile?.packages) ? profile.packages : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Packages & Service Offerings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Publish itemized packages linked to marketplace catalog services across all your vendor types.
          </p>
        </div>

        {profile ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Create Package
          </button>
        ) : null}
      </div>

      {error ? <ErrorState message={error} onRetry={loadData} /> : null}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : !profile ? (
        <EmptyState
          icon={Briefcase}
          title="Vendor profile required first"
          description="Set up your vendor business profile and select your vendor professions before publishing packages."
          action={
            <Link
              to="/dashboard/vendor/calendar"
              className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
            >
              Setup Vendor Profile
            </Link>
          }
        />
      ) : packages.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No packages created yet"
          description="Add your first service package with pricing and deliverables so customers can discover you."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
            >
              Create First Package
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-950">{pkg.title}</h3>
                    <p className="text-xs font-medium text-indigo-600">
                      {pkg.serviceId?.name || "Service Package"}
                    </p>
                  </div>
                  <span className="text-base font-bold text-slate-950">
                    {formatCurrency(pkg.price)}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-500">Duration: {pkg.duration}</p>

                {pkg.description ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{pkg.description}</p>
                ) : null}

                {Array.isArray(pkg.deliverables) && pkg.deliverables.length > 0 ? (
                  <ul className="mt-3 space-y-1">
                    {pkg.deliverables.map((item) => (
                      <li key={item} className="flex items-center gap-1.5 text-xs text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(pkg)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePackage(pkg._id)}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPkg ? "Edit Service Package" : "Create Service Package"}
        subtitle={profile?.businessName || ""}
      >
        <form onSubmit={handleSavePackage} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Catalog Service</label>
            <select
              required
              value={formState.serviceId}
              onChange={(e) => setFormState((prev) => ({ ...prev, serviceId: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {catalogServices.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name} ({svc.categoryId?.name || "Catalog"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Package Title</label>
            <input
              type="text"
              required
              value={formState.title}
              onChange={(e) => setFormState((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Signature Full-Day Coverage"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Price (INR)</label>
              <input
                type="number"
                min="0"
                required
                value={formState.price}
                onChange={(e) => setFormState((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="50000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Duration</label>
              <input
                type="text"
                required
                value={formState.duration}
                onChange={(e) => setFormState((prev) => ({ ...prev, duration: e.target.value }))}
                placeholder="8 hours / Per guest"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Deliverables (comma-separated)
            </label>
            <input
              type="text"
              value={formState.deliverablesText}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, deliverablesText: e.target.value }))
              }
              placeholder="Edited gallery, Highlight reel, 2 photographers"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)] disabled:opacity-60"
            >
              {saving ? "Saving..." : editingPkg ? "Update Package" : "Publish Package"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
