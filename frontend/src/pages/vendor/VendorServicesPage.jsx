import { useCallback, useEffect, useState } from "react";
import { Briefcase, Edit3, Plus, Power, Trash2 } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { VENDOR_SPECIALIZATIONS } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

function buildInitialForm(specMeta, existing = null) {
  const specDefaults = {};
  (specMeta?.serviceFields || []).forEach((field) => {
    if (existing?.specs && field.name in existing.specs) {
      specDefaults[field.name] = existing.specs[field.name];
    } else if (field.type === "checkbox") {
      specDefaults[field.name] = false;
    } else if (field.type === "select") {
      specDefaults[field.name] = field.options?.[0]?.value || "";
    } else {
      specDefaults[field.name] = "";
    }
  });

  return {
    title: existing?.title || "",
    price: existing?.price ?? "",
    city: existing?.city || "",
    description: existing?.description || "",
    isAvailable: existing?.isAvailable ?? true,
    specs: specDefaults,
  };
}

export default function VendorServicesPage() {
  const { user } = useAuth();
  const specKey = user?.specialization || user?.vendorCategory || "photographer_videographer";
  const specMeta = VENDOR_SPECIALIZATIONS[specKey] || VENDOR_SPECIALIZATIONS.photographer_videographer;

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formState, setFormState] = useState(() => buildInitialForm(specMeta));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await vendorService.getServices();
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.services)
          ? response.services
          : [];
      setServices(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch your service listings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const openCreateModal = () => {
    setEditingService(null);
    setFormState(buildInitialForm(specMeta));
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setFormState(buildInitialForm(specMeta, service));
    setFormError("");
    setModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formState.title.trim() || formState.price === "") {
      setFormError("Package title and base price are required.");
      return;
    }

    const payload = {
      title: formState.title.trim(),
      price: Number(formState.price),
      city: formState.city.trim() || user?.city || undefined,
      description: formState.description.trim(),
      isAvailable: Boolean(formState.isAvailable),
      specialization: specKey,
      specs: formState.specs,
    };

    setSaving(true);
    try {
      if (editingService) {
        await vendorService.updateService(editingService._id || editingService.id, payload);
      } else {
        await vendorService.createService(payload);
      }
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Unable to save service package."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (service) => {
    const id = service._id || service.id;
    const nextState = !(service.isAvailable ?? true);
    try {
      await vendorService.toggleServiceAvailability(id, nextState);
      setServices((prev) =>
        prev.map((item) => ((item._id || item.id) === id ? { ...item, isAvailable: nextState } : item)),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update service availability."));
    }
  };

  const handleDeleteService = async (serviceId) => {
    try {
      await vendorService.deleteService(serviceId);
      setServices((prev) => prev.filter((item) => (item._id || item.id) !== serviceId));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete service package."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Services & Package Manager
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Publish structured {specMeta.label} packages tailored to your specialization attributes.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          New Service Package
        </button>
      </div>

      {error ? <ErrorState message={error} onRetry={loadServices} /> : null}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No service packages listed yet"
          description={`Create your first ${specMeta.label} package so clients can discover and book your services.`}
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Create Package
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => {
            const id = service._id || service.id;
            const active = service.isAvailable ?? true;
            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{service.title}</h3>
                      <p className="mt-0.5 text-sm font-bold text-indigo-700">
                        {formatCurrency(service.price)}
                      </p>
                    </div>
                    <StatusBadge status={active ? "Active" : "Paused"} />
                  </div>

                  {service.description ? (
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {service.description}
                    </p>
                  ) : null}

                  {service.specs && Object.keys(service.specs).length > 0 ? (
                    <dl className="mt-4 space-y-1.5 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                      {specMeta.serviceFields.map((field) => {
                        const val = service.specs?.[field.name];
                        if (val === undefined || val === "" || val === false) return null;
                        return (
                          <div key={field.name} className="flex justify-between gap-2">
                            <dt className="text-slate-500">{field.label}</dt>
                            <dd className="font-medium text-slate-800">
                              {typeof val === "boolean" ? "Included" : String(val)}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(service)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {active ? "Pause" : "Activate"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      aria-label={`Edit ${service.title}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(id)}
                      aria-label={`Delete ${service.title}`}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingService ? "Edit Service Package" : `New ${specMeta.shortLabel} Package`}
        subtitle={`Configured fields for ${specMeta.label}`}
      >
        <form id="vendor-service-form" onSubmit={handleSaveService} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Package Title</label>
              <input
                type="text"
                required
                value={formState.title}
                onChange={(e) => setFormState((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Signature Full-Day Package"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Base Price (INR)</label>
              <input
                type="number"
                min="0"
                required
                value={formState.price}
                onChange={(e) => setFormState((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="25000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Operating City</label>
            <input
              type="text"
              value={formState.city}
              onChange={(e) => setFormState((prev) => ({ ...prev, city: e.target.value }))}
              placeholder="Primary service city"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Package Description</label>
            <textarea
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Outline scope, deliverables, and terms..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
              {specMeta.shortLabel} Specifications
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {specMeta.serviceFields.map((field) => {
                if (field.type === "checkbox") {
                  return (
                    <label
                      key={field.name}
                      className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 sm:col-span-2"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(formState.specs[field.name])}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            specs: { ...prev.specs, [field.name]: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      {field.label}
                    </label>
                  );
                }

                if (field.type === "select") {
                  return (
                    <div key={field.name}>
                      <label className="block text-xs font-semibold text-slate-700">
                        {field.label}
                      </label>
                      <select
                        value={formState.specs[field.name] || ""}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            specs: { ...prev.specs, [field.name]: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                      >
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                return (
                  <div key={field.name}>
                    <label className="block text-xs font-semibold text-slate-700">
                      {field.label}
                    </label>
                    <input
                      type={field.type}
                      required={field.required}
                      value={formState.specs[field.name] ?? ""}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          specs: { ...prev.specs, [field.name]: e.target.value },
                        }))
                      }
                      placeholder={field.placeholder}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : editingService ? "Update Package" : "Publish Package"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
