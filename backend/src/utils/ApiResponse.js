export class ApiResponse {
  constructor(statusCode, data, message = 'Success', errors = [], success = true) {
    this.success = success;
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    if (errors.length > 0) {
      this.errors = errors;
    }
  }
}
