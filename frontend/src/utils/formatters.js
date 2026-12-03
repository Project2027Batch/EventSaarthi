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

export function getApiErrorMessage(error, fallback = "Unable to complete request.") {
  if (!error) return fallback;
  if (typeof error === "string") return error;

  const responseData = error?.response?.data;
  if (responseData?.message) return responseData.message;
  if (responseData?.error) return responseData.error;
  if (Array.isArray(responseData?.errors) && responseData.errors.length > 0) {
    return responseData.errors
      .map((item) => item?.message || item?.msg || String(item))
      .join(", ");
  }

  if (error?.code === "ERR_NETWORK") {
    return "Unable to connect to EventSaarthi services right now. Please try again shortly.";
  }

  const status = error?.response?.status;
  if (status === 404 || status >= 500) {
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
  if (payload && typeof payload === "object" && "data" in payload && !("items" in payload)) {
    return payload.data;
  }
  return payload;
}

export async function readOrEmptyOn404(requestPromise, fallback = []) {
  try {
    const response = await requestPromise;
    return unwrapPayload(response);
  } catch (error) {
    if (
      import.meta.env.DEV &&
      (error?.response?.status === 404 || error?.code === "ERR_NETWORK")
    ) {
      return fallback;
    }
    throw error;
  }
}
