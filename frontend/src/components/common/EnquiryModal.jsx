import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import Modal from "./Modal";
import { userService } from "../../services/userService";
import { getApiErrorMessage } from "../../utils/formatters";

export default function EnquiryModal({
  isOpen,
  onClose,
  vendor,
  defaultRequirements = [],
  onSuccess,
}) {
  const [form, setForm] = useState({
    eventType: "Wedding",
    eventDate: "",
    city: vendor?.location?.city || "",
    state: vendor?.location?.state || "",
    address: "",
    guestCount: "100",
    serviceRequirements: defaultRequirements.join(", "),
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback({ type: "", message: "" });

    if (!form.eventDate || !form.city.trim() || !form.state.trim() || !form.address.trim()) {
      setFeedback({
        type: "error",
        message: "Event date, city, state, and venue address are required.",
      });
      return;
    }

    const parsedDate = new Date(form.eventDate);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
      setFeedback({
        type: "error",
        message: "Please choose a future event date.",
      });
      return;
    }

    const requirementsList = form.serviceRequirements
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const enquiry = await userService.createEnquiry({
        vendorId: vendor?._id || vendor?.id,
        eventType: form.eventType.trim() || "Wedding",
        eventDate: parsedDate.toISOString(),
        location: {
          city: form.city.trim(),
          state: form.state.trim(),
          address: form.address.trim(),
        },
        guestCount: Math.max(1, Number.parseInt(form.guestCount || "50", 10)),
        ...(requirementsList.length > 0 ? { serviceRequirements: requirementsList } : {}),
      });
      setFeedback({
        type: "success",
        message: "Enquiry sent! The vendor can now prepare a custom quote for you.",
      });
      onSuccess?.(enquiry);
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Unable to submit enquiry."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Send Enquiry to ${vendor?.businessName || "Vendor"}`}
      subtitle="Share your event date, location, and requirements to receive a tailored quote."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {feedback.message ? (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            ) : null}
            <span>{feedback.message}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Event Type</label>
            <select
              value={form.eventType}
              onChange={(e) => setForm((prev) => ({ ...prev, eventType: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="Wedding">Wedding</option>
              <option value="Birthday">Birthday</option>
              <option value="Corporate">Corporate</option>
              <option value="Engagement">Engagement</option>
              <option value="Reception">Reception</option>
              <option value="Private Party">Private Party</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Event Date</label>
            <input
              type="date"
              required
              value={form.eventDate}
              onChange={(e) => setForm((prev) => ({ ...prev, eventDate: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">City</label>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
              placeholder="Delhi"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">State</label>
            <input
              type="text"
              required
              value={form.state}
              onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
              placeholder="Delhi"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Guest Count</label>
            <input
              type="number"
              min="1"
              max="100000"
              required
              value={form.guestCount}
              onChange={(e) => setForm((prev) => ({ ...prev, guestCount: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Venue / Event Address</label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
            placeholder="Connaught Place, New Delhi"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Service Requirements (comma-separated)
          </label>
          <textarea
            rows={2}
            value={form.serviceRequirements}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, serviceRequirements: e.target.value }))
            }
            placeholder="Candid photography, Drone highlight film, Stage floral setup"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)] disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Submit Enquiry"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
