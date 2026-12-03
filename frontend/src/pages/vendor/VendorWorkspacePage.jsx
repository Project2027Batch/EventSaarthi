import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  CheckSquare,
  Compass,
  FileSpreadsheet,
  Layers,
  PartyPopper,
  Plus,
  Trash2,
} from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { VENDOR_SPECIALIZATIONS } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

const WORKSPACE_CONFIG = {
  photographer_videographer: {
    icon: Camera,
    tabs: [
      { key: "portfolio", label: "Portfolio Gallery" },
      { key: "deliverables", label: "Equipment & Deliverable Kits" },
      { key: "shoots", label: "Shoot Schedule" },
    ],
    fields: [
      { name: "title", label: "Asset / Kit Title", type: "text", required: true },
      { name: "mediaUrl", label: "Portfolio Media URL", type: "url", required: false },
      { name: "equipmentList", label: "Camera / Lighting / Drone Gear", type: "text", required: false },
      { name: "scheduledDate", label: "Shoot / Delivery Date", type: "date", required: false },
      { name: "notes", label: "Deliverable Notes", type: "textarea", required: false },
    ],
  },
  birthday_party: {
    icon: PartyPopper,
    tabs: [
      { key: "themes", label: "Theme Configurator" },
      { key: "tiers", label: "Guest-Count Tiers & Add-Ons" },
      { key: "setup", label: "Venue Setup Timelines" },
    ],
    fields: [
      { name: "title", label: "Theme / Add-On Name", type: "text", required: true },
      { name: "guestTier", label: "Guest Tier (e.g., 25-75 Guests)", type: "text", required: false },
      { name: "price", label: "Add-On / Tier Price (INR)", type: "number", required: false },
      { name: "setupWindow", label: "Setup Lead Time / Window", type: "text", required: false },
      { name: "notes", label: "Decor & Entertainment Checklist", type: "textarea", required: false },
    ],
  },
  event_organizer: {
    icon: FileSpreadsheet,
    tabs: [
      { key: "coordination", label: "Multi-Vendor Coordination" },
      { key: "milestones", label: "Event Milestone Checklists" },
      { key: "proposals", label: "Custom Proposals & Quotations" },
    ],
    fields: [
      { name: "title", label: "Proposal / Milestone Title", type: "text", required: true },
      { name: "clientName", label: "Client / Event Reference", type: "text", required: false },
      { name: "quotedAmount", label: "Quotation Value (INR)", type: "number", required: false },
      { name: "scheduledDate", label: "Target Milestone Date", type: "date", required: false },
      { name: "notes", label: "Vendor Streams & Scope", type: "textarea", required: false },
    ],
  },
  event_guider: {
    icon: Compass,
    tabs: [
      { key: "slots", label: "Consultation Slots" },
      { key: "itineraries", label: "Itinerary & Crowd Routing" },
      { key: "rates", label: "Hourly & Day-Rate Schedules" },
    ],
    fields: [
      { name: "title", label: "Slot / Route Plan Title", type: "text", required: true },
      { name: "rateLabel", label: "Hourly / Day Rate (INR)", type: "number", required: false },
      { name: "zoneCapacity", label: "Zone / Crowd Capacity", type: "text", required: false },
      { name: "scheduledDate", label: "Consultation / Event Date", type: "date", required: false },
      { name: "notes", label: "Logistics Routing Notes", type: "textarea", required: false },
    ],
  },
};

export default function VendorWorkspacePage() {
  const { user } = useAuth();
  const specKey = user?.specialization || user?.vendorCategory || "photographer_videographer";
  const specMeta = VENDOR_SPECIALIZATIONS[specKey] || VENDOR_SPECIALIZATIONS.photographer_videographer;
  const config = WORKSPACE_CONFIG[specKey] || WORKSPACE_CONFIG.photographer_videographer;
  const WorkspaceIcon = config.icon;

  const [activeTab, setActiveTab] = useState(config.tabs[0].key);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [formValues, setFormValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setActiveTab(config.tabs[0].key);
  }, [config.tabs]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await vendorService.getWorkspaceItems(activeTab);
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
          ? response.items
          : [];
      setItems(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load specialization workspace records."));
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleCreateItem = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!formValues.title?.trim()) {
      setFormError("Title is required.");
      return;
    }

    setSaving(true);
    try {
      await vendorService.createWorkspaceItem({
        ...formValues,
        workspaceType: activeTab,
        specialization: specKey,
      });
      setFormValues({});
      setModalOpen(false);
      await loadWorkspace();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Unable to save workspace item."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (item) => {
    const id = item._id || item.id;
    const nextStatus = item.status === "Completed" ? "Active" : "Completed";
    try {
      await vendorService.updateWorkspaceItem(id, { status: nextStatus });
      setItems((prev) =>
        prev.map((row) => ((row._id || row.id) === id ? { ...row, status: nextStatus } : row)),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update workspace item status."));
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await vendorService.deleteWorkspaceItem(itemId);
      setItems((prev) => prev.filter((row) => (row._id || row.id) !== itemId));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete workspace item."));
    }
  };

  const activeTabLabel = config.tabs.find((t) => t.key === activeTab)?.label || "Workspace";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 uppercase">
            <WorkspaceIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {specMeta.label}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {specMeta.workspaceTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{specMeta.workspaceSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormValues({});
            setFormError("");
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add {activeTabLabel} Entry
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {config.tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tab.key
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error ? <ErrorState message={error} onRetry={loadWorkspace} /> : null}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={`No ${activeTabLabel.toLowerCase()} records yet`}
          description={`Use the action button above to configure ${activeTabLabel.toLowerCase()} items for your ${specMeta.shortLabel} operations.`}
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Create Entry
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const id = item._id || item.id;
            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <StatusBadge status={item.status || "Active"} />
                  </div>

                  {item.mediaUrl ? (
                    <a
                      href={item.mediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 block truncate text-xs font-medium text-indigo-600 hover:underline"
                    >
                      {item.mediaUrl}
                    </a>
                  ) : null}

                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    {item.equipmentList ? <p>Gear: {item.equipmentList}</p> : null}
                    {item.guestTier ? <p>Guest Tier: {item.guestTier}</p> : null}
                    {item.clientName ? <p>Client Ref: {item.clientName}</p> : null}
                    {item.zoneCapacity ? <p>Zone Capacity: {item.zoneCapacity}</p> : null}
                    {item.setupWindow ? <p>Setup Window: {item.setupWindow}</p> : null}
                    {item.scheduledDate ? (
                      <p>Scheduled: {formatDate(item.scheduledDate)}</p>
                    ) : null}
                    {item.quotedAmount || item.price || item.rateLabel ? (
                      <p className="font-semibold text-slate-900">
                        Amount:{" "}
                        {formatCurrency(item.quotedAmount || item.price || item.rateLabel)}
                      </p>
                    ) : null}
                  </div>

                  {item.notes ? (
                    <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-600">
                      {item.notes}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleToggleCompleted(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-600"
                  >
                    <CheckSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {item.status === "Completed" ? "Reopen" : "Mark Complete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(id)}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Add ${activeTabLabel} Record`}
        subtitle={specMeta.label}
      >
        <form onSubmit={handleCreateItem} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          {config.fields.map((field) => (
            <div key={field.name}>
              <label className="block text-xs font-semibold text-slate-700">{field.label}</label>
              {field.type === "textarea" ? (
                <textarea
                  rows={3}
                  required={field.required}
                  value={formValues[field.name] || ""}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              ) : (
                <input
                  type={field.type}
                  required={field.required}
                  value={formValues[field.name] || ""}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              )}
            </div>
          ))}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Record"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
