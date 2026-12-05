import { Workspace, workspaceModels } from './workspace.model.js';
import { Vendor } from '../vendors/vendor.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { workspacePatchSchemas } from './workspaces.validation.js';

const supportedProfessions = new Set([
  'Photographer',
  'Caterer',
  'Venue',
  'Decorator',
  'Makeup Artist',
  'Transportation',
  'DJ'
]);

async function getVendorProfile(userId) {
  const vendor = await Vendor.findOne({ userId });
  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }
  return vendor;
}

export const listMyWorkspaces = asyncHandler(async (req, res) => {
  const vendor = await getVendorProfile(req.user._id);
  const workspaces = await Workspace.find({ vendorId: vendor._id }).sort({ professionType: 1 });
  res.status(200).json(new ApiResponse(200, workspaces, 'Workspaces retrieved'));
});

export const createWorkspace = asyncHandler(async (req, res) => {
  const { professionType } = req.validated.body;
  const vendor = await getVendorProfile(req.user._id);

  if (!supportedProfessions.has(professionType) || !vendor.professions.includes(professionType)) {
    throw new ApiError(400, 'Workspace profession must match a profession on your vendor profile');
  }

  const workspaceModel = workspaceModels[professionType];
  const workspace = await workspaceModel.create({
    ...req.validated.body,
    vendorId: vendor._id
  });
  res.status(201).json(new ApiResponse(201, workspace, 'Workspace created'));
});

export const validateWorkspacePatch = asyncHandler(async (req, res, next) => {
  const vendor = await Vendor.findOne({ userId: req.user._id }).select('_id');
  if (!vendor) {
    throw new ApiError(404, 'Vendor profile not found');
  }
  const workspace = await Workspace.findOne({
    _id: req.validated.params.id,
    vendorId: vendor._id
  });
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  const result = workspacePatchSchemas[workspace.professionType].safeParse(req.body);
  if (!result.success) {
    return next(
      new ApiError(
        400,
        'Workspace validation failed',
        result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message
        }))
      )
    );
  }

  req.workspace = workspace;
  req.validated.body = result.data;
  return next();
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = req.workspace;
  workspace.set(req.validated.body);
  await workspace.save();
  res.status(200).json(new ApiResponse(200, workspace, 'Workspace updated'));
});
