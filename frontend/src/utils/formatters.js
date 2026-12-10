export function formatCurrency(amount, currency = "INR") {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "--";
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(Number(amount));
  } catch {
    return `${currency} ${Number(amount).toLocaleString()}`;
  }
}

export function formatDate(value, options = {}) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatStatusLabel(status) {
  if (!status) return "--";
  return String(status)
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getApiErrorMessage(error, fallback = "Unable to complete request.") {
  if (!error) return fallback;
  if (typeof error === "string") return error;

  const responseData = error?.response?.data;
  if (Array.isArray(responseData?.errors) && responseData.errors.length > 0) {
    const details = responseData.errors
      .map((item) => {
        if (typeof item === "string") return item;
        const field = item?.path ? `${item.path}: ` : "";
        return `${field}${item?.message || item?.msg || String(item)}`;
      })
      .join(", ");
    if (responseData?.message) {
      return `${responseData.message} (${details})`;
    }
    return details;
  }

  if (responseData?.message) return responseData.message;
  if (responseData?.error) return responseData.error;

  if (error?.code === "ECONNABORTED" || /timeout/i.test(error?.message || "")) {
    return "The server took too long to respond. Please try again.";
  }

  if (error?.code === "ERR_NETWORK") {
    return "Unable to reach EventSaarthi right now. Please check your connection and try again.";
  }

  const status = error?.response?.status;
  if (status >= 500) {
    return fallback;
  }

  return error?.message || fallback;
}

export function cleanQueryParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );
}

export function unwrapPayload(response) {
  const payload = response?.data;
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data;
  }
  return payload;
}
