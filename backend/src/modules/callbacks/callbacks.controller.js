import { CallbackRequest } from './callback.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const createCallbackRequest = asyncHandler(async (req, res) => {
  const callbackRequest = await CallbackRequest.create(req.validated.body);
  res.status(201).json(
    new ApiResponse(
      201,
      callbackRequest,
      'Call request received. Our event coordination team will reach out shortly.'
    )
  );
});
