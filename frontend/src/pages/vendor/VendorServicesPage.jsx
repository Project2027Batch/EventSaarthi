import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, CheckCircle2, Edit3, Plus, Trash2 } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import VendorPublishBanner from "../../components/vendor/VendorPublishBanner";
import { useAuth } from "../../context/AuthContext";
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

function findDefaultServiceId(services, category) {
  if (!Array.isArray(services) || services.length === 0) return "";
  const token = (category || "").toLowerCase().slice(0, 5);
  if (token) {
    const match = services.find(
      (svc) =>
        svc.categoryId?.name?.toLowerCase().includes(token) ||
        svc.name?.toLowerCase().includes(token),
    );
    if (match?._id) return match._id;
  }
  return services[0]?._id || "";
}

export default function VendorServicesPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [catalogServices, setCatalogServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");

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
      setError(getApiErrorMessage(err, "Unable to load your package."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCategory =
    profile?.professions?.[0] || user?.vendorCategories?.[0] || "Photographer";

  const packages = useMemo(
    () => (Array.isArray(profile?.packages) ? profile.packages : []),
    [profile?.packages],
  );
  const activePackage = packages[0] || null;

  const openCreateModal = () => {
    if (activePackage) {
      openEditModal(activePackage);
      return;
    }
    setEditingPkg(null);
    setFormState({
      ...EMPTY_PACKAGE_FORM,
      serviceId: findDefaultServiceId(catalogServices, activeCategory),
    });
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (pkg) => {
    setEditingPkg(pkg);
    setFormState({
      serviceId:
        pkg.serviceId?._id ||
        pkg.serviceId ||
        findDefaultServiceId(catalogServices, activeCategory),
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
    setFormError("");
    setFeedback("");

    if (
      !formState.serviceId ||
      !formState.title.trim() ||
      formState.price === "" ||
      !formState.duration.trim()
    ) {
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
      let vendorId = profile?._id;
      if (!vendorId) {
        const createdProfile = await vendorService.createProfile({
          businessName: user?.name || "Vendor Studio",
          professions: [activeCategory],
          location: {
            city: user?.city || "Not specified",
            state: "Not specified",
            address: "Not specified",
            coordinates: { type: "Point", coordinates: [77.209, 28.6139] },
          },
        });
        vendorId = createdProfile?._id;
      }

      if (!vendorId) {
        throw new Error("Unable to initialize vendor profile.");
      }

      if (editingPkg) {
        await vendorService.updatePackage(vendorId, editingPkg._id, payload);
        setFeedback("Package updated successfully.");
      } else {
        await vendorService.createPackage(vendorId, payload);
        setFeedback("Package published successfully.");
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
    setFeedback("");
    try {
      await vendorService.deletePackage(profile._id, packageId);
      setFeedback("Package removed.");
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete package."));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Package</h1>
            <span className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-semibold text-[#8d5252]">
              {activePackage ? "1 / 1" : "0 / 1"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Keep one featured {activeCategory.toLowerCase()} package with pricing and deliverables.
          </p>
        </div>

        {!loading ? (
          activePackage ? (
            <button
              type="button"
              onClick={() => openEditModal(activePackage)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]"
            >
              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Edit Package
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Create Package
            </button>
          )
        ) : null}
      </div>

      {error ? <ErrorState message={error} onRetry={loadData} /> : null}

      {feedback ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {!loading ? (
        <VendorPublishBanner
          profile={profile}
          category={activeCategory}
          onPublished={loadData}
          onlyWhenReady
        />
      ) : null}

      {loading ? (
        <SkeletonCardGrid count={1} columns="grid-cols-1" />
      ) : !activePackage ? (
        <EmptyState
          icon={Briefcase}
          title="No package created yet"
          description="Publish your single service package with pricing and deliverables so clients can book you."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]"
            >
              Create Package
            </button>
          }
        />
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start">
            <div>
              <span className="inline-block rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-medium text-[#8d5252]">
                {activePackage.serviceId?.name || activeCategory}
              </span>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                {activePackage.title}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Duration: {activePackage.duration}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Package Price
              </p>
              <p className="mt-0.5 text-2xl font-bold text-slate-950">
                {formatCurrency(activePackage.price)}
              </p>
            </div>
          </div>

          {activePackage.description ? (
            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Overview
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {activePackage.description}
              </p>
            </div>
          ) : null}

          {Array.isArray(activePackage.deliverables) && activePackage.deliverables.length > 0 ? (
            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Included Deliverables
              </h3>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activePackage.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => openEditModal(activePackage)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Package
            </button>
            <button
              type="button"
              onClick={() => handleDeletePackage(activePackage._id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </section>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPkg ? "Edit Package" : "Create Package"}
        subtitle={profile?.businessName || activeCategory}
      >
        <form onSubmit={handleSavePackage} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Service Category
            </label>
            <select
              required
              value={formState.serviceId}
              onChange={(e) => setFormState((prev) => ({ ...prev, serviceId: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
            >
              {catalogServices.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name} ({svc.categoryId?.name || "Service"})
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
              placeholder="Enter package title"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Price (INR)</label>
              <input
                type="number"
                min="0"
                required
                value={formState.price}
                onChange={(e) => setFormState((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="Enter amount"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Duration</label>
              <input
                type="text"
                required
                value={formState.duration}
                onChange={(e) => setFormState((prev) => ({ ...prev, duration: e.target.value }))}
                placeholder="e.g. 6 hours or Full day"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Describe what is included in this package..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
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
              placeholder="e.g. Edited album, Highlight reel, Raw photos"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965858] disabled:opacity-60"
            >
              {saving ? "Saving..." : editingPkg ? "Save Package" : "Publish Package"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
